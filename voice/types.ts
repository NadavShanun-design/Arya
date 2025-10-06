export type Sentence = { id: string; text: string; startedAt: number; endedAt: number };
export type AIReply = { id: string; sentenceId: string; text: string; createdAt: number };
export type VisitChunk = { sentence: Sentence; ai: AIReply[] };



