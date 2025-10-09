import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import OpenAI from 'openai';

const app = express();
app.use(cors());

const uploadDir = path.join(process.cwd(), 'tmp');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => cb(null, Date.now() + '-' + file.originalname),
  }),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.get('/', (_req, res) => res.send('OK'));

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Debug: env and readiness (does not leak key)
app.get('/debug', (_req, res) => {
  const hasKey = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.startsWith('sk-'));
  res.json({
    ok: true,
    env: {
      OPENAI_API_KEY_PRESENT: hasKey,
    },
    time: new Date().toISOString(),
  });
});

app.post('/transcribe', upload.single('audio'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'file missing' });
  if (!process.env.OPENAI_API_KEY) {
    console.error('[transcribe] missing OPENAI_API_KEY');
    try { fs.unlinkSync(req.file.path); } catch {}
    return res.status(500).json({ error: 'server not configured: missing OPENAI_API_KEY' });
  }

  const modelPrimary = 'gpt-4o-mini-transcribe';
  const modelFallback = 'whisper-1';
  const { language, prompt, sessionId, index } = req.body || {};
  const t0 = Date.now();
  const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  console.log('[transcribe] recv', {
    requestId,
    sessionId,
    index,
    size: req.file.size,
    mimetype: req.file.mimetype,
    name: req.file.originalname,
    path: req.file.path,
    language,
  });

  async function transcribe(model) {
    const result = await openai.audio.transcriptions.create({
      file: fs.createReadStream(req.file.path),
      model,
      // language,
      // prompt,
    });
    return result;
  }

  try {
    const r1 = await transcribe(modelPrimary);
    if (!r1?.text) throw new Error('empty');
    const ms = Date.now() - t0;
    console.log('[transcribe] ok', { requestId, model: modelPrimary, ms, sessionId, index });
    res.json({ model: modelPrimary, transcript: r1.text, ms, sessionId, index, requestId });
  } catch (e1) {
    const e1msg = e1?.response?.data || e1?.message || String(e1);
    console.warn('[transcribe] primary failed', { requestId, sessionId, index, error: e1msg });
    try {
      const r2 = await transcribe(modelFallback);
      if (!r2?.text) throw new Error('empty');
      const ms = Date.now() - t0;
      console.log('[transcribe] fallback ok', { requestId, model: modelFallback, ms, sessionId, index });
      res.json({ model: modelFallback, transcript: r2.text, note: 'fallback used', ms, sessionId, index, requestId });
    } catch (e2) {
      const e2msg = e2?.response?.data || e2?.message || String(e2);
      console.error('[transcribe] failed', { requestId, sessionId, index, error: e2msg });
      res.status(500).json({ error: 'transcription failed', message: e2msg, requestId });
    }
  } finally {
    try { fs.unlinkSync(req.file.path); } catch {}
  }
});

// Simple AI completion endpoint to generate short, patient-friendly answers
app.post('/ai', express.json({ limit: '1mb' }), async (req, res) => {
  try {
    const { prompt, context } = req.body || {};
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'prompt required' });
    }

    const system =
      'You are a brief, supportive clinical assistant. Respond in one or two concise sentences, plain language, not medical advice.';

    const resp = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: system },
        ...(context ? [{ role: 'user', content: `Context: ${context}` }] : []),
        { role: 'user', content: prompt },
      ],
      temperature: 0.4,
      max_tokens: 120,
    });

    const text = resp.choices?.[0]?.message?.content?.trim?.() || '';
    if (!text) return res.status(500).json({ error: 'empty completion' });
    res.json({ text });
  } catch (e) {
    res.status(500).json({ error: 'ai failed' });
  }
});

const port = process.env.PORT || 8080;
app.listen(port, () => console.log(`Server on http://localhost:${port}`));


