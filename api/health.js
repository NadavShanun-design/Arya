module.exports = function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  return res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    service: 'CardioClue.ly API',
    endpoints: {
      transcribe: '/api/transcribe',
      ai: '/api/ai',
      health: '/api/health',
    },
    env: {
      OPENAI_API_KEY_PRESENT: !!process.env.OPENAI_API_KEY,
      NODE_ENV: process.env.NODE_ENV || 'development',
    },
  });
}
