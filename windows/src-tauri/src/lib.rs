pub mod audio_recorder;
pub mod keyboard_hook;
pub mod screen_capture;
pub mod tray;

use tauri::Manager;

#[tauri::command]
fn capture_screen_command() -> Result<screen_capture::ScreenCaptureResult, String> {
  screen_capture::capture_active_monitors()
}

#[tauri::command]
fn check_microphone_command() -> Result<String, String> {
  audio_recorder::verify_audio_input_hardware_available()
}

#[tauri::command]
fn hide_companion_panel_command(window: tauri::Window) -> Result<(), String> {
  window.hide().map_err(|err| err.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_shell::init())
    .plugin(tauri_plugin_global_shortcut::Builder::new().build())
    .setup(|app| {
      // Set up Windows system tray
      if let Err(err) = tray::build_system_tray_menu(app.handle()) {
        println!("[Clicky] Failed to setup system tray: {}", err);
      }

      // Configure overlay window click-through
      if let Some(overlay_window) = app.get_webview_window("overlay") {
        let _ = overlay_window.set_ignore_cursor_events(true);
      }

      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      capture_screen_command,
      check_microphone_command,
      hide_companion_panel_command
    ])
    .run(tauri::generate_context!())
    .expect("error while running clicky windows application");
}
