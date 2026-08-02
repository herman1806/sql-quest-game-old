// ============================================================
//  dashboard/dashboard.js — AI-Powered Solo Game
// ============================================================

let currentDifficulty = 'easy';
let currentQuestion   = null;
let score             = 0;
let lives             = 3;
let questionIndex     = 0;
let correctCount      = 0;
let hintUsed          = false;
let gameOverTimeout   = null; // pending auto-transition to the end screen after a fatal wrong answer

// ── Screen helpers ─────────────────────────────────────
function showStartScreen() {
    document.getElementById('startScreen').style.display      = 'block';
    document.getElementById('gameContainer').classList.remove('active');
    document.getElementById('endScreen').style.display        = 'none';
    document.getElementById('completionScreen').style.display = 'none';
}

// ── Difficulty ─────────────────────────────────────────
function changeDifficulty(diff) {
    currentDifficulty = diff;
    document.querySelectorAll('.diff-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.diff === diff));
}

// ── Game Start ─────────────────────────────────────────
async function startGame() {
    resetGameState();

    const label = document.getElementById('activeDifficultyLabel');
    if (label) {
        label.textContent = currentDifficulty.charAt(0).toUpperCase() + currentDifficulty.slice(1);
        label.className   = `difficulty-locked-badge ${currentDifficulty}`;
    }

    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('gameContainer').classList.add('active');
    document.getElementById('endScreen').style.display        = 'none';
    document.getElementById('completionScreen').style.display = 'none';

    await loadQuestion();
}

// Resets score/lives/progress back to a fresh match and repaints the header
// (hearts back to full, score back to 0). Used both when starting a new
// game and whenever the current run ends, one way or another.
function resetGameState() {
    score         = 0;
    lives         = 3;
    questionIndex = 0;
    correctCount  = 0;
    hintUsed      = false;

    updateScoreDisplay();
    updateLivesDisplay();
}

// ── Load Question (AI) ─────────────────────────────────
async function loadQuestion() {
    setQuestionLoading(true);
    hintUsed = false;

    try {
        currentQuestion = await generateQuestionAI(currentDifficulty);
        renderQuestion();
    } catch (err) {
        document.getElementById('questionText').innerHTML =
            `⚠️ Could not load question: ${err.message}<br><br>
             <button class="btn btn-hint" onclick="loadQuestion()">🔄 Retry</button>`;
        document.getElementById('schemaText').textContent = '';
    }

    setQuestionLoading(false);
}

function setQuestionLoading(loading) {
    const submitBtn = document.querySelector('.editor-actions .btn-primary');
    const hintBtn   = document.getElementById('hintBtn');
    if (loading) {
        document.getElementById('questionText').innerHTML =
            '<span class="ai-loading">🤖 Generating question<span class="dot-anim"></span></span>';
        document.getElementById('schemaText').textContent = '';
        document.getElementById('questionNumber').textContent = `Question ${questionIndex + 1}`;
        document.getElementById('sqlEditor').value = '';
        document.getElementById('hintPanel').classList.remove('show');
        if (submitBtn) submitBtn.disabled = true;
        if (hintBtn)   hintBtn.disabled   = true;
    } else {
        if (submitBtn) submitBtn.disabled = false;
        if (hintBtn)   hintBtn.disabled   = false;
    }
}

function renderQuestion() {
    hintUsed = false;
    document.getElementById('questionNumber').textContent = `Question ${questionIndex + 1}`;
    document.getElementById('questionText').textContent   = currentQuestion.question;
    document.getElementById('schemaText').innerHTML       = `<span class="table-name">${currentQuestion.schema}</span>`;
    document.getElementById('pointsValue').textContent    = `+${currentQuestion.points}`;
    document.getElementById('hintPanel').classList.remove('show');
    document.getElementById('hintText').textContent       = '';
    document.getElementById('sqlEditor').value            = '';
}

// ── Answer Submission (AI-checked) ────────────────────
async function submitAnswer() {
    const answer = document.getElementById('sqlEditor').value.trim();
    if (!answer || !currentQuestion) return;

    const submitBtn = document.querySelector('.editor-actions .btn-primary');
    const hintBtn   = document.getElementById('hintBtn');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = '⏳ Checking...'; }
    if (hintBtn)   hintBtn.disabled = true;

    try {
        const result = await checkAnswerAI(currentQuestion.question, currentQuestion.schema, answer);

        if (result.correct) {
            const pts = currentQuestion.points;
            score += pts;
            correctCount++;
            updateScoreDisplay();
            showFeedbackModal(true, pts, false, result.explanation, null);
        } else {
            lives--;
            updateLivesDisplay();
            const gameOver = lives <= 0;
            showFeedbackModal(false, 0, gameOver, result.explanation, result.suggestion);
            if (gameOver) {
                gameOverTimeout = setTimeout(() => {
                    gameOverTimeout = null;
                    closeModal('modalOverlay');
                    showEndScreen();
                }, 2200);
            }
        }
    } catch (err) {
        showFeedbackModal(false, 0, false, `AI check failed: ${err.message}. Try again.`, null);
    } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Submit'; }
        if (hintBtn && lives > 0)   hintBtn.disabled = false;
    }
}

// ── Hint (AI) ──────────────────────────────────────────
async function showHint() {
    if (hintUsed || !currentQuestion) return;
    hintUsed = true;

    const hintBtn = document.getElementById('hintBtn');
    if (hintBtn) { hintBtn.disabled = true; hintBtn.textContent = '⏳'; }

    try {
        const playerSQL = document.getElementById('sqlEditor').value.trim();
        const hint = await generateHintAI(currentQuestion.question, currentQuestion.schema, playerSQL);
        document.getElementById('hintText').textContent = hint;
    } catch {
        document.getElementById('hintText').textContent =
            currentQuestion.hint || 'Think carefully about which SQL clauses this question requires.';
    }

    document.getElementById('hintPanel').classList.add('show');
    if (hintBtn) { hintBtn.textContent = 'Hint'; }

    // Hint costs points immediately, taken straight out of the running score —
    // the question's own reward stays full-price if you go on to answer correctly.
    score = Math.max(0, score - CONFIG.HINT_PENALTY);
    updateScoreDisplay();
}

function clearEditor() {
    document.getElementById('sqlEditor').value = '';
    document.getElementById('sqlEditor').focus();
}

function nextQuestion() {
    closeModal('modalOverlay');

    // If the auto game-over transition is still pending (player clicked
    // "Continue" faster than the 2200ms delay), cancel it so it can't
    // fire again later and re-render the end screen with already-reset
    // (zeroed) stats.
    if (gameOverTimeout) {
        clearTimeout(gameOverTimeout);
        gameOverTimeout = null;
    }

    if (lives <= 0) { showEndScreen(); return; }
    questionIndex++;
    loadQuestion();
}

function restartGame() { startGame(); }

// Leaving mid-match still banks whatever points were earned so far (same
// as a natural game-over), then resets the header back to a clean slate.
function quitToMenu() {
    const inProgress = document.getElementById('gameContainer').classList.contains('active');
    if (inProgress && questionIndex > 0) {
        saveGameSession(score, correctCount, questionIndex);
    }
    resetGameState();
    showStartScreen();
}

// ── Modals ─────────────────────────────────────────────
function openModal(id)  { document.getElementById(id)?.classList.add('show'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('show'); }

function showFeedbackModal(isCorrect, points, gameOver, explanation, suggestion) {
    const modal = document.getElementById('feedbackModal');
    modal.className = `modal ${isCorrect ? 'correct' : 'incorrect'}`;

    document.getElementById('modalIcon').textContent  = isCorrect ? '✅' : '❌';
    document.getElementById('modalTitle').textContent = isCorrect ? 'CORRECT!' : 'INCORRECT!';
    document.getElementById('modalMessage').textContent = explanation ||
        (isCorrect ? 'Great job! Keep going!' : gameOver ? 'No lives left. Game over!' : `${lives} ${lives === 1 ? 'life' : 'lives'} remaining.`);
    document.getElementById('modalPoints').innerHTML = isCorrect
        ? `<span class="earned">+${points} pts</span>`
        : `<span class="lost">-1 life</span>`;

    const answerBox = document.getElementById('correctAnswerBox');
    if (!isCorrect && suggestion) {
        answerBox.style.display = 'block';
        document.getElementById('correctQuery').textContent = suggestion;
        answerBox.querySelector('.hint-label').textContent  = '💡 Suggestion:';
    } else {
        answerBox.style.display = 'none';
    }

    openModal('modalOverlay');
}

// ── Save session to backend ────────────────────────────
// Takes the round's final stats explicitly (rather than reading the live
// score/correctCount/questionIndex globals) because resetGameState() runs
// right after this is called and zeroes those globals out before this
// async call actually resolves — reading them later would always save 0.
async function saveGameSession(finalScore, finalCorrectCount, finalTotalQuestions) {
    if (Session.isGuest) return; // guests don't save
    try {
        await GameAPI.submitScore(finalScore, {
            difficulty:     currentDifficulty,
            correctCount:   finalCorrectCount,
            totalQuestions: finalTotalQuestions
        });
        // Refresh high score in header
        updateSessionHighScore(finalScore);
    } catch (err) {
        console.warn('[SaveSession] Failed to save score:', err.message);
    }
}

// ── End Screens ────────────────────────────────────────
function showEndScreen() {
    closeModal('modalOverlay');
    document.getElementById('gameContainer').classList.remove('active');
    const acc = questionIndex > 0 ? Math.round((correctCount / questionIndex) * 100) : 0;
    document.getElementById('finalScore').textContent     = score;
    document.getElementById('totalQuestions').textContent = questionIndex;
    document.getElementById('correctAnswers').textContent = correctCount;
    document.getElementById('accuracy').textContent       = acc + '%';

    // Show new high score badge if applicable
    const hsEl = document.getElementById('newHighScore');
    if (hsEl) hsEl.style.display = (!Session.isGuest && score > Session.highScore) ? 'block' : 'none';

    document.getElementById('endScreen').style.display = 'block';
    saveGameSession(score, correctCount, questionIndex);
    resetGameState();
}

function showCompletionScreen() {
    document.getElementById('gameContainer').classList.remove('active');
    const acc = questionIndex > 0 ? Math.round((correctCount / questionIndex) * 100) : 0;
    document.getElementById('completionDifficulty').textContent = currentDifficulty;
    document.getElementById('completionScore').textContent      = score;
    document.getElementById('completionAccuracy').textContent   = acc + '%';

    // Show new high score badge if applicable
    const hsEl = document.getElementById('newHighScore');
    if (hsEl) hsEl.style.display = (!Session.isGuest && score > Session.highScore) ? 'block' : 'none';

    document.getElementById('completionScreen').style.display = 'block';
    saveGameSession(score, correctCount, questionIndex);
    resetGameState();
}

// ── Leaderboard (real backend) ─────────────────────────
async function showLeaderboard() {
    openModal('leaderboardOverlay');
    const listEl = document.getElementById('leaderboardList');
    listEl.innerHTML = '<p class="leaderboard-empty">⏳ Loading scores…</p>';

    try {
        const data = await LeaderboardAPI.getAll();
        const board = data.leaderboard || [];

        if (board.length === 0) {
            listEl.innerHTML = '<p class="leaderboard-empty">No players yet. Be the first!</p>';
            return;
        }

        const medals = ['🥇', '🥈', '🥉'];
        listEl.innerHTML = board.map((entry, i) => {
            const isMe = !Session.isGuest && entry.username === Session.username;
            return `<div class="leaderboard-entry${isMe ? ' current-user' : ''}">
                <span class="leaderboard-rank">${medals[i] || `#${i + 1}`}</span>
                <span class="leaderboard-username">${entry.username}${isMe ? ' <em>(you)</em>' : ''}</span>
                <span class="leaderboard-score">${entry.totalScore} pts</span>
            </div>`;
        }).join('');
    } catch (err) {
        listEl.innerHTML = `<p class="leaderboard-empty">⚠️ Could not load leaderboard: ${err.message}</p>`;
    }
}

function closeLeaderboard() { closeModal('leaderboardOverlay'); }

// ── Chatbot Side Panel (AI-powered) ───────────────────
let chatbotOpen = false;

function toggleChatbot() { chatbotOpen ? closeChatbot() : openChatbot(); }

function openChatbot() {
    chatbotOpen = true;
    document.getElementById('chatbotPanel').classList.add('open');
    document.getElementById('chatbotFab').classList.add('open');
    document.getElementById('chatbotBadge').classList.remove('show');
    setTimeout(() => document.getElementById('chatbotInput')?.focus(), 350);
}

function closeChatbot() {
    chatbotOpen = false;
    document.getElementById('chatbotPanel').classList.remove('open');
    document.getElementById('chatbotFab').classList.remove('open');
}

function clearChat() {
    if (typeof clearChatHistory === 'function') clearChatHistory();
    document.getElementById('chatbotMessages').innerHTML = `
        <div class="chatbot-message bot">
            <span class="chat-icon">🤖</span>
            <div class="message-content">Chat cleared! Ask me anything about SQL.</div>
        </div>`;
    const s = document.getElementById('chatbotSuggestions');
    if (s) s.style.display = 'flex';
}

async function sendChatbotMessage() {
    const input   = document.getElementById('chatbotInput');
    const message = input.value.trim();
    if (!message) return;

    const s = document.getElementById('chatbotSuggestions');
    if (s) s.style.display = 'none';

    appendChatMessage('user', message);
    input.value = '';
    setInputLocked(true);

    const typingId = showTypingIndicator();
    try {
        const response = await askChatbotAI(message);
        removeTypingIndicator(typingId);
        appendChatMessage('bot', response);
        if (!chatbotOpen) document.getElementById('chatbotBadge').classList.add('show');
    } catch (err) {
        removeTypingIndicator(typingId);
        appendChatMessage('bot error', `⚠️ AI error: ${err.message}. Check your connection.`);
    } finally {
        setInputLocked(false);
        input.focus();
    }
}

function askQuickQuestion(q) {
    const s = document.getElementById('chatbotSuggestions');
    if (s) s.style.display = 'none';
    document.getElementById('chatbotInput').value = q;
    sendChatbotMessage();
}

function handleChatbotKeyPress(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChatbotMessage(); }
}

function setInputLocked(locked) {
    const input   = document.getElementById('chatbotInput');
    const sendBtn = document.querySelector('#chatbotPanel .btn-send');
    if (input)   input.disabled   = locked;
    if (sendBtn) sendBtn.disabled = locked;
}

function showTypingIndicator() {
    const msgs = document.getElementById('chatbotMessages');
    const id = 'typing-' + Date.now();
    const div = document.createElement('div');
    div.className = 'chatbot-message bot typing-indicator';
    div.id = id;
    div.innerHTML = `<span class="chat-icon">🤖</span><div class="message-content"><div class="typing-dots"><span></span><span></span><span></span></div></div>`;
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
    return id;
}

function removeTypingIndicator(id) {
    document.getElementById(id)?.remove();
}

function appendChatMessage(role, text) {
    const msgs = document.getElementById('chatbotMessages');
    const div  = document.createElement('div');
    div.className = `chatbot-message ${role}`;
    const icon = role.startsWith('bot') ? '🤖' : '👤';
    const formatted = text
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/```[\w]*\n?([\s\S]*?)```/g, (_, c) => `<pre class="chat-code-block"><code>${c.trim()}</code></pre>`)
        .replace(/`([^`]+)`/g, '<code class="chat-inline-code">$1</code>')
        .replace(/\n/g, '<br>');
    div.innerHTML = `<span class="chat-icon">${icon}</span><div class="message-content">${formatted}</div>`;
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
}

// ── Display helpers ────────────────────────────────────
function updateScoreDisplay() {
    const el = document.getElementById('score');
    if (el) el.textContent = score;
}

function updateLivesDisplay() {
    document.querySelectorAll('#livesDisplay .heart').forEach((h, i) =>
        h.classList.toggle('lost', i >= lives));
}

// ── Keyboard shortcut ──────────────────────────────────
document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.key === 'Enter') submitAnswer();
});

// ── Boot ───────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    changeDifficulty('easy');
});
