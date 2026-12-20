pub mod cfg_parser;
pub mod commands;
pub mod hsmod_client;
pub mod installer;
pub mod models;
pub mod self_update;
pub mod system;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    self_update::cleanup_old_updater_artifacts();

    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            commands::check_alive,
            commands::fetch_config,
            commands::save_configs,
            commands::fetch_skins,
            commands::fetch_hsskins_cfg,
            commands::save_hsskins_cfg,
            commands::run_webshell,
            commands::fetch_bepinex_log,
            commands::fetch_bg_stats,
            commands::detect_game_info,
            commands::pick_game_exe,
            commands::check_latest_release,
            commands::install_hsmod,
            commands::uninstall_bepinex,
            commands::read_local_config,
            commands::save_local_config,
            commands::read_local_skins,
            commands::read_local_hsskins_cfg,
            commands::save_local_hsskins_cfg,
            commands::list_mod_textures,
            commands::pick_and_import_mod_textures,
            commands::delete_mod_texture,
            commands::open_target,
            commands::check_app_update,
            commands::install_app_update,
        ])
        .run(tauri::generate_context!())
        .expect("error while running HsMod Configuration");
}
