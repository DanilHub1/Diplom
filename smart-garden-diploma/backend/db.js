const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./garden.sqlite');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE,
        password TEXT,
        garden_name TEXT DEFAULT 'Мой Сад',
        theme TEXT DEFAULT 'light',
        agreed_to_terms BOOLEAN
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS plants (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        name TEXT,
        icon TEXT,
        watering_interval INTEGER,
        last_watered DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY,
        plant_id TEXT,
        user_id TEXT,
        content TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(plant_id) REFERENCES plants(id),
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);
});

module.exports = db;