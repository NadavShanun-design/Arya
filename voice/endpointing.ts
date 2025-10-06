import { EmitterSubscription } from 'react-native';

type EndpointEvents = {
  onStart?: () => void;
  onPartial?: (text: string) => void;
  onSentence?: (text: string) => void;
  onEnd?: () => void;
};

// Simple on-device VAD + endpointing stub using energy levels passed in per frame.
// Join gaps < 250ms, end after 600ms silence or EOS punctuation.
export class Endpointing {
  private buffer: string = '';
  private lastVoiceTs = 0;
  private startedTs = 0;
  private silenceTimer: ReturnType<typeof setTimeout> | undefined;
  private listeners: EndpointEvents;

  constructor(listeners: EndpointEvents) {
    this.listeners = listeners;
  }

  start(now: number = Date.now()) {
    this.buffer = '';
    this.startedTs = now;
    this.lastVoiceTs = now;
    this.listeners.onStart?.();
  }

  pushPartial(text: string, energy: number, ts: number = Date.now()) {
    if (!this.startedTs) this.start(ts);
    // Treat energy > threshold as speech
    if (energy > 0.2) {
      this.lastVoiceTs = ts;
    }
    this.buffer = text;
    this.listeners.onPartial?.(text);

    // End-of-sentence punctuation triggers immediate sentence
    if (/([\.!?])\s?$/.test(text)) {
      this.flushSentence();
      return;
    }

    // Silence-based endpoint after 600ms since last voice
    this.scheduleSilenceCheck(ts);
  }

  private scheduleSilenceCheck(now: number) {
    if (this.silenceTimer) clearTimeout(this.silenceTimer);
    const dt = now - this.lastVoiceTs;
    const remaining = Math.max(0, 600 - dt);
    this.silenceTimer = setTimeout(() => {
      const gap = Date.now() - this.lastVoiceTs;
      if (gap >= 600) this.flushSentence();
    }, remaining);
  }

  private flushSentence() {
    const text = this.buffer.trim();
    if (text.length) {
      this.listeners.onSentence?.(text);
    }
    this.buffer = '';
    this.lastVoiceTs = Date.now();
  }

  stop() {
    if (this.silenceTimer) clearTimeout(this.silenceTimer);
    if (this.buffer.trim().length) this.listeners.onSentence?.(this.buffer.trim());
    this.buffer = '';
    this.listeners.onEnd?.();
    this.startedTs = 0;
  }
}


