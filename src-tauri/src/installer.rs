use crate::models::{InstallOptions, InstallProgress, ReleaseInfo};
use serde::Deserialize;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::time::Duration;
use tauri::{AppHandle, Emitter};

const USER_AGENT: &str = "HsMod-Configuration/2.0";

fn build_github_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .connect_timeout(Duration::from_secs(10))
        .timeout(Duration::from_secs(120))
        .user_agent(USER_AGENT)
        .build()
        .map_err(|e| format!("初始化网络客户端失败: {e}"))
}

pub fn apply_mirror(url: &str, mirror_prefix: &str) -> String {
    let prefix = mirror_prefix.trim();
    if prefix.is_empty() {
        return url.to_string();
    }
    if url.starts_with(prefix) {
        return url.to_string();
    }
    let normalized = if prefix.ends_with('/') {
        prefix.to_string()
    } else {
        format!("{prefix}/")
    };
    format!("{normalized}{url}")
}

#[derive(Deserialize)]
struct GhRelease {
    tag_name: Option<String>,
    name: Option<String>,
    prerelease: Option<bool>,
    assets: Option<Vec<GhAsset>>,
}

#[derive(Deserialize)]
struct GhAsset {
    name: String,
    size: Option<u64>,
    browser_download_url: String,
}

#[derive(Deserialize)]
struct GhContentItem {
    name: String,
    #[serde(rename = "type")]
    item_type: String,
    download_url: Option<String>,
}

fn pick_hsmod_asset(assets: &[GhAsset]) -> Option<&GhAsset> {
    // Prefer direct HsMod.dll, then any .dll, then any .zip
    assets
        .iter()
        .find(|a| a.name.eq_ignore_ascii_case("HsMod.dll"))
        .or_else(|| {
            assets
                .iter()
                .find(|a| a.name.to_ascii_lowercase().ends_with(".dll"))
        })
        .or_else(|| {
            assets
                .iter()
                .find(|a| a.name.to_ascii_lowercase().ends_with(".zip"))
        })
        .or_else(|| assets.first())
}

pub async fn check_latest_hsmod_release() -> Result<ReleaseInfo, String> {
    let client = build_github_client()?;
    let repos = [("Pik-4", "HsMod"), ("Cliencer", "HsMod")];
    let mut last_err = String::new();

    for (owner, repo) in repos {
        let url = format!("https://api.github.com/repos/{owner}/{repo}/releases/latest");
        match client.get(&url).send().await {
            Ok(resp) if resp.status().is_success() => {
                if let Ok(rel) = resp.json::<GhRelease>().await {
                    if let Some(assets) = rel.assets.as_deref() {
                        if let Some(asset) = pick_hsmod_asset(assets) {
                            let version = rel
                                .tag_name
                                .or(rel.name)
                                .unwrap_or_else(|| "latest".into());
                            return Ok(ReleaseInfo {
                                version,
                                download_url: asset.browser_download_url.clone(),
                                asset_name: asset.name.clone(),
                                size: asset.size.unwrap_or(0),
                                source_repo: format!("{owner}/{repo}"),
                            });
                        }
                    }
                }
            }
            Ok(resp) => {
                last_err = format!("{owner}/{repo}: HTTP {}", resp.status());
            }
            Err(e) => {
                last_err = format!("{owner}/{repo}: {e}");
            }
        }
    }

    Err(format!(
        "无法从 GitHub 获取 HsMod 最新版本（{last_err}）。请检查网络连接或配置加速镜像，也可手动下载 HsMod.dll 放入 BepInEx\\plugins 目录。"
    ))
}

async fn fetch_latest_bepinex5_asset(client: &reqwest::Client) -> Result<(String, String), String> {
    let url = "https://api.github.com/repos/BepInEx/BepInEx/releases?per_page=15";
    let resp = client
        .get(url)
        .send()
        .await
        .map_err(|e| format!("获取 BepInEx 版本列表失败: {e}"))?;
    if !resp.status().is_success() {
        return Err(format!("获取 BepInEx 版本列表失败: HTTP {}", resp.status()));
    }
    let releases: Vec<GhRelease> = resp
        .json()
        .await
        .map_err(|e| format!("解析 BepInEx 版本信息失败: {e}"))?;

    #[cfg(target_os = "macos")]
    let target_prefix = "BepInEx_macos_universal_5.";
    #[cfg(target_os = "linux")]
    let target_prefix = "BepInEx_linux_x64_5.";
    #[cfg(target_os = "windows")]
    let target_prefix = "BepInEx_win_x64_5.";

    for rel in releases {
        if rel.prerelease.unwrap_or(false) {
            continue;
        }
        let tag = rel.tag_name.unwrap_or_default();
        if !tag.starts_with("v5.") && !tag.starts_with("5.") {
            continue;
        }
        if let Some(assets) = rel.assets {
            if let Some(asset) = assets
                .into_iter()
                .find(|a| a.name.starts_with(target_prefix) && a.name.ends_with(".zip"))
            {
                return Ok((tag, asset.browser_download_url));
            }
        }
    }

    Err("未找到兼容的 BepInEx 5 x64 发行版".into())
}

async fn fetch_unstripped_corlib_list(client: &reqwest::Client) -> Result<Vec<(String, String)>, String> {
    #[cfg(windows)]
    let folder = "HsMod/UnstrippedCorlib";
    #[cfg(not(windows))]
    let folder = "HsMod/UnstrippedCorlibUinx";

    let repos = [("Pik-4", "HsMod"), ("Cliencer", "HsMod")];
    let mut last_err = String::new();

    for (owner, repo) in repos {
        let url = format!("https://api.github.com/repos/{owner}/{repo}/contents/{folder}?ref=bepinex5");
        match client.get(&url).send().await {
            Ok(resp) if resp.status().is_success() => {
                if let Ok(items) = resp.json::<Vec<GhContentItem>>().await {
                    let dlls: Vec<(String, String)> = items
                        .into_iter()
                        .filter(|i| i.item_type == "file" && i.name.ends_with(".dll"))
                        .filter_map(|i| i.download_url.map(|u| (i.name, u)))
                        .collect();
                    if !dlls.is_empty() {
                        return Ok(dlls);
                    }
                }
            }
            Ok(resp) => last_err = format!("HTTP {}", resp.status()),
            Err(e) => last_err = e.to_string(),
        }
    }

    Err(format!("获取 UnstrippedCorlib 列表失败: {last_err}"))
}

async fn download_bytes_with_progress<F>(
    client: &reqwest::Client,
    url: &str,
    mut on_chunk: F,
) -> Result<Vec<u8>, String>
where
    F: FnMut(u64, Option<u64>),
{
    let mut resp = client
        .get(url)
        .send()
        .await
        .map_err(|e| format!("下载失败 ({url}): {e}"))?;
    if !resp.status().is_success() {
        return Err(format!("下载失败 ({url}): HTTP {}", resp.status()));
    }
    let total = resp.content_length();
    let mut buf = Vec::with_capacity(total.unwrap_or(65536) as usize);
    let mut downloaded = 0u64;
    while let Some(chunk) = resp
        .chunk()
        .await
        .map_err(|e| format!("读取下载流失败: {e}"))?
    {
        buf.extend_from_slice(&chunk);
        downloaded += chunk.len() as u64;
        on_chunk(downloaded, total);
    }
    Ok(buf)
}

fn extract_zip_safe(zip_bytes: &[u8], dest_dir: &Path) -> Result<(), String> {
    let cursor = std::io::Cursor::new(zip_bytes);
    let mut archive =
        zip::ZipArchive::new(cursor).map_err(|e| format!("解压 ZIP 压缩包失败: {e}"))?;

    for i in 0..archive.len() {
        let mut entry = archive
            .by_index(i)
            .map_err(|e| format!("读取 ZIP 条目失败: {e}"))?;
        let Some(rel_path) = entry.enclosed_name().map(|p| p.to_path_buf()) else {
            continue;
        };
        let out_path = dest_dir.join(rel_path);
        if entry.is_dir() {
            fs::create_dir_all(&out_path).map_err(|e| format!("创建目录失败: {e}"))?;
        } else {
            if let Some(parent) = out_path.parent() {
                fs::create_dir_all(parent).map_err(|e| format!("创建父目录失败: {e}"))?;
            }
            let mut out_file =
                fs::File::create(&out_path).map_err(|e| format!("写入文件失败: {e}"))?;
            std::io::copy(&mut entry, &mut out_file)
                .map_err(|e| format!("写出解压文件失败: {e}"))?;
        }
    }
    Ok(())
}

pub fn patch_doorstop_config(ini_content: &str) -> String {
    let mut has_override = false;
    let mut has_enabled = false;
    let mut has_target = false;
    let mut lines: Vec<String> = Vec::new();

    for raw in ini_content.lines() {
        let trimmed = raw.trim();
        if trimmed.starts_with("dll_search_path_override") {
            lines.push("dll_search_path_override = BepInEx\\unstripped_corlib".into());
            has_override = true;
        } else if trimmed.starts_with("enabled") && trimmed.contains('=') {
            lines.push("enabled = true".into());
            has_enabled = true;
        } else if trimmed.starts_with("target_assembly") && trimmed.contains('=') {
            lines.push("target_assembly = BepInEx\\core\\BepInEx.Preloader.dll".into());
            has_target = true;
        } else {
            lines.push(raw.to_string());
        }
    }

    if !has_enabled || !has_target {
        lines.push("[General]".into());
        if !has_enabled {
            lines.push("enabled = true".into());
        }
        if !has_target {
            lines.push("target_assembly = BepInEx\\core\\BepInEx.Preloader.dll".into());
        }
    }
    if !has_override {
        lines.push("[UnityMono]".into());
        lines.push("dll_search_path_override = BepInEx\\unstripped_corlib".into());
    }

    lines.join("\r\n") + "\r\n"
}

fn copy_dir_recursive(src: &Path, dst: &Path) -> Result<(), String> {
    if !src.exists() {
        return Ok(());
    }
    fs::create_dir_all(dst).map_err(|e| format!("创建备份目录失败: {e}"))?;
    for entry in fs::read_dir(src).map_err(|e| format!("读取目录失败: {e}"))? {
        let entry = entry.map_err(|e| format!("读取目录项失败: {e}"))?;
        let ty = entry.file_type().map_err(|e| format!("读取文件类型失败: {e}"))?;
        let dst_path = dst.join(entry.file_name());
        if ty.is_dir() {
            copy_dir_recursive(&entry.path(), &dst_path)?;
        } else if ty.is_file() {
            fs::copy(entry.path(), dst_path).map_err(|e| format!("复制文件失败: {e}"))?;
        }
    }
    Ok(())
}

fn emit_progress(app: &AppHandle, step: &str, percent: u8, detail: impl Into<String>) {
    let _ = app.emit(
        "install-progress",
        InstallProgress {
            step: step.into(),
            percent,
            detail: detail.into(),
        },
    );
}

pub async fn install_hsmod(app: AppHandle, options: InstallOptions) -> Result<String, String> {
    let game_exe = PathBuf::from(options.game_path.trim());
    if options.game_path.trim().is_empty() || !game_exe.exists() {
        return Err("无效的炉石传说路径，请先选择 Hearthstone.exe".into());
    }
    let game_dir = if game_exe.is_dir() {
        game_exe.clone()
    } else {
        game_exe
            .parent()
            .ok_or_else(|| "无法解析游戏安装目录".to_string())?
            .to_path_buf()
    };

    let client = build_github_client()?;
    let bepinex_dir = game_dir.join("BepInEx");
    let plugins_dir = bepinex_dir.join("plugins");

    if options.mode == "update_only" {
        emit_progress(&app, "检查最新 HsMod 版本", 15, "正在查询 GitHub Releases...");
        let release = check_latest_hsmod_release().await?;
        let dl_url = apply_mirror(&release.download_url, &options.mirror_prefix);

        emit_progress(
            &app,
            &format!("正在下载 HsMod {}", release.version),
            25,
            format!("来源: {}", release.source_repo),
        );
        let bytes = download_bytes_with_progress(&client, &dl_url, |done, total| {
            let pct = match total {
                Some(t) if t > 0 => 25 + ((done * 65) / t) as u8,
                _ => 55,
            };
            emit_progress(
                &app,
                &format!("正在下载 HsMod {}", release.version),
                pct.min(90),
                format!("已下载 {:.1} KB", done as f64 / 1024.0),
            );
        })
        .await?;

        fs::create_dir_all(&plugins_dir).map_err(|e| format!("创建 plugins 目录失败: {e}"))?;
        install_hsmod_payload(&release.asset_name, &bytes, &plugins_dir)?;

        emit_progress(
            &app,
            "更新完成",
            100,
            format!("HsMod {} 已更新，启动游戏后点击连接即可", release.version),
        );
        return Ok(release.version);
    }

    // Full install / reinstall flow
    let backup_root = std::env::temp_dir().join(format!(
        "hsmod_cfg_backup_{}",
        std::process::id()
    ));
    let mut backed_up = false;

    if options.preserve_config && bepinex_dir.exists() {
        emit_progress(&app, "备份现有配置与战绩", 5, "保留 HsMod.cfg / HsSkins.cfg / 酒馆战绩");
        let _ = fs::remove_dir_all(&backup_root);
        let _ = copy_dir_recursive(&bepinex_dir.join("config"), &backup_root.join("config"));
        let _ = copy_dir_recursive(&bepinex_dir.join("HsMod"), &backup_root.join("HsMod"));
        backed_up = true;
    }

    emit_progress(&app, "清理旧版 BepInEx", 10, "准备全新安装环境...");
    if bepinex_dir.exists() {
        fs::remove_dir_all(&bepinex_dir)
            .map_err(|e| format!("清理 BepInEx 目录失败（请确认炉石传说已完全关闭）: {e}"))?;
    }

    emit_progress(&app, "获取 BepInEx 5 x64", 14, "正在查询官方最新 BepInEx 5...");
    let (bep_ver, bep_url) = fetch_latest_bepinex5_asset(&client).await?;
    let bep_dl_url = apply_mirror(&bep_url, &options.mirror_prefix);
    let bep_zip = download_bytes_with_progress(&client, &bep_dl_url, |done, total| {
        let pct = match total {
            Some(t) if t > 0 => 16 + ((done * 16) / t) as u8,
            _ => 24,
        };
        emit_progress(
            &app,
            &format!("下载 BepInEx {bep_ver}"),
            pct.min(32),
            format!("已下载 {:.1} KB", done as f64 / 1024.0),
        );
    })
    .await?;

    emit_progress(&app, "解压 BepInEx 框架", 34, "写入游戏根目录...");
    extract_zip_safe(&bep_zip, &game_dir)?;

    emit_progress(
        &app,
        "获取 UnstrippedCorlib 列表",
        38,
        "同步匹配当前炉石 Unity 版本的运行库...",
    );
    let corlib_files = fetch_unstripped_corlib_list(&client).await?;
    let corlib_dir = bepinex_dir.join("unstripped_corlib");
    fs::create_dir_all(&corlib_dir).map_err(|e| format!("创建 unstripped_corlib 失败: {e}"))?;

    let total_dlls = corlib_files.len().max(1);
    for (idx, (name, raw_url)) in corlib_files.iter().enumerate() {
        let dl_url = apply_mirror(raw_url, &options.mirror_prefix);
        let pct = 40 + (((idx + 1) * 32) / total_dlls) as u8;
        emit_progress(
            &app,
            &format!("下载运行库 ({}/{})", idx + 1, total_dlls),
            pct.min(72),
            name.clone(),
        );
        let bytes = download_bytes_with_progress(&client, &dl_url, |_, _| {}).await?;
        let mut f = fs::File::create(corlib_dir.join(name))
            .map_err(|e| format!("写入 {name} 失败: {e}"))?;
        f.write_all(&bytes)
            .map_err(|e| format!("保存 {name} 失败: {e}"))?;
    }

    emit_progress(&app, "配置 doorstop_config.ini", 74, "写入 dll_search_path_override...");
    let doorstop_path = game_dir.join("doorstop_config.ini");
    let existing_ini = fs::read_to_string(&doorstop_path).unwrap_or_default();
    let patched_ini = patch_doorstop_config(&existing_ini);
    fs::write(&doorstop_path, patched_ini)
        .map_err(|e| format!("写入 doorstop_config.ini 失败: {e}"))?;

    emit_progress(&app, "获取最新 HsMod 插件", 78, "查询 GitHub Release...");
    let release = check_latest_hsmod_release().await?;
    let hsmod_dl_url = apply_mirror(&release.download_url, &options.mirror_prefix);
    let hsmod_bytes = download_bytes_with_progress(&client, &hsmod_dl_url, |done, total| {
        let pct = match total {
            Some(t) if t > 0 => 80 + ((done * 15) / t) as u8,
            _ => 88,
        };
        emit_progress(
            &app,
            &format!("下载 HsMod {}", release.version),
            pct.min(95),
            format!("已下载 {:.1} KB", done as f64 / 1024.0),
        );
    })
    .await?;

    fs::create_dir_all(&plugins_dir).map_err(|e| format!("创建 plugins 目录失败: {e}"))?;
    install_hsmod_payload(&release.asset_name, &hsmod_bytes, &plugins_dir)?;

    if backed_up {
        emit_progress(&app, "恢复个人配置与战绩", 97, "还原已备份的配置文件...");
        let _ = copy_dir_recursive(&backup_root.join("config"), &bepinex_dir.join("config"));
        let _ = copy_dir_recursive(&backup_root.join("HsMod"), &bepinex_dir.join("HsMod"));
        let _ = fs::remove_dir_all(&backup_root);
    }

    emit_progress(
        &app,
        "安装完成",
        100,
        format!(
            "BepInEx {} + HsMod {} 安装完成，请启动游戏后点击连接",
            bep_ver, release.version
        ),
    );
    Ok(release.version)
}

fn install_hsmod_payload(asset_name: &str, bytes: &[u8], plugins_dir: &Path) -> Result<(), String> {
    if asset_name.to_ascii_lowercase().ends_with(".zip") {
        extract_zip_safe(bytes, plugins_dir)
    } else {
        fs::write(plugins_dir.join("HsMod.dll"), bytes)
            .map_err(|e| format!("写入 HsMod.dll 失败: {e}"))
    }
}

pub fn uninstall_bepinex(game_path: &str, keep_config: bool) -> Result<(), String> {
    let exe = PathBuf::from(game_path.trim());
    let game_dir = if exe.is_dir() {
        exe
    } else {
        exe.parent()
            .ok_or_else(|| "无法解析游戏安装目录".to_string())?
            .to_path_buf()
    };

    let bepinex_dir = game_dir.join("BepInEx");
    let backup_dir = game_dir.join("HsMod_Config_Backup");

    if keep_config && bepinex_dir.join("config").exists() {
        copy_dir_recursive(&bepinex_dir.join("config"), &backup_dir.join("config"))?;
        let _ = copy_dir_recursive(&bepinex_dir.join("HsMod"), &backup_dir.join("HsMod"));
    }

    if bepinex_dir.exists() {
        fs::remove_dir_all(&bepinex_dir)
            .map_err(|e| format!("卸载 BepInEx 失败（请确认炉石传说已关闭）: {e}"))?;
    }
    for f in [
        "winhttp.dll",
        "doorstop_config.ini",
        ".doorstop_version",
        "changelog.txt",
    ] {
        let p = game_dir.join(f);
        if p.exists() {
            let _ = fs::remove_file(p);
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_apply_mirror() {
        assert_eq!(
            apply_mirror("https://github.com/a/b", ""),
            "https://github.com/a/b"
        );
        assert_eq!(
            apply_mirror("https://github.com/a/b", "https://gh-proxy.com"),
            "https://gh-proxy.com/https://github.com/a/b"
        );
        assert_eq!(
            apply_mirror("https://github.com/a/b", "https://gh-proxy.com/"),
            "https://gh-proxy.com/https://github.com/a/b"
        );
    }

    #[test]
    fn test_patch_doorstop_config() {
        let original = "[General]\nenabled = true\ntarget_assembly = BepInEx\\core\\BepInEx.Preloader.dll\n[UnityMono]\ndll_search_path_override =\n";
        let patched = patch_doorstop_config(original);
        assert!(patched.contains("dll_search_path_override = BepInEx\\unstripped_corlib"));
        assert!(patched.contains("enabled = true"));
    }
}
