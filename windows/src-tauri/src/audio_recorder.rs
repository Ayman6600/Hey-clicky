/**
 * Native Audio Stream Helper for Rust CPAL
 * Identifies default Windows recording devices and handles PCM16 buffer metadata.
 */

pub fn verify_audio_input_hardware_available() -> Result<String, String> {
  use cpal::traits::{DeviceTrait, HostTrait};
  
  let host = cpal::default_host();
  let input_device = host
    .default_input_device()
    .ok_or_else(|| "No default microphone audio input device detected".to_string())?;

  let device_name = input_device
    .name()
    .unwrap_or_else(|_| "Default Windows Microphone".to_string());

  Ok(device_name)
}
