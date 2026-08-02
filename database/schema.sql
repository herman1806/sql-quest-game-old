-- ============================================================
--  database/schema.sql — SQL Quest database schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS sqlquest;
USE sqlquest;

-- Users / Players
CREATE TABLE IF NOT EXISTS users (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(20) UNIQUE NOT NULL,
    password    VARCHAR(255) NOT NULL,
    high_score  INT DEFAULT 0,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- SQL Questions pool
CREATE TABLE IF NOT EXISTS questions (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    difficulty  ENUM('easy', 'normal', 'hard') NOT NULL,
    question    TEXT NOT NULL,
    answer      TEXT NOT NULL,
    hint        TEXT,
    schema_html TEXT,
    points      INT DEFAULT 100,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Game sessions / score history
CREATE TABLE IF NOT EXISTS game_sessions (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    user_id       INT,
    score         INT NOT NULL,
    difficulty    ENUM('easy', 'normal', 'hard') NOT NULL,
    correct_count INT DEFAULT 0,
    total_questions INT DEFAULT 0,
    played_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Battle results
CREATE TABLE IF NOT EXISTS battle_results (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    player1_name    VARCHAR(50),
    player2_name    VARCHAR(50),
    player1_score   INT DEFAULT 0,
    player2_score   INT DEFAULT 0,
    player1_wins    INT DEFAULT 0,
    player2_wins    INT DEFAULT 0,
    difficulty      ENUM('easy', 'normal', 'hard') NOT NULL,
    played_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
