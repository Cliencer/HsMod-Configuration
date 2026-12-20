use crate::hsmod_client;
use crate::installer;
use crate::models::{
    AliveResponse, AppUpdateInfo, BgStatRecord, ConfigPayload, GameInfo, InstallOptions,
    ModTextureItem, ReleaseInfo, SaveConfigItem, SaveResult, SkinsDatabase,
};
use crate::self_update;
use crate::system;
use tauri::AppHandle;

#[tauri::command]
pub async fn check_alive(host: String, port: String) -> AliveResponse {
    hsmod_client::check_alive(&host, &port).await
}

#[tauri::command]
pub async fn fetch_config(
    host: String,
    port: String,
    lang: Option<String>,
) -> Result<ConfigPayload, String> {
    hsmod_client::fetch_config(&host, &port, lang.as_deref()).await
}

#[tauri::command]
pub async fn save_configs(
    host: String,
    port: String,
    items: Vec<SaveConfigItem>,
) -> Result<SaveResult, String> {
    hsmod_client::save_configs(&host, &port, &items).await
}

#[tauri::command]
pub async fn fetch_skins(
    host: String,
    port: String,
    trigger_dump: bool,
) -> Result<SkinsDatabase, String> {
    hsmod_client::fetch_skins(&host, &port, trigger_dump).await
}

#[tauri::command]
pub async fn fetch_hsskins_cfg(host: String, port: String) -> Result<String, String> {
    hsmod_client::fetch_hsskins_cfg(&host, &port).await
}

#[tauri::command]
pub async fn save_hsskins_cfg(
    host: String,
    port: String,
    content: String,
) -> Result<String, String> {
    hsmod_client::save_hsskins_cfg(&host, &port, &content).await
}

#[tauri::command]
pub async fn run_webshell(host: String, port: String, command: String) -> Result<String, String> {
    hsmod_client::run_webshell(&host, &port, &command).await
}

#[tauri::command]
pub async fn fetch_bepinex_log(host: String, port: String) -> Result<String, String> {
    hsmod_client::fetch_bepinex_log(&host, &port).await
}

#[tauri::command]
pub async fn fetch_bg_stats(
    host: String,
    port: String,
    game_path: String,
    online: bool,
) -> Result<Vec<BgStatRecord>, String> {
    if online {
        if let Ok(recs) = hsmod_client::fetch_bg_stats(&host, &port).await {
            if !recs.is_empty() {
                return Ok(recs);
            }
        }
    }
    if !game_path.trim().is_empty() {
        return system::read_local_bg_stats(&game_path);
    }
    Ok(Vec::new())
}

#[tauri::command]
pub fn detect_game_info(override_path: Option<String>) -> GameInfo {
    let path = override_path
        .filter(|s| !s.trim().is_empty())
        .or_else(system::detect_game_path)
        .unwrap_or_default();
    system::get_game_info(&path)
}

#[tauri::command]
pub async fn pick_game_exe() -> Option<GameInfo> {
    let picked = tokio::task::spawn_blocking(system::pick_hearthstone_exe)
        .await
        .ok()
        .flatten()?;
    Some(system::get_game_info(&picked))
}

#[tauri::command]
pub async fn check_latest_release() -> Result<ReleaseInfo, String> {
    installer::check_latest_hsmod_release().await
}

#[tauri::command]
pub async fn install_hsmod(app: AppHandle, options: InstallOptions) -> Result<String, String> {
    installer::install_hsmod(app, options).await
}

#[tauri::command]
pub async fn uninstall_bepinex(game_path: String, keep_config: bool) -> Result<(), String> {
    tokio::task::spawn_blocking(move || installer::uninstall_bepinex(&game_path, keep_config))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn read_local_config(game_path: String) -> Result<ConfigPayload, String> {
    system::read_local_hsmod_cfg(&game_path)
}

#[tauri::command]
pub fn save_local_config(
    game_path: String,
    items: Vec<SaveConfigItem>,
) -> Result<SaveResult, String> {
    system::save_local_hsmod_cfg(&game_path, &items)
}

#[tauri::command]
pub fn read_local_skins(game_path: String) -> Result<SkinsDatabase, String> {
    system::read_local_skins(&game_path)
}

#[tauri::command]
pub fn read_local_hsskins_cfg(game_path: String) -> Result<String, String> {
    system::read_local_hsskins_cfg(&game_path)
}

#[tauri::command]
pub fn save_local_hsskins_cfg(game_path: String, content: String) -> Result<(), String> {
    system::save_local_hsskins_cfg(&game_path, &content)
}

#[tauri::command]
pub fn list_mod_textures(game_path: String) -> Result<Vec<ModTextureItem>, String> {
    system::list_mod_textures(&game_path)
}

#[tauri::command]
pub async fn pick_and_import_mod_textures(game_path: String) -> Result<usize, String> {
    let files = tokio::task::spawn_blocking(system::pick_image_files)
        .await
        .map_err(|e| e.to_string())?;
    if files.is_empty() {
        return Ok(0);
    }
    system::import_mod_textures(&game_path, &files)
}

#[tauri::command]
pub fn delete_mod_texture(game_path: String, file_name: String) -> Result<(), String> {
    system::delete_mod_texture(&game_path, &file_name)
}

#[tauri::command]
pub fn open_target(target: String) -> Result<(), String> {
    system::open_target(&target)
}

#[tauri::command]
pub async fn check_app_update() -> Result<AppUpdateInfo, String> {
    self_update::check_app_update().await
}

#[tauri::command]
pub async fn install_app_update(
    app: AppHandle,
    download_url: String,
    mirror_prefix: String,
) -> Result<(), String> {
    self_update::download_and_install_update(app, download_url, mirror_prefix).await
}
