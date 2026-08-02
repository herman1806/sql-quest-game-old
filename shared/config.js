// ==================== GAME CONFIGURATION ====================
// Central config file — change values here to tune the game.

const CONFIG = {
    // Solo game settings
    GAME_LIVES: 3,
    HINT_PENALTY: 50,

    // Auth settings
    MIN_PASSWORD_LENGTH: 4,
    MAX_USERNAME_LENGTH: 20,
    MIN_USERNAME_LENGTH: 3,
    // Alphanumeric + underscores only
    USERNAME_PATTERN: /^[a-zA-Z0-9_]+$/,

    // localStorage keys
    STORAGE_KEYS: {
        USERS: 'sqlGameUsers',
        CURRENT_USER: 'sqlGameCurrentUser'
    }
};
