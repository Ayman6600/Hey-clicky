/**
 * Sound Effects Player for Clicky
 * Plays the native Clicky companion sound effects from leanring-buddy:
 * - enter.mp3: Played on push-to-talk start / interaction
 * - eshop.mp3: Played on task completion / pointing arrival
 * - ff.mp3: Ambient / onboarding sound
 */

export class ClickySoundEffectsPlayer {
  private static enterSoundAudio: HTMLAudioElement | null = null;
  private static eshopSoundAudio: HTMLAudioElement | null = null;

  public static playEnterSound(): void {
    try {
      if (!this.enterSoundAudio) {
        this.enterSoundAudio = new Audio('/sounds/enter.mp3');
        this.enterSoundAudio.volume = 0.6;
      }
      this.enterSoundAudio.currentTime = 0;
      this.enterSoundAudio.play().catch(() => {});
    } catch (_) {}
  }

  public static playCompletionSound(): void {
    try {
      if (!this.eshopSoundAudio) {
        this.eshopSoundAudio = new Audio('/sounds/eshop.mp3');
        this.eshopSoundAudio.volume = 0.5;
      }
      this.eshopSoundAudio.currentTime = 0;
      this.eshopSoundAudio.play().catch(() => {});
    } catch (_) {}
  }
}
