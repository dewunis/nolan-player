use tauri::AppHandle;

#[tauri::command]
pub fn exit_application(app: AppHandle) {
    app.exit(0);
}
