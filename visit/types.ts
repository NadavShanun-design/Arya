export type VisitTranscriptItem = {
  t: number; // ms timestamp
  speaker: 'me' | 'clinician' | 'unknown';
  text: string;
};

export type Visit = {
  id: string;
  startedAt: number;
  endedAt: number;
  facility?: string;
  clinician?: string;
  transcript: VisitTranscriptItem[];
  keyMoments: string[];
  followUps: string[];
  medChanges: string[];
  files: string[];
};



