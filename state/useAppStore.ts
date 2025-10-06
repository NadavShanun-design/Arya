import { create } from 'zustand';
import { PatientContext } from '@/domain/context';

type ConnectionProvider = 'appleHealth' | 'googleFit' | 'fitbit' | 'garmin';

export type ConnectionStatus = {
  connected: boolean;
  lastSyncAt?: string;
};

type ConsentFlags = {
  termsAccepted: boolean;
  dataSharingAccepted: boolean;
  audioConsent: boolean;
};

type Profile = {
  name?: string;
  email?: string;
  avatarUrl?: string;
};

type AuthState = {
  isAuthenticated: boolean;
  token?: string;
};

type AppState = {
  auth: AuthState;
  profile: Profile;
  connections: Record<ConnectionProvider, ConnectionStatus>;
  ehrLinked: boolean;
  consent: ConsentFlags;
  patientContext?: PatientContext;

  setAuth: (auth: Partial<AuthState>) => void;
  setProfile: (profile: Partial<Profile>) => void;
  setConnection: (provider: ConnectionProvider, status: ConnectionStatus) => void;
  setEhrLinked: (linked: boolean) => void;
  setConsent: (consent: Partial<ConsentFlags>) => void;
  setPatientContext: (ctx: PatientContext) => void;
  reset: () => void;
};

const defaultState: Omit<AppState, 'setAuth' | 'setProfile' | 'setConnection' | 'setEhrLinked' | 'setConsent' | 'setPatientContext' | 'reset'> = {
  auth: { isAuthenticated: false },
  profile: {},
  connections: {
    appleHealth: { connected: false },
    googleFit: { connected: false },
    fitbit: { connected: false },
    garmin: { connected: false },
  },
  ehrLinked: false,
  consent: { termsAccepted: false, dataSharingAccepted: false, audioConsent: false },
};

export const useAppStore = create<AppState>((set) => ({
  ...defaultState,
  setAuth: (auth) => set((s) => ({ auth: { ...s.auth, ...auth } })),
  setProfile: (profile) => set((s) => ({ profile: { ...s.profile, ...profile } })),
  setConnection: (provider, status) =>
    set((s) => ({ connections: { ...s.connections, [provider]: status } })),
  setEhrLinked: (linked) => set(() => ({ ehrLinked: linked })),
  setConsent: (consent) => set((s) => ({ consent: { ...s.consent, ...consent } })),
  setPatientContext: (ctx) => set(() => ({ patientContext: ctx })),
  reset: () => set(() => ({ ...defaultState })),
}));

export const usePatientContext = () => useAppStore((s) => s.patientContext);


