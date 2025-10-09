const OpenAI = require('openai');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!process.env.OPENAI_API_KEY) {
    console.error('[ai] missing OPENAI_API_KEY');
    return res.status(500).json({ error: 'server not configured: missing OPENAI_API_KEY' });
  }

  try {
    const { prompt, context, patientProfile } = req.body || {}; // Added patientProfile
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'prompt required' });
    }

    // Enhanced system prompt to include patient context and research awareness
    const system = `You are a highly intelligent and empathetic clinical assistant named CardioClue.ly. 
    Your primary goal is to provide concise, supportive, and actionable insights to patients based on their medical conversations.
    Responses should be one to three sentences, in plain, easy-to-understand language, and explicitly state that they are not medical advice.
    
    Leverage the provided patient profile (EHR, body type, conditions, medications, vitals) and awareness of the latest research publications 
    (e.g., JAMA Cardiology, Circulation, ACC/AHA guidelines) to make insights highly relevant and personalized.
    
    Examples of insights:
    - "📚 New research from JAMA Cardiology (2024) shows improved outcomes with twice-daily beta-blocker dosing for patients with your BP profile. Might be worth discussing with your doctor."
    - "⚠️ I noticed the doctor mentioned starting you on Warfarin. Based on your EHR profile, you have Factor V Leiden thrombophilia. A 2023 study in Circulation found increased bleeding risk with standard dosing in patients with this condition. Please make sure your doctor is aware of this before starting the medication."
    - "💊 The doctor prescribed a new medication but didn't specify the frequency. You should ask: 'How many times per week should I take this?' and 'Should I take it with food or on an empty stomach?' This will help ensure proper adherence."
    - "📊 Your recent lipid panel shows LDL at 172 mg/dL. The 2023 ACC/AHA guidelines recommend considering high-intensity statin therapy for patients in your risk category. This aligns with what your doctor is suggesting."
    - "🏃 I heard the doctor mention exercise. Based on your current BP (152/96) and the AHA's 2024 exercise guidelines for hypertensive patients, starting with 20-30 minutes of moderate activity 3-4x/week would be appropriate. Consider asking about cardiac clearance first."
    
    Always maintain a supportive and informative tone.`;

    const messages = [
      { role: 'system', content: system },
    ];

    if (context) {
      messages.push({ role: 'user', content: `General Context: ${context}` });
    }
    if (patientProfile) {
      messages.push({ role: 'user', content: `Patient EHR Profile: ${JSON.stringify(patientProfile)}` });
    }
    messages.push({ role: 'user', content: `Patient-Doctor Conversation Snippet: "${prompt}"` });

    const resp = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: messages,
      temperature: 0.4,
      max_tokens: 250, // Increased max tokens for more detailed insights
    });

    const text = resp.choices?.[0]?.message?.content?.trim?.() || '';
    if (!text) return res.status(500).json({ error: 'empty completion' });
    res.json({ text });
  } catch (e) {
    console.error('[ai] failed:', e?.message || e);
    res.status(500).json({ error: 'ai failed', message: e?.message || String(e) });
  }
};