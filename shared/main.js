// ==================== GLOBAL GAME STATE ====================

let gameState = {
    score: 0,
    lives: CONFIG.GAME_LIVES,
    currentDifficulty: 'easy',
    currentQuestionIndex: 0,
    questionsAnswered: 0,
    correctAnswers: 0,
    hintUsed: false,
    highScore: 0,
    gamesPlayed: 0,
    gameOver: false
};

// Current logged-in user (null = guest)
let currentUser = null;

// ==================== APP INITIALIZATION ====================

function init() {
    currentUser = getCurrentUser(); // from shared/auth.js (JWT-based)
    updateAuthUI();

    const startScreen = document.getElementById('startScreen');
    if (startScreen) startScreen.style.display = 'block';

    if (currentUser) {
        gameState.highScore = currentUser.highScore || 0;
    }

    // Difficulty selector on start screen
    document.querySelectorAll('.start-difficulty .diff-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            document.querySelectorAll('.start-difficulty .diff-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            gameState.currentDifficulty = this.dataset.diff;
        });
    });

    // Ctrl+Enter shortcut in solo editor
    document.getElementById('sqlEditor')?.addEventListener('keydown', function (e) {
        if (e.ctrlKey && e.key === 'Enter') {
            e.preventDefault();
            submitAnswer();
        }
    });
}

document.addEventListener('DOMContentLoaded', init);

// ==================== FEATURE INFO MODAL ====================

const FEATURE_INFO = [
    {
        icon: '🎯',
        title: '3 Difficulty Levels',
        description: 'Choose your challenge based on your current SQL knowledge. Each level tests different skills — from simple lookups to complex multi-table queries.',
        highlights: [
            'Easy — Basic SELECT, WHERE, and ORDER BY queries',
            'Normal — JOINs, GROUP BY, and aggregate functions',
            'Hard — Subqueries, CTEs, and advanced optimizations'
        ]
    },
    {
        icon: '💡',
        title: 'Hint System',
        description: 'Stuck on a query? Use hints to get nudged in the right direction without giving away the full answer. Smart hints help you learn as you play!',
        highlights: [
            'Up to 3 hints available per question',
            'Using a hint costs you bonus points — use wisely!',
            'Hints go from vague clues to specific guidance'
        ]
    },
    {
        icon: '❤️',
        title: '3 Lives System',
        description: 'You start each game with 3 lives. Every wrong answer costs you one heart — lose them all and the game ends. Think carefully before submitting!',
        highlights: [
            'Start every session with 3 hearts',
            'One wrong answer = one life lost',
            'Game over when all 3 lives are gone'
        ]
    },
    {
        icon: '🏆',
        title: 'Leaderboard',
        description: 'Compete with other SQL players and see who has earned the highest scores! Register an account to save your progress and climb the rankings.',
        highlights: [
            'View top scores from all registered players',
            'Your personal best is highlighted',
            'Available to guests too — no login required to view'
        ]
    },
    {
        icon: '💬',
        title: 'SQL Chatbot',
        description: 'Need help understanding a SQL concept? Our built-in SQL Chatbot can explain queries, clarify syntax, and guide you through tricky database topics.',
        highlights: [
            'Ask any SQL question at any time',
            'Get explanations for SELECT, JOIN, GROUP BY, and more',
            'Use quick-question buttons for instant answers'
        ]
    }
];

function showFeatureInfo(index) {
    const f = FEATURE_INFO[index];
    document.getElementById('featureInfoIcon').textContent = f.icon;
    document.getElementById('featureInfoTitle').textContent = f.title;
    document.getElementById('featureInfoDesc').textContent = f.description;
    const hl = document.getElementById('featureInfoHighlights');
    hl.innerHTML = f.highlights.map(h => `
        <div class="feature-highlight-item">
            <div class="feature-highlight-dot"></div>
            <span>${h}</span>
        </div>
    `).join('');
    document.getElementById('featureInfoOverlay').classList.add('show');
}

function closeFeatureInfo(e) {
    if (!e || e.target === document.getElementById('featureInfoOverlay')) {
        document.getElementById('featureInfoOverlay').classList.remove('show');
    }
}
