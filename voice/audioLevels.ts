import { Audio } from 'expo-av';

export class AudioLevelMonitor {
  private recording: Audio.Recording | null = null;
  private onLevelUpdate: (level: number) => void;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private isActive: boolean = false;

  constructor(onLevelUpdate: (level: number) => void) {
    this.onLevelUpdate = onLevelUpdate;
  }

  async start(recording: Audio.Recording) {
    this.recording = recording;
    this.isActive = true;
    
    try {
      // Enable metering for audio level monitoring
      recording.setOnRecordingStatusUpdate((status) => {
        if (this.isActive && status.isRecording && status.metering !== undefined) {
          // Metering is in dB, normalize to 0-1 scale
          // Typical range: -160 dB (silence) to 0 dB (max)
          // Convert to 0-1 scale with some smoothing
          const rawLevel = status.metering;
          const normalized = this.normalizeAudioLevel(rawLevel);
          this.onLevelUpdate(normalized);
          
          console.log('[AudioLevel] Raw dB:', rawLevel, 'Normalized:', normalized.toFixed(3));
        }
      });

      // Set progress update interval for frequent updates
      recording.setProgressUpdateInterval(100); // Update every 100ms for smooth animation
      
      console.log('[AudioLevel] Monitoring started');
    } catch (error) {
      console.error('[AudioLevel] Failed to start monitoring:', error);
      this.onLevelUpdate(0);
    }
  }

  private normalizeAudioLevel(dbLevel: number): number {
    // Convert dB to 0-1 scale
    // -60 dB = silence (0.1)
    // -30 dB = quiet (0.3)
    // -10 dB = loud (0.8)
    // 0 dB = max (1.0)
    
    const minDb = -60;
    const maxDb = 0;
    
    // Clamp the value
    const clampedDb = Math.max(minDb, Math.min(maxDb, dbLevel));
    
    // Normalize to 0-1 range
    const normalized = (clampedDb - minDb) / (maxDb - minDb);
    
    // Apply some smoothing and minimum threshold
    const smoothed = Math.max(0.1, normalized);
    
    return smoothed;
  }

  stop() {
    this.isActive = false;
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    
    this.recording = null;
    this.onLevelUpdate(0);
    
    console.log('[AudioLevel] Monitoring stopped');
  }

  // Get current audio level (for external queries)
  getCurrentLevel(): number {
    // This could be enhanced to return the last known level
    return 0;
  }

  // Check if monitoring is active
  isMonitoring(): boolean {
    return this.isActive && this.recording !== null;
  }
}


