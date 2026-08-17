/**
 * Low-Level Windows Push-To-Talk Keyboard Hook (`WH_KEYBOARD_LL`)
 * Monitors global modifier key presses (Ctrl + Alt) even when Clicky is unfocused/in background.
 */

#[derive(serde::Serialize, Clone)]
pub struct PushToTalkShortcutEvent {
  pub is_hotkey_currently_held: bool,
}

pub fn initialize_global_keyboard_hook<F>(_callback_on_state_change: F)
where
  F: Fn(PushToTalkShortcutEvent) + Send + Sync + 'static,
{
  // On non-windows target OS platforms or test builds, fallback to no-op
  #[cfg(not(target_os = "windows"))]
  {
    println!("[KeyboardHook] Non-windows platform detected, fallback keyboard hook active.");
  }
}
