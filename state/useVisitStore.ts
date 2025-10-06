import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Visit } from '@/visit/types';

const VISITS_KEY = 'visits';
const AUDIT_KEY = 'audit';

type VisitState = {
  visits: Visit[];
  audit: Array<{ t: number; event: string }>;
  addVisit: (v: Visit) => void;
  log: (event: string) => void;
  load: () => void;
  purgeAll: () => void;
};

export const useVisitStore = create<VisitState>((set, get) => ({
  visits: [],
  audit: [],
  addVisit: async (v) => {
    const visits = [...get().visits, v].slice(-50);
    await AsyncStorage.setItem(VISITS_KEY, JSON.stringify(visits));
    set({ visits });
  },
  log: async (event) => {
    const entry = { t: Date.now(), event };
    const audit = [...get().audit, entry].slice(-200);
    await AsyncStorage.setItem(AUDIT_KEY, JSON.stringify(audit));
    set({ audit });
  },
  load: async () => {
    const vraw = await AsyncStorage.getItem(VISITS_KEY);
    const araw = await AsyncStorage.getItem(AUDIT_KEY);
    set({ visits: vraw ? JSON.parse(vraw) : [], audit: araw ? JSON.parse(araw) : [] });
  },
  purgeAll: async () => {
    await AsyncStorage.removeItem(VISITS_KEY);
    await AsyncStorage.removeItem(AUDIT_KEY);
    set({ visits: [], audit: [] });
  },
}));
