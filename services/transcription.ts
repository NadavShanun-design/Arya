import { Endpointing } from '@/voice/endpointing';

export type TranscriptionStream = {
  startStream: (ctx?: Record<string, unknown>) => void;
  pushAudio: (frame: { ts: number; samples: Int16Array }) => void;
  stopStream: () => void;
};

export function createMockTranscriptionService(
  listeners: {
    onPartial: (text: string) => void;
    onSentence: (text: string) => void;
    onEnd?: () => void;
  },
): TranscriptionStream {
  const endpoint = new Endpointing({
    onStart: () => {},
    onPartial: listeners.onPartial,
    onSentence: listeners.onSentence,
    onEnd: listeners.onEnd,
  });

  let started = false;
  let fakeText = '';

  return {
    startStream: () => {
      started = true;
      endpoint.start();
    },
    pushAudio: ({ ts }) => {
      if (!started) return;
      // Generate synthetic incremental tokens to simulate ASR partials
      const tokens = ['the', ' patient', ' feels', ' chest', ' tightness', '.', ' new', ' line'];
      fakeText += tokens[Math.floor((ts / 300) % tokens.length)] ?? '';
      // Energy oscillates so endpointing sometimes triggers via silence
      const energy = Math.abs(Math.sin(ts / 500));
      endpoint.pushPartial(fakeText, energy, ts);
    },
    stopStream: () => {
      started = false;
      endpoint.stop();
      fakeText = '';
    },
  };
}



