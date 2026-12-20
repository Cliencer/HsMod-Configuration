use crate::installer::apply_mirror;
use crate::models::{AppUpdateInfo, InstallProgress};
use serde::Deserialize;
use std::cmp::Ordering;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::Duration;
use tauri::{AppHandle, Emitter};

const APP_REPO: &str = "Cliencer/HsMod-Configuration";
pub const CURRENT_VERSION: &str = env!("CARGO_PKG_VERSION");

fn build_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .connect_timeout(Duration::from_secs(10))
        .timeout(Duration::from_secs(120))
        .user_agent(format!("HsMod-Configuration/{CURRENT_VERSION}"))
        .build()
        .map_err(|e| format!("初始化网络客户端失败: {e}"))
}

/// Parses a version string such as "v2.0.1", "2.0", or "2.0.1-beta" into numeric components.
fn parse_version_nums(raw: &str) -> Vec<u64> {
    let trimmed = raw.trim().trim_start_matches(['v', 'V']);
    let core = trimmed.split(['-', '+']).next().unwrap_or("");
    core.split('.')
        .map(|part| part.trim().parse::<u64>().unwrap_or(0))
        .collect()
}

/// Compares two version strings numerically with trailing-zero normalization ("2.0" == "2.0.0").
pub fn compare_versions(a: &str, b: &str) -> Ordering {
    let va = parse_version_nums(a);
    let vb = parse_version_nums(b);
    let max_len = va.len().max(vb.len());
    for i in 0..max_len {
        let na = *va.get(i).unwrap_or(&0);
        let nb = *vb.get(i).unwrap_or(&0);
        match na.cmp(&nb) {
            Ordering::Equal => continue,
            other => return other,
        }
    }
    Ordering::Equal
}

pub fn is_newer_version(current: &str, latest: &str) -> bool {
    compare_versions(latest, current) == Ordering::Greater
}

#[derive(Deserialize)]
struct GhRelease {
    tag_name: Option<String>,
    name: Option<String>,
    body: Option<String>,
    html_url: Option<String>,
    assets: Option<Vec<GhAsset>>,
}

#[derive(Deserialize)]
struct GhAsset {
    name: String,
    size: Option<u64>,
    browser_download_url: String,
}

fn pick_app_asset(assets: &[GhAsset]) -> Option<&GhAsset> {
    #[cfg(windows)]
    {
        assets
            .iter()
            .find(|a| a.name.eq_ignore_ascii_case("HsModConfiguration.exe"))
            .or_else(|| {
                assets
                    .iter()
                    .find(|a| a.name.to_ascii_lowercase().ends_with(".exe"))
            })
            .or_else(|| assets.first())
    }
    #[cfg(not(windows))]
    {
        assets
            .iter()
            .find(|a| a.name.eq_ignore_ascii_case("HsModConfiguration.exe"))
            .or_else(|| assets.first())
    }
}

pub async fn check_app_update() -> Result<AppUpdateInfo, String> {
    let client = build_client()?;
    let url = format!("https://api.github.com/repos/{APP_REPO}/releases/latest");
    let resp = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("检查管理器更新失败: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("检查管理器更新失败: HTTP {}", resp.status()));
    }

    let rel: GhRelease = resp
        .json()
        .await
        .map_err(|e| format!("解析 Release 信息失败: {e}"))?;

    let latest_raw = rel
        .tag_name
        .clone()
        .or_else(|| rel.name.clone())
        .unwrap_or_else(|| CURRENT_VERSION.to_string());
    let latest_clean = latest_raw.trim().trim_start_matches(['v', 'V']).to_string();
    let has_update = is_newer_version(CURRENT_VERSION, &latest_clean);

    let asset = rel.assets.as_deref().and_then(pick_app_asset);

    Ok(AppUpdateInfo {
        current_version: CURRENT_VERSION.to_string(),
        latest_version: latest_clean,
        has_update,
        release_notes: rel.body.unwrap_or_default().trim().to_string(),
        release_url: rel
            .html_url
            .unwrap_or_else(|| format!("https://github.com/{APP_REPO}/releases/latest")),
        download_url: asset
            .map(|a| a.browser_download_url.clone())
            .unwrap_or_default(),
        asset_name: asset
            .map(|a| a.name.clone())
            .unwrap_or_else(|| "HsModConfiguration.exe".into()),
        size: asset.and_then(|a| a.size).unwrap_or(0),
    })
}

fn emit_progress(app: &AppHandle, step: &str, percent: u8, detail: impl Into<String>) {
    let _ = app.emit(
        "app-update-progress",
        InstallProgress {
            step: step.into(),
            percent,
            detail: detail.into(),
        },
    );
}

/// Validates that downloaded bytes look like an actual native executable (not an HTML error page).
pub fn validate_executable_bytes(bytes: &[u8]) -> Result<(), String> {
    if bytes.len() < 64 * 1024 {
        return Err("下载文件过小，可能不是有效的安装包，请检查网络或更换镜像后重试。".into());
    }
    #[cfg(windows)]
    {
        if bytes.len() < 2 || bytes[0] != b'M' || bytes[1] != b'Z' {
            return Err("下载的文件不是有效的 Windows 可执行程序（PE 校验失败），请更换下载镜像或前往 GitHub 手动下载。".into());
        }
    }
    #[cfg(not(windows))]
    {
        let valid_magic = (bytes.len() >= 2 && bytes[0] == b'M' && bytes[1] == b'Z')
            || (bytes.len() >= 4 && &bytes[0..4] == b"\x7fELF")
            || (bytes.len() >= 4
                && matches!(
                    &bytes[0..4],
                    [0xCF, 0xFA, 0xED, 0xFE]
                        | [0xFE, 0xED, 0xFA, 0xCF]
                        | [0xCA, 0xFE, 0xBA, 0xBE]
                ));
        if !valid_magic {
            return Err("下载的文件格式校验失败，请检查下载链接或镜像地址。".into());
        }
    }
    Ok(())
}

/// Removes leftover `.old` / `.new` files left from a previous self-update.
pub fn cleanup_old_updater_artifacts() {
    let Ok(exe) = std::env::current_exe() else {
        return;
    };
    let old_path = with_suffix(&exe, ".old");
    let new_path = with_suffix(&exe, ".new");
    if old_path.exists() {
        let _ = fs::remove_file(old_path);
    }
    if new_path.exists() {
        let _ = fs::remove_file(new_path);
    }
}

fn with_suffix(path: &Path, suffix: &str) -> PathBuf {
    let mut os = path.as_os_str().to_os_string();
    os.push(suffix);
    PathBuf::from(os)
}

/// Downloads the latest executable and replaces the current single-file binary, then restarts.
pub async fn download_and_install_update(
    app: AppHandle,
    download_url: String,
    mirror_prefix: String,
) -> Result<(), String> {
    if download_url.trim().is_empty() {
        return Err("未找到最新版本的下载地址，请前往 Release 页面手动下载。".into());
    }

    let current_exe =
        std::env::current_exe().map_err(|e| format!("无法获取当前程序路径: {e}"))?;
    let final_url = apply_mirror(download_url.trim(), &mirror_prefix);
    let client = build_client()?;

    emit_progress(&app, "连接下载服务器", 5, "正在请求最新版本程序...");

    let mut resp = client
        .get(&final_url)
        .send()
        .await
        .map_err(|e| format!("下载新版管理器失败: {e}"))?;
    if !resp.status().is_success() {
        return Err(format!(
            "下载新版管理器失败: HTTP {}（可尝试切换或清空加速镜像）",
            resp.status()
        ));
    }

    let total = resp.content_length();
    let mut bytes = Vec::with_capacity(total.unwrap_or(4 * 1024 * 1024) as usize);
    let mut downloaded = 0u64;
    let mut last_pct = 5u8;

    while let Some(chunk) = resp
        .chunk()
        .await
        .map_err(|e| format!("读取更新数据流失败: {e}"))?
    {
        bytes.extend_from_slice(&chunk);
        downloaded += chunk.len() as u64;
        let pct = match total {
            Some(t) if t > 0 => 8 + ((downloaded * 78) / t) as u8,
            _ => 50,
        }
        .min(86);
        if pct != last_pct {
            last_pct = pct;
            let detail = match total {
                Some(t) if t > 0 => format!(
                    "已下载 {:.2} MB / {:.2} MB",
                    downloaded as f64 / (1024.0 * 1024.0),
                    t as f64 / (1024.0 * 1024.0)
                ),
                _ => format!("已下载 {:.2} MB", downloaded as f64 / (1024.0 * 1024.0)),
            };
            emit_progress(&app, "正在下载最新版本", pct, detail);
        }
    }

    emit_progress(&app, "校验更新包完整性", 90, "检查可执行文件签名与大小...");
    validate_executable_bytes(&bytes)?;

    let staging_path = with_suffix(&current_exe, ".new");
    {
        let mut f = fs::File::create(&staging_path)
            .map_err(|e| format!("写入更新临时文件失败（请检查目录写入权限）: {e}"))?;
        f.write_all(&bytes)
            .map_err(|e| format!("保存更新临时文件失败: {e}"))?;
        let _ = f.sync_all();
    }

    emit_progress(&app, "正在替换并重启程序", 96, "即将自动启动新版本...");
    apply_self_replace_and_relaunch(&current_exe, &staging_path)?;

    emit_progress(&app, "更新完成，正在重启", 100, "正在退出旧版本...");
    let app_for_exit = app.clone();
    tokio::spawn(async move {
        tokio::time::sleep(Duration::from_millis(250)).await;
        app_for_exit.exit(0);
    });
    Ok(())
}

#[cfg(windows)]
fn apply_self_replace_and_relaunch(current_exe: &Path, staging_path: &Path) -> Result<(), String> {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;

    let backup_path = with_suffix(current_exe, ".old");
    if backup_path.exists() {
        let _ = fs::remove_file(&backup_path);
    }

    // Strategy A: Windows allows renaming a running executable on NTFS, then moving the new binary in place.
    if fs::rename(current_exe, &backup_path).is_ok() {
        match fs::rename(staging_path, current_exe) {
            Ok(()) => {
                Command::new(current_exe)
                    .spawn()
                    .map_err(|e| format!("新版本已就位，但自动重启失败，请手动重新打开程序: {e}"))?;
                return Ok(());
            }
            Err(e) => {
                // Roll back cleanly if moving the new executable fails
                let _ = fs::rename(&backup_path, current_exe);
                let _ = fs::remove_file(staging_path);
                return Err(format!("替换程序文件失败: {e}"));
            }
        }
    }

    // Strategy B fallback: detached batch script waits for current process exit, moves file, and relaunches.
    let bat_path = std::env::temp_dir().join(format!(
        "hsmod_cfg_update_{}.cmd",
        std::process::id()
    ));
    let cur_str = current_exe.to_string_lossy();
    let new_str = staging_path.to_string_lossy();
    let script = format!(
        "@echo off\r\n\
         chcp 65001 >nul\r\n\
         setlocal\r\n\
         for /L %%i in (1,1,20) do (\r\n\
           move /Y \"{new_str}\" \"{cur_str}\" >nul 2>&1 && goto :launch\r\n\
           timeout /t 1 /nobreak >nul\r\n\
         )\r\n\
         :launch\r\n\
         start \"\" \"{cur_str}\"\r\n\
         del \"%~f0\" >nul 2>&1\r\n"
    );
    fs::write(&bat_path, script).map_err(|e| format!("创建更新辅助脚本失败: {e}"))?;

    Command::new("cmd")
        .args(["/C", &bat_path.to_string_lossy()])
        .creation_flags(CREATE_NO_WINDOW)
        .spawn()
        .map_err(|e| format!("启动更新辅助脚本失败: {e}"))?;

    Ok(())
}

#[cfg(not(windows))]
fn apply_self_replace_and_relaunch(current_exe: &Path, staging_path: &Path) -> Result<(), String> {
    use std::os::unix::fs::PermissionsExt;

    if let Ok(meta) = fs::metadata(staging_path) {
        let mut perms = meta.permissions();
        perms.set_mode(0o755);
        let _ = fs::set_permissions(staging_path, perms);
    }
    fs::rename(staging_path, current_exe).map_err(|e| format!("替换可执行文件失败: {e}"))?;
    Command::new(current_exe)
        .spawn()
        .map_err(|e| format!("新版本已替换，但自动重启失败: {e}"))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_version_comparison() {
        assert!(!is_newer_version("2.0.0", "2.0"));
        assert!(!is_newer_version("2.0.1", "2.0"));
        assert!(!is_newer_version("2.0.1", "2.0.1"));
        assert!(!is_newer_version("2.0.1", "v2.0.1"));
        assert!(is_newer_version("2.0", "2.0.1"));
        assert!(is_newer_version("2.0.0", "2.0.1"));
        assert!(is_newer_version("2.0.1", "2.0.2"));
        assert!(is_newer_version("2.0.1", "v2.1"));
        assert!(is_newer_version("2.0.9", "2.0.10"));
        assert!(is_newer_version("2.0.1", "3.0"));
    }

    #[test]
    fn test_validate_executable_bytes() {
        assert!(validate_executable_bytes(b"<html>404</html>").is_err());
        let mut fake_pe = vec![0u8; 70 * 1024];
        fake_pe[0] = b'M';
        fake_pe[1] = b'Z';
        assert!(validate_executable_bytes(&fake_pe).is_ok());

        let mut html_page = vec![b' '; 70 * 1024];
        html_page[..6].copy_from_slice(b"<html>");
        assert!(validate_executable_bytes(&html_page).is_err());
    }
}
