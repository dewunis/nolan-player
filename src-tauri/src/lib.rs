mod credentials;
mod iptv;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            credentials::save_credential,
            credentials::get_credential,
            credentials::delete_credential,
            iptv::commands::get_iptv_summary,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
