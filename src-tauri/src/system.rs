use crate::cfg_parser::{
    parse_bg_session_csv, parse_hsmod_cfg, parse_skins_log, update_hsmod_cfg_content,
};
use crate::models::{
    BgStatRecord, ConfigPayload, GameInfo, ModTextureItem, SaveConfigItem, SaveError, SaveResult,
    SkinsDatabase,
};
use std::fs;
use std::path::{Path, PathBuf};

/// Reads Windows PE VS_FIXEDFILEINFO version (`major.minor.build.revision`) in pure Rust.
/// Works identically across Windows, macOS, and Linux with zero OS dependencies.
pub fn read_pe_file_version(path: &Path) -> Option<String> {
    let data = fs::read(path).ok()?;
    let sig = [0xBDu8, 0x04, 0xEF, 0xFE]; // 0xFEEF04BD little-endian
    let pos = data.windows(4).position(|w| w == sig)?;
    if pos + 16 > data.len() {
        return None;
    }
    let ms = u32::from_le_bytes([data[pos + 8], data[pos + 9], data[pos + 10], data[pos + 11]]);
    let ls = u32::from_le_bytes([
        data[pos + 12],
        data[pos + 13],
        data[pos + 14],
        data[pos + 15],
    ]);
    let major = (ms >> 16) & 0xFFFF;
    let minor = ms & 0xFFFF;
    let build = (ls >> 16) & 0xFFFF;
    let rev = ls & 0xFFFF;
    Some(format!("{major}.{minor}.{build}.{rev}"))
}

#[cfg(windows)]
fn read_reg_string(subkey: &str, value_name: &str) -> Option<String> {
    use windows_sys::Win32::Foundation::ERROR_SUCCESS;
    use windows_sys::Win32::System::Registry::{
        RegCloseKey, RegOpenKeyExW, RegQueryValueExW, HKEY, HKEY_LOCAL_MACHINE, KEY_READ, REG_SZ,
    };

    let subkey_w: Vec<u16> = subkey.encode_utf16().chain(std::iter::once(0)).collect();
    let value_w: Vec<u16> = value_name
        .encode_utf16()
        .chain(std::iter::once(0))
        .collect();

    unsafe {
        let mut hkey: HKEY = std::ptr::null_mut();
        if RegOpenKeyExW(
            HKEY_LOCAL_MACHINE,
            subkey_w.as_ptr(),
            0,
            KEY_READ,
            &mut hkey,
        ) != ERROR_SUCCESS
        {
            return None;
        }
        let mut reg_type: u32 = 0;
        let mut data_len: u32 = 0;
        let status = RegQueryValueExW(
            hkey,
            value_w.as_ptr(),
            std::ptr::null_mut(),
            &mut reg_type,
            std::ptr::null_mut(),
            &mut data_len,
        );
        if status != ERROR_SUCCESS || reg_type != REG_SZ || data_len == 0 {
            RegCloseKey(hkey);
            return None;
        }
        let mut buf: Vec<u16> = vec![0; (data_len as usize / 2) + 1];
        let status2 = RegQueryValueExW(
            hkey,
            value_w.as_ptr(),
            std::ptr::null_mut(),
            &mut reg_type,
            buf.as_mut_ptr() as *mut u8,
            &mut data_len,
        );
        RegCloseKey(hkey);
        if status2 != ERROR_SUCCESS {
            return None;
        }
        let end = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
        Some(String::from_utf16_lossy(&buf[..end]))
    }
}

pub fn detect_game_path() -> Option<String> {
    #[cfg(windows)]
    {
        let keys = [
            r"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\Hearthstone",
            r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\Hearthstone",
        ];
        for key in keys {
            if let Some(icon) = read_reg_string(key, "DisplayIcon") {
                let cleaned = icon
                    .split(',')
                    .next()
                    .unwrap_or("")
                    .trim()
                    .trim_matches('"');
                if cleaned.ends_with("Hearthstone.exe") && Path::new(cleaned).exists() {
                    return Some(cleaned.to_string());
                }
            }
            if let Some(loc) = read_reg_string(key, "InstallLocation") {
                let candidate = PathBuf::from(loc.trim().trim_matches('"')).join("Hearthstone.exe");
                if candidate.exists() {
                    return Some(candidate.to_string_lossy().into_owned());
                }
            }
        }
        for drive in ["C", "D", "E", "F"] {
            for rel in [
                r"Program Files (x86)\Hearthstone\Hearthstone.exe",
                r"Program Files\Hearthstone\Hearthstone.exe",
                r"Hearthstone\Hearthstone.exe",
                r"Games\Hearthstone\Hearthstone.exe",
            ] {
                let candidate = PathBuf::from(format!(r"{drive}:\{rel}"));
                if candidate.exists() {
                    return Some(candidate.to_string_lossy().into_owned());
                }
            }
        }
    }

    #[cfg(target_os = "macos")]
    {
        let p = Path::new("/Applications/Hearthstone/Hearthstone.app");
        if p.exists() {
            return Some(p.to_string_lossy().into_owned());
        }
    }

    None
}

pub fn resolve_game_dir(game_path: &str) -> Option<PathBuf> {
    let trimmed = game_path.trim();
    if trimmed.is_empty() {
        return None;
    }
    let p = PathBuf::from(trimmed);
    if p.is_dir() && !trimmed.ends_with(".app") {
        Some(p)
    } else {
        p.parent().map(|d| d.to_path_buf())
    }
}

pub fn get_game_info(game_path: &str) -> GameInfo {
    let trimmed = game_path.trim().to_string();
    let game_dir_buf = resolve_game_dir(&trimmed).unwrap_or_default();
    let game_dir = game_dir_buf.to_string_lossy().into_owned();
    let has_non_ascii_path = !trimmed.is_empty() && !trimmed.is_ascii();
    let bepinex_core = game_dir_buf.join("BepInEx").join("core").join("BepInEx.dll");
    let hsmod_dll = game_dir_buf
        .join("BepInEx")
        .join("plugins")
        .join("HsMod.dll");
    let cfg_path = game_dir_buf
        .join("BepInEx")
        .join("config")
        .join("HsMod.cfg");
    let mod_data_dir = game_dir_buf
        .join("ModData")
        .to_string_lossy()
        .into_owned();

    GameInfo {
        game_path: trimmed,
        game_dir,
        has_non_ascii_path,
        bepinex_installed: bepinex_core.exists(),
        hsmod_version: if hsmod_dll.exists() {
            read_pe_file_version(&hsmod_dll).or_else(|| Some("Unknown".into()))
        } else {
            None
        },
        cfg_exists: cfg_path.exists(),
        mod_data_dir,
    }
}

pub fn pick_hearthstone_exe() -> Option<String> {
    let dialog = rfd::FileDialog::new()
        .set_title("请选择 Hearthstone.exe")
        .add_filter("Hearthstone 可执行文件", &["exe", "app", "x86_64"]);
    let file = dialog.pick_file()?;
    Some(file.to_string_lossy().into_owned())
}

pub fn pick_image_files() -> Vec<String> {
    let dialog = rfd::FileDialog::new()
        .set_title("选择卡牌插画 MOD 图片（支持多选）")
        .add_filter("图片文件", &["jpg", "jpeg", "png", "webp"]);
    dialog
        .pick_files()
        .unwrap_or_default()
        .into_iter()
        .map(|p| p.to_string_lossy().into_owned())
        .collect()
}

pub fn read_local_hsmod_cfg(game_path: &str) -> Result<ConfigPayload, String> {
    let dir = resolve_game_dir(game_path).ok_or_else(|| "尚未设置游戏路径".to_string())?;
    let cfg_path = dir.join("BepInEx").join("config").join("HsMod.cfg");
    if !cfg_path.exists() {
        return Err("未找到本地 BepInEx/config/HsMod.cfg，请先安装并运行一次游戏。".into());
    }
    let content =
        fs::read_to_string(&cfg_path).map_err(|e| format!("读取本地 HsMod.cfg 失败: {e}"))?;
    let items = parse_hsmod_cfg(&content);
    Ok(ConfigPayload {
        mode: "offline".into(),
        language: "zhCN".into(),
        items,
    })
}

pub fn save_local_hsmod_cfg(
    game_path: &str,
    updates: &[SaveConfigItem],
) -> Result<SaveResult, String> {
    let dir = resolve_game_dir(game_path).ok_or_else(|| "尚未设置游戏路径".to_string())?;
    let cfg_path = dir.join("BepInEx").join("config").join("HsMod.cfg");
    if !cfg_path.exists() {
        return Err("本地 HsMod.cfg 不存在".into());
    }
    let content =
        fs::read_to_string(&cfg_path).map_err(|e| format!("读取本地 HsMod.cfg 失败: {e}"))?;
    let pairs: Vec<(String, String, String)> = updates
        .iter()
        .map(|u| (u.section.clone(), u.cfg_key.clone(), u.value.clone()))
        .collect();
    let (new_content, count) = update_hsmod_cfg_content(&content, &pairs);
    fs::write(&cfg_path, new_content).map_err(|e| format!("写入本地 HsMod.cfg 失败: {e}"))?;

    let mut failed = Vec::new();
    if count < updates.len() {
        failed.push(SaveError {
            key: "HsMod.cfg".into(),
            message: format!("共 {} 项，成功更新 {} 项", updates.len(), count),
        });
    }
    Ok(SaveResult {
        succeeded: count,
        failed,
    })
}

pub fn read_local_skins(game_path: &str) -> Result<SkinsDatabase, String> {
    let dir = resolve_game_dir(game_path).ok_or_else(|| "尚未设置游戏路径".to_string())?;
    let log_path = dir.join("BepInEx").join("HsMod").join("skins.log");
    if !log_path.exists() {
        return Ok(parse_skins_log(""));
    }
    let content = fs::read_to_string(&log_path).map_err(|e| format!("读取 skins.log 失败: {e}"))?;
    Ok(parse_skins_log(&content))
}

pub fn read_local_hsskins_cfg(game_path: &str) -> Result<String, String> {
    let dir = resolve_game_dir(game_path).ok_or_else(|| "尚未设置游戏路径".to_string())?;
    let path = dir.join("BepInEx").join("config").join("HsSkins.cfg");
    if !path.exists() {
        return Ok(String::new());
    }
    fs::read_to_string(&path).map_err(|e| format!("读取本地 HsSkins.cfg 失败: {e}"))
}

pub fn save_local_hsskins_cfg(game_path: &str, content: &str) -> Result<(), String> {
    let dir = resolve_game_dir(game_path).ok_or_else(|| "尚未设置游戏路径".to_string())?;
    let config_dir = dir.join("BepInEx").join("config");
    fs::create_dir_all(&config_dir).map_err(|e| format!("创建 config 目录失败: {e}"))?;
    fs::write(config_dir.join("HsSkins.cfg"), content)
        .map_err(|e| format!("保存本地 HsSkins.cfg 失败: {e}"))
}

pub fn read_local_bg_stats(game_path: &str) -> Result<Vec<BgStatRecord>, String> {
    let dir = resolve_game_dir(game_path).ok_or_else(|| "尚未设置游戏路径".to_string())?;
    let path = dir.join("BepInEx").join("HsMod").join("bg_session.csv");
    if !path.exists() {
        return Ok(Vec::new());
    }
    let content = fs::read_to_string(&path).map_err(|e| format!("读取本地酒馆战绩失败: {e}"))?;
    Ok(parse_bg_session_csv(&content))
}

pub fn list_mod_textures(game_path: &str) -> Result<Vec<ModTextureItem>, String> {
    let dir = resolve_game_dir(game_path).ok_or_else(|| "尚未设置游戏路径".to_string())?;
    let mod_dir = dir.join("ModData");
    if !mod_dir.exists() {
        return Ok(Vec::new());
    }
    let mut items = Vec::new();
    for entry in fs::read_dir(&mod_dir).map_err(|e| format!("读取 ModData 失败: {e}"))? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let ext = path
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or("")
            .to_ascii_lowercase();
        if !matches!(ext.as_str(), "jpg" | "jpeg" | "png" | "webp") {
            continue;
        }
        let file_name = entry.file_name().to_string_lossy().into_owned();
        let stem = path
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("")
            .to_string();
        let card_id = stem.rsplit('-').next().unwrap_or(&stem).trim().to_string();
        let is_signature = stem.contains("异画") || stem.to_ascii_uppercase().contains("SIGNATURE");
        let size = entry.metadata().map(|m| m.len()).unwrap_or(0);
        items.push(ModTextureItem {
            file_name,
            full_path: path.to_string_lossy().into_owned(),
            card_id,
            is_signature,
            size,
        });
    }
    items.sort_by(|a, b| a.file_name.cmp(&b.file_name));
    Ok(items)
}

pub fn import_mod_textures(game_path: &str, files: &[String]) -> Result<usize, String> {
    let dir = resolve_game_dir(game_path).ok_or_else(|| "尚未设置游戏路径".to_string())?;
    let mod_dir = dir.join("ModData");
    fs::create_dir_all(&mod_dir).map_err(|e| format!("创建 ModData 目录失败: {e}"))?;
    let mut copied = 0usize;
    for src in files {
        let src_path = PathBuf::from(src);
        if let Some(name) = src_path.file_name() {
            fs::copy(&src_path, mod_dir.join(name))
                .map_err(|e| format!("导入 {} 失败: {e}", name.to_string_lossy()))?;
            copied += 1;
        }
    }
    Ok(copied)
}

pub fn delete_mod_texture(game_path: &str, file_name: &str) -> Result<(), String> {
    // Prevent directory traversal
    if file_name.contains('/') || file_name.contains('\\') || file_name.contains("..") {
        return Err("非法文件名".into());
    }
    let dir = resolve_game_dir(game_path).ok_or_else(|| "尚未设置游戏路径".to_string())?;
    let target = dir.join("ModData").join(file_name);
    if target.exists() {
        fs::remove_file(target).map_err(|e| format!("删除文件失败: {e}"))?;
    }
    Ok(())
}

pub fn open_target(target: &str) -> Result<(), String> {
    let trimmed = target.trim();
    if trimmed.is_empty() {
        return Err("路径为空".into());
    }
    if !trimmed.starts_with("http://") && !trimmed.starts_with("https://") {
        let p = Path::new(trimmed);
        if !p.exists() {
            fs::create_dir_all(p).map_err(|e| format!("目录不存在且无法创建: {e}"))?;
        }
    }
    open::that(trimmed).map_err(|e| format!("打开目标失败: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_read_pe_version_synthetic() {
        let mut fake_pe = vec![0u8; 64];
        // Write VS_FIXEDFILEINFO signature at offset 16
        fake_pe[16..20].copy_from_slice(&[0xBD, 0x04, 0xEF, 0xFE]);
        // dwFileVersionMS = 13.1 -> (13 << 16) | 1
        let ms: u32 = (13 << 16) | 1;
        // dwFileVersionLS = 0.0
        let ls: u32 = 0;
        fake_pe[24..28].copy_from_slice(&ms.to_le_bytes());
        fake_pe[28..32].copy_from_slice(&ls.to_le_bytes());

        let tmp = std::env::temp_dir().join("test_hsmod_ver.dll");
        fs::write(&tmp, &fake_pe).unwrap();
        assert_eq!(read_pe_file_version(&tmp), Some("13.1.0.0".into()));
        let _ = fs::remove_file(tmp);
    }
}
