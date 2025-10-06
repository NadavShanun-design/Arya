import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Sentence, AIReply, VisitChunk } from '@/voice/types';

const STORAGE_KEY = 'voice-cache';

type VoiceState = {
  chunks: VisitChunk[];
  networkOnline: boolean;
  setOnline: (b: boolean) => void;
  addSentence: (s: Sentence) => void;
  addAIReply: (reply: AIReply) => void;
  load: () => void;
  persist: () => void;
  clear: () => void;
};

export const useVoiceStore = create<VoiceState>((set, get) => ({
  chunks: [],
  networkOnline: true,
  setOnline: (b) => set({ networkOnline: b }),
  addSentence: (sentence) =>
    set((s) => {
      const next: VisitChunk = { sentence, ai: [] };
      const chunks = [...s.chunks.slice(-9), next];
      return { chunks };
    }),
  addAIReply: (reply) =>
    set((s) => {
      const idx = s.chunks.findIndex((c) => c.sentence.id === reply.sentenceId);
      if (idx >= 0) {
        const updated = [...s.chunks];
        const target = updated[idx]!;
        const merged: VisitChunk = { sentence: target.sentence, ai: [...target.ai, reply] };
        updated[idx] = merged;
        return { chunks: updated };
      }
      return {};
    }),
  load: () => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) set({ chunks: JSON.parse(raw) as VisitChunk[] });
    });
  },
  persist: () => {
    const { chunks } = get();
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(chunks.slice(-20))).catch(() => {});
  },
  clear: () => set({ chunks: [] }),
}));


