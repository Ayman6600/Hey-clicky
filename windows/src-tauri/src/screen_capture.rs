use base64::{engine::general_purpose, Engine as _};
use image::ImageOutputFormat;
use std::io::Cursor;
use xcap::Monitor;

#[derive(serde::Serialize)]
pub struct ScreenCaptureResult {
  pub primary_display_index: u32,
  pub screenshot_base64_jpeg: String,
  pub display_width_pixels: u32,
  pub display_height_pixels: u32,
}

pub fn capture_active_monitors() -> Result<ScreenCaptureResult, String> {
  let available_monitors = Monitor::all().map_err(|err| err.to_string())?;

  if available_monitors.is_empty() {
    return Err("No active displays found for screen capture".to_string());
  }

  // Capture primary monitor (or first available display)
  let primary_monitor = available_monitors
    .into_iter()
    .find(|m| m.is_primary())
    .or_else(|| Monitor::all().ok()?.into_iter().next())
    .ok_or_else(|| "Failed to isolate primary display".to_string())?;

  let monitor_width = primary_monitor.width();
  let monitor_height = primary_monitor.height();

  let captured_image_buffer = primary_monitor.capture_image().map_err(|err| err.to_string())?;

  let dynamic_image = image::DynamicImage::ImageRgba8(captured_image_buffer);
  let mut jpeg_bytes_cursor = Cursor::new(Vec::new());
  dynamic_image
    .write_to(&mut jpeg_bytes_cursor, ImageOutputFormat::Jpeg(75))
    .map_err(|err| err.to_string())?;

  let base64_encoded_jpeg = general_purpose::STANDARD.encode(jpeg_bytes_cursor.into_inner());

  Ok(ScreenCaptureResult {
    primary_display_index: 0,
    screenshot_base64_jpeg: base64_encoded_jpeg,
    display_width_pixels: monitor_width,
    display_height_pixels: monitor_height,
  })
}
