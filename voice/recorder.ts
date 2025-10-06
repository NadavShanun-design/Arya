import { Audio } from 'expo-av';

export type PCMFrame = { ts: number; samples: Int16Array };

export class Recorder {
  private recording?: Audio.Recording;
  private onPcm?: (frame: PCMFrame) => void;

  async prepare(onPcm: (frame: PCMFrame) => void) {
    this.onPcm = onPcm;
    await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
  }

  async start() {
    this.recording = new Audio.Recording();
    await this.recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
    await this.recording.startAsync();
    // NOTE: Expo AV does not provide raw PCM frames in Expo Go.
    // We simulate frames for streaming mock by periodic callbacks.
    const interval = setInterval(async () => {
      if (!this.recording) return clearInterval(interval);
      const status = await this.recording.getStatusAsync();
      if (!status.isRecording) return;
      const ts = Date.now();
      const samples = new Int16Array(1600); // ~100ms at 16kHz mono
      this.onPcm?.({ ts, samples });
    }, 100);
  }

  async stop() {
    if (!this.recording) return;
    try {
      await this.recording.stopAndUnloadAsync();
    } catch {}
    this.recording = undefined;
  }
}


