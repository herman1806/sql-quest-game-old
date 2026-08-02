// ============================================================
//  backend/controllers/aiController.js
//  Server-side proxy for Groq. The API key lives only here,
//  in process.env.GROQ_API_KEY — it is never sent to the browser.
// ============================================================

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL   = 'llama-3.3-70b-versatile';

async function callGroq(messages, maxTokens = 512) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    const err = new Error('AI service is not configured on the server.');
    err.status = 503;
    throw err;
  }

  const res = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type':  'application/json'
    },
    body: JSON.stringify({
      model:       GROQ_MODEL,
      max_tokens:  maxTokens,
      temperature: 0.7,
      messages
    })
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const err = new Error(errBody?.error?.message || `AI provider error (HTTP ${res.status})`);
    err.status = 502;
    throw err;
  }

  const data = await res.json();
  return data.choices[0].message.content.trim();
}

/* POST /api/ai/chat  body: { messages: [{role, content}, ...] } */
exports.chat = async (req, res, next) => {
  try {
    const { messages } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ message: 'messages array is required.' });
    }
    if (messages.length > 25) {
      return res.status(400).json({ message: 'Too many messages in one request.' });
    }

    const text = await callGroq(messages, 600);
    res.json({ text });
  } catch (err) {
    next(err);
  }
};

/* POST /api/ai/complete  body: { system, prompt, maxTokens } */
exports.complete = async (req, res, next) => {
  try {
    const { system, prompt, maxTokens } = req.body;
    if (!system || !prompt) {
      return res.status(400).json({ message: 'system and prompt are required.' });
    }

    const cappedTokens = Math.min(Number(maxTokens) || 512, 800);
    const text = await callGroq(
      [{ role: 'system', content: system }, { role: 'user', content: prompt }],
      cappedTokens
    );
    res.json({ text });
  } catch (err) {
    next(err);
  }
};
