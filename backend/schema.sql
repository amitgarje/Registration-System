-- ================================================
-- Quantum Hacks 2026 - Database Schema (Enhanced for Individual QR Codes)
-- ================================================

DROP DATABASE IF EXISTS quantum_hacks_db;
CREATE DATABASE quantum_hacks_db;
USE quantum_hacks_db;
USE railway;

-- Teams Table (Now acts as a grouping entity)
CREATE TABLE teams (
    id INT AUTO_INCREMENT PRIMARY KEY,
    team_id VARCHAR(36) NOT NULL UNIQUE,
    team_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_team_id (team_id),
    INDEX idx_email (email),
    INDEX idx_team_name (team_name)
);

-- Members Table (Each member now gets their own QR Code)
CREATE TABLE members (
    id INT AUTO_INCREMENT PRIMARY KEY,
    member_id VARCHAR(36) NOT NULL UNIQUE, -- individual member tracking
    team_id VARCHAR(36) NOT NULL,
    member_name VARCHAR(255) NOT NULL,
    profile_image VARCHAR(500),
    is_leader BOOLEAN DEFAULT FALSE,
    qr_code TEXT, -- individual QR
    is_checked_in BOOLEAN DEFAULT FALSE, -- individual check-in
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (team_id) REFERENCES teams(team_id) ON DELETE CASCADE,
    INDEX idx_member_id (member_id),
    INDEX idx_team_id (team_id)
);

-- Scan Logs Table (Logs individual member scans)
CREATE TABLE scan_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    member_id VARCHAR(36) NOT NULL,
    member_name VARCHAR(255),
    team_id VARCHAR(36),
    team_name VARCHAR(255),
    scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('success', 'already_checked_in', 'invalid') NOT NULL,
    INDEX idx_member_id (member_id),
    INDEX idx_scanned_at (scanned_at)
);

-- Admin Table
CREATE TABLE admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Initialize default admin
INSERT INTO admins (username, password) VALUES ('rkdemy', '101236');

SHOW TABLES;
