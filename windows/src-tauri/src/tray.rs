use tauri::{
  menu::{Menu, MenuItem},
  tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
  AppHandle, Manager, Wry,
};

pub fn build_system_tray_menu(app_handle: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
  let toggle_panel_item = MenuItem::with_id(app_handle, "toggle", "Show/Hide Companion Panel", true, None::<&str>)?;
  let quit_app_item = MenuItem::with_id(app_handle, "quit", "Quit Clicky", true, None::<&str>)?;

  let tray_menu = Menu::with_items(app_handle, &[&toggle_panel_item, &quit_app_item])?;

  let _tray = TrayIconBuilder::new()
    .menu(&tray_menu)
    .on_menu_event(|app, event| match event.id.as_ref() {
      "toggle" => {
        if let Some(main_window) = app.get_webview_window("main") {
          let is_visible = main_window.is_visible().unwrap_or(false);
          if is_visible {
            let _ = main_window.hide();
          } else {
            let _ = main_window.show();
            let _ = main_window.set_focus();
          }
        }
      }
      "quit" => {
        app.exit(0);
      }
      _ => {}
    })
    .on_tray_icon_event(|tray, event| {
      if let TrayIconEvent::Click {
        button: MouseButton::Left,
        button_state: MouseButtonState::Up,
        ..
      } = event
      {
        let app = tray.app_handle();
        if let Some(main_window) = app.get_webview_window("main") {
          let is_visible = main_window.is_visible().unwrap_or(false);
          if is_visible {
            let _ = main_window.hide();
          } else {
            let _ = main_window.show();
            let _ = main_window.set_focus();
          }
        }
      }
    })
    .build(app_handle)?;

  Ok(())
}
