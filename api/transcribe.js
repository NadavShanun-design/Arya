const formidable = require('formidable');
const fs = require('fs');
const path = require('path');
const OpenAI = require('openai');

// Ensure tmp directory exists for file uploads
const uploadDir = path.join('/tmp'); // Vercel's /tmp directory
fs.mkdirSync(uploadDir, { recursive: true });

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

module.exports = {
  config: {
    api: {
      bodyParser: false, // Disable Vercel's default bodyParser to handle multipart forms
    },
  },
};

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!process.env.OPENAI_API_KEY) {
    console.error('[transcribe] missing OPENAI_API_KEY');
    return res.status(500).json({ error: 'server not configured: missing OPENAI_API_KEY' });
  }

  const form = formidable({
    uploadDir: uploadDir,
    keepExtensions: true,
    maxFileSize: 25 * 1024 * 1024, // 25MB limit
  });

  try {
    const [fields, files] = await form.parse(req);
    const file = files.file?.[0]; // formidable returns an array for files

    if (!file) {
      return res.status(400).json({ error: 'file missing' });
    }

    const modelPrimary = 'gpt-4o-mini-transcribe'; // Placeholder for a potentially cheaper/faster model
    const modelFallback = 'whisper-1';
    const language = fields.language?.[0] || 'en';
    const prompt = fields.prompt?.[0];
    const sessionId = fields.sessionId?.[0];
    const index = fields.index?.[0];

    const t0 = Date.now();
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    console.log('[transcribe] recv', {
      requestId,
      sessionId,
      index,
      size: file.size,
      mimetype: file.mimetype,
      name: file.originalFilename,
      path: file.filepath,
      language,
    });

    async function transcribe(model) {
      const result = await openai.audio.transcriptions.create({
        file: fs.createReadStream(file.filepath),
        model,
        language,
        prompt,
      });
      return result;
    }

    try {
      const r1 = await transcribe(modelPrimary);
      if (!r1?.text) throw new Error('empty');
      const ms = Date.now() - t0;
      console.log('[transcribe] ok', { requestId, model: modelPrimary, ms, sessionId, index });
      res.json({ model: modelPrimary, text: r1.text, ms, sessionId, index, requestId });
    } catch (e1) {
      const e1msg = e1?.response?.data || e1?.message || String(e1);
      console.warn('[transcribe] primary failed', { requestId, sessionId, index, error: e1msg });
      try {
        const r2 = await transcribe(modelFallback);
        if (!r2?.text) throw new Error('empty');
        const ms = Date.now() - t0;
        console.log('[transcribe] fallback ok', { requestId, model: modelFallback, ms, sessionId, index });
        res.json({ model: modelFallback, text: r2.text, note: 'fallback used', ms, sessionId, index, requestId });
      } catch (e2) {
        const e2msg = e2?.response?.data || e2?.message || String(e2);
        console.error('[transcribe] failed', { requestId, sessionId, index, error: e2msg });
        res.status(500).json({ error: 'transcription failed', message: e2msg, requestId });
      }
    } finally {
      try { fs.unlinkSync(file.filepath); } catch (cleanupError) {
        console.error(`[transcribe] Failed to delete temp file ${file.filepath}:`, cleanupError);
      }
    }
  } catch (err) {
    console.error('[transcribe] Formidable parse error:', err);
    res.status(500).json({ error: 'Failed to parse form data', message: err.message });
  }
};