// ==================== GROQ AI ENGINE ====================
// Model: llama-3.3-70b-versatile
// Handles: Chatbot (with history), Question Generation, Answer Checking, Hints

// ==================== AI ENGINE (via backend proxy) ====================
// Model: llama-3.3-70b-versatile (chosen server-side)
// Handles: Chatbot (with history), Question Generation, Answer Checking, Hints
//
// The Groq API key lives only on the server now (backend/controllers/aiController.js,
// reading process.env.GROQ_API_KEY). This file never sees or sends the key —
// it just calls our own /api/ai/* endpoints.

const AI_API_BASE = '/api/ai';

// Kept as no-op stubs so any old code referencing these doesn't break.
function getApiKey()      { return null; }
function saveApiKey(_k)   { /* no-op: key is server-side only */ }
function clearApiKey()    { /* no-op: key is server-side only */ }

async function aiRequest(path, body) {
    const res = await fetch(AI_API_BASE + path, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body)
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (res.status === 503) throw new Error('INVALID_KEY'); // server has no key configured
        throw new Error(err?.message || `HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.text;
}

// ── Core AI call (supports full messages array) ────────
async function groqCall(systemPrompt, userMessage, maxTokens = 512) {
    return await aiRequest('/complete', { system: systemPrompt, prompt: userMessage, maxTokens });
}

async function groqCallMessages(messages, maxTokens = 512) {
    return await aiRequest('/chat', { messages, maxTokens });
}

// ══════════════════════════════════════════════════════
// 1. AI CHATBOT  — full conversation history
// ══════════════════════════════════════════════════════
const CHATBOT_SYSTEM_MSG = {
    role: 'system',
    content: `You are SQLBot, an expert SQL and coding tutor inside SQL Quest, an educational SQL game.

You help students with:
- SQL queries (SELECT, JOIN, GROUP BY, subqueries, window functions, CTEs, etc.)
- Database concepts (normalization, indexes , keys, transactions, etc.)
- General coding questions related to databases and backend development
- Debugging SQL errors and explaining why a query is wrong

Rules:
- Be concise but thorough. Aim for under 200 words unless complexity demands more.
- Always show code examples using backtick blocks when relevant.
- Be encouraging — students may be beginners.
- If the user shares a broken query, diagnose it and show the fixed version.
- You may answer general programming questions (Python, JS, etc.) if they relate to databases.
- Politely decline truly off-topic questions (games, politics, etc.).
- Do NOT use markdown headers (##). Use plain text + code blocks only.`
};

// Conversation history — grows as the user chats
const chatConversation = [CHATBOT_SYSTEM_MSG];

async function askChatbotAI(userMessage) {
    // Add user message to history
    chatConversation.push({ role: 'user', content: userMessage });

    // Keep history trimmed: system + last 20 messages max (to stay under token limit)
    const trimmed = [CHATBOT_SYSTEM_MSG, ...chatConversation.slice(1).slice(-20)];

    const reply = await groqCallMessages(trimmed, 600);

    // Add assistant reply to history
    chatConversation.push({ role: 'assistant', content: reply });

    return reply;
}

function clearChatHistory() {
    chatConversation.splice(1); // keep system message, remove rest
}

// ══════════════════════════════════════════════════════
// 2. AI QUESTION GENERATOR
// ══════════════════════════════════════════════════════
const QUESTION_SYSTEM = `You are a SQL question generator for an educational game called SQL Quest.
Generate ONE unique, well-formed SQL question at the requested difficulty.

You MUST respond with ONLY a raw JSON object — no markdown, no backticks, no explanation.

Required JSON structure:
{
"question": "Clear task description telling the student exactly what to retrieve",
"schema": "Full schema: table1(col1 TYPE, col2 TYPE, ...), table2(col1 TYPE, ...) — include ALL tables needed",
"hint": "A guiding hint that nudges without revealing the answer",
"points": <integer>
}

Difficulty rules:
- easy   → 100 pts  | Single table only | SELECT, WHERE, ORDER BY, LIMIT, LIKE, BETWEEN, IS NULL
- normal → 200 pts  | 1-2 tables | GROUP BY, HAVING, COUNT/SUM/AVG/MIN/MAX, INNER JOIN, simple subquery
- hard   → 300 pts  | Multiple tables | Window functions (ROW_NUMBER, RANK, LEAD, LAG), CTEs, self-join, CASE, correlated subqueries

Quality rules:
- Use realistic domains: employees, orders, products, customers, students, courses, inventory, sales
- Make the schema exactly match what the question needs — no extra unused tables
- Questions must be unambiguous — only ONE logical correct approach
- Vary tables and concepts across questions — do not repeat the same table/concept
- Columns must have realistic data types (INT, VARCHAR, DECIMAL, DATE, BOOLEAN)
- Hard questions must genuinely require advanced SQL — not just a hard WHERE clause`;

const _sessionQuestions = []; // track this session to prevent repeats

async function generateQuestionAI(difficulty) {
    const avoidStr = _sessionQuestions.length
        ? `\n\nIMPORTANT: Do NOT repeat these already-used topics this session: ${_sessionQuestions.slice(-8).join('; ')}`
        : '';

    let raw = await groqCall(
        QUESTION_SYSTEM,
        `Generate a ${difficulty.toUpperCase()} difficulty SQL question.${avoidStr}`,
        400
    );

    // Strip any accidental markdown fences
    raw = raw.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();

    // Find JSON object in response even if there's stray text
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('AI returned non-JSON response');

    const q = JSON.parse(jsonMatch[0]);

    if (!q.question || !q.schema || !q.hint || !q.points) {
        throw new Error('AI question missing required fields');
    }

    // Enforce correct points for difficulty
    const pointsMap = { easy: 100, normal: 200, hard: 300 };
    q.points = pointsMap[difficulty] || q.points;

    // Track to avoid repeats
    _sessionQuestions.push(`${q.schema.split('(')[0].trim()} — ${q.question.substring(0, 50)}`);
    if (_sessionQuestions.length > 30) _sessionQuestions.shift();

    return q;
}

// ══════════════════════════════════════════════════════
// 3. AI ANSWER CHECKER
// ══════════════════════════════════════════════════════
const CHECKER_SYSTEM = `You are a precise SQL answer evaluator for an educational game.
A student wrote a SQL query in response to a question. Determine if it is logically correct.

Respond with ONLY a raw JSON object — no markdown, no backticks, no explanation outside the JSON.

Required JSON structure:
{
"correct": true | false,
"explanation": "One sentence: why it is correct, or what is specifically wrong (max 40 words)",
"suggestion": "If wrong: a concise actionable hint toward the fix (max 25 words). If correct: null"
}

Evaluation rules:
- ACCEPT all logically equivalent SQL regardless of: keyword case, whitespace, column order in SELECT, use of aliases, SELECT * vs named columns (unless the question specifically asks for particular columns)
- ACCEPT COUNT(*) and COUNT(col) as equivalent unless nulls are specifically relevant
- ACCEPT equivalent JOIN styles (INNER JOIN vs JOIN)
- REJECT wrong table/column names, wrong conditions, missing required clauses, wrong aggregations
- REJECT queries that are syntactically valid but produce wrong results for the question
- Be strict: missing a WHERE, GROUP BY, HAVING, or ORDER BY that the question clearly requires = WRONG
- A partially correct query (gets some data but not exactly what was asked) = WRONG`;

async function checkAnswerAI(question, schema, playerSQL) {
    const prompt =
`Question: ${question}
Schema: ${schema}
Student query: ${playerSQL}

Evaluate this answer.`;

    let raw = await groqCall(CHECKER_SYSTEM, prompt, 250);
    raw = raw.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Checker returned invalid response');

    const result = JSON.parse(jsonMatch[0]);
    if (typeof result.correct !== 'boolean') throw new Error('Invalid checker response');

    return result;
}

// ══════════════════════════════════════════════════════
// 4. AI HINT GENERATOR
// ══════════════════════════════════════════════════════
async function generateHintAI(question, schema, playerSQL) {
    const hasAttempt = playerSQL && playerSQL.trim().length > 3;

    const system = `You are a patient SQL tutor. Give a helpful hint without revealing the full answer. Plain text only, max 35 words.`;

    const prompt = hasAttempt
        ? `Question: "${question}"\nSchema: ${schema}\nStudent has written: "${playerSQL}"\nGive a specific hint to help them improve their query.`
        : `Question: "${question}"\nSchema: ${schema}\nGive a starting hint to guide the student — do not give the answer.`;

    return await groqCall(system, prompt, 120);
}