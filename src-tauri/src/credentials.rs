
use keyring::Entry;

const SERVICE: &str = "com.nolan.player";

#[tauri::command]
pub fn save_credential(
    key: String,
    password: String,
) -> Result<(), String> {
    let entry = Entry::new(SERVICE, &key)
        .map_err(|e| e.to_string())?;

    entry
        .set_password(&password)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_credential(
    key: String,
) -> Result<Option<String>, String> {
    let entry = Entry::new(SERVICE, &key)
        .map_err(|e| e.to_string())?;

    match entry.get_password() {
        Ok(password) => Ok(Some(password)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(error) => Err(error.to_string()),
    }
}

#[tauri::command]
pub fn delete_credential(
    key: String,
) -> Result<(), String> {
    let entry = Entry::new(SERVICE, &key)
        .map_err(|e| e.to_string())?;

    match entry.delete_credential() {
        Ok(()) => Ok(()),
        Err(keyring::Error::NoEntry) => Ok(()),
        Err(error) => Err(error.to_string()),
    }
}