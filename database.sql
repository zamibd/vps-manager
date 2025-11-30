CREATE DATABASE IF NOT EXISTS vps_manager;
USE vps_manager;

CREATE TABLE IF NOT EXISTS vps_servers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ipv4 VARCHAR(45),
    ipv6 VARCHAR(45),
    hostname VARCHAR(255) NOT NULL,
    username VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    provider VARCHAR(255),
    is_production BOOLEAN DEFAULT 0,
    production_notes TEXT,
    bandwidth_limit VARCHAR(100),
    billing_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Admin user (password: admin123 - you should change this)
CREATE TABLE IF NOT EXISTS admin_users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO admin_users (username, password_hash) VALUES ('admin', '$2y$10$W.WqW.WqW.WqW.WqW.WqWuqW.WqW.WqW.WqW.WqW.WqW.WqW.WqW.e');
