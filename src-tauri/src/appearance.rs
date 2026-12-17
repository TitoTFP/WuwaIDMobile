use crate::pak::model::PakResult;
use tauri::AppHandle;

#[cfg(target_os = "android")]
use tauri::{
    plugin::{Builder, PluginHandle, TauriPlugin},
    Manager, Runtime,
};

#[cfg(target_os = "android")]
struct Appearance<R: Runtime>(PluginHandle<R>);

#[cfg(target_os = "android")]
pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("appearance")
        .setup(|app, api| {
            let plugin = api.register_android_plugin("com.titotfp.wuwaid", "AppearancePlugin")?;
            app.manage(Appearance(plugin));
            Ok(())
        })
        .build()
}

// System bars must follow the resolved WebView theme, not Android's theme.
// This only updates window chrome and never acquires game/storage access.
#[tauri::command]
pub async fn wuwa_set_theme(app: AppHandle, dark: bool) -> PakResult<()> {
    tauri::async_runtime::spawn_blocking(move || {
        #[cfg(target_os = "android")]
        {
            app.state::<Appearance<tauri::Wry>>()
                .0
                .run_mobile_plugin::<()>("setTheme", serde_json::json!({ "dark": dark }))
                .map_err(|error| error.to_string())
        }
        #[cfg(not(target_os = "android"))]
        {
            let _ = (app, dark);
            Ok(())
        }
    })
    .await
    .map_err(|error| error.to_string())?
}
