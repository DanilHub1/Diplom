require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

const SECRET = process.env.JWT_SECRET || 'secret_key';

const protect = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).send();
    try {
        req.user = jwt.verify(token, SECRET);
        next();
    } catch {
        res.status(401).send();
    }
};

app.post('/api/auth/register', async (req, res) => {
    const { email, password, agreedToTerms } = req.body;
    if (!agreedToTerms) return res.status(400).json({ error: 'Не принято согласие' });

    const hash = await bcrypt.hash(password, 10);
    const id = crypto.randomUUID();

    db.run(
        'INSERT INTO users (id, email, password, agreed_to_terms) VALUES (?, ?, ?, ?)',
        [id, email, hash, true],
        (err) => {
            if (err) return res.status(400).json({ error: 'Email уже занят' });
            res.json({ token: jwt.sign({ id }, SECRET) });
        }
    );
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }
        res.json({ token: jwt.sign({ id: user.id }, SECRET) });
    });
});

app.get('/api/me', protect, (req, res) => {
    db.get(
        'SELECT id, email, garden_name, theme FROM users WHERE id = ?',
        [req.user.id],
        (err, user) => {
            if (err || !user) return res.status(404).json({ error: 'Не найден' });
            res.json(user);
        }
    );
});

app.put('/api/me', protect, (req, res) => {
    const { garden_name, theme } = req.body;
    db.run(
        'UPDATE users SET garden_name = COALESCE(?, garden_name), theme = COALESCE(?, theme) WHERE id = ?',
        [garden_name ?? null, theme ?? null, req.user.id],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true });
        }
    );
});

app.get('/api/plants', protect, (req, res) => {
    db.all(
        'SELECT * FROM plants WHERE user_id = ? ORDER BY name',
        [req.user.id],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows ?? []);
        }
    );
});

app.get('/api/plants/:id', protect, (req, res) => {
    db.get(
        'SELECT * FROM plants WHERE id = ? AND user_id = ?',
        [req.params.id, req.user.id],
        (err, plant) => {
            if (err || !plant) return res.status(404).json({ error: 'Не найдено' });
            res.json(plant);
        }
    );
});

app.post('/api/plants', protect, (req, res) => {
    const { name, icon, watering_interval } = req.body;
    if (!name) return res.status(400).json({ error: 'Название обязательно' });

    const id = crypto.randomUUID();
    db.run(
        'INSERT INTO plants (id, user_id, name, icon, watering_interval) VALUES (?, ?, ?, ?, ?)',
        [id, req.user.id, name, icon ?? '🌿', watering_interval ?? 3],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            db.get('SELECT * FROM plants WHERE id = ?', [id], (err, plant) => {
                res.status(201).json(plant);
            });
        }
    );
});

app.put('/api/plants/:id', protect, (req, res) => {
    const { name, icon, watering_interval } = req.body;
    db.run(
        `UPDATE plants 
        SET name = COALESCE(?, name), 
            icon = COALESCE(?, icon), 
            watering_interval = COALESCE(?, watering_interval) 
        WHERE id = ? AND user_id = ?`,
        [name ?? null, icon ?? null, watering_interval ?? null, req.params.id, req.user.id],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            db.get('SELECT * FROM plants WHERE id = ?', [req.params.id], (err, plant) => {
                res.json(plant);
            });
        }
    );
});

app.delete('/api/plants/:id', protect, (req, res) => {

    db.run('DELETE FROM notes WHERE plant_id = ?', [req.params.id], () => {
        db.run(
            'DELETE FROM plants WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id],
            (err) => {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ success: true });
            }
        );
    });
});

app.post('/api/plants/:id/water', protect, (req, res) => {
    db.run(
        'UPDATE plants SET last_watered = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
        [req.params.id, req.user.id],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            db.get('SELECT * FROM plants WHERE id = ?', [req.params.id], (err, plant) => {
                res.json(plant);
            });
        }
    );
});

app.get('/api/notes/:plant_id', protect, (req, res) => {
    db.all(
        'SELECT * FROM notes WHERE plant_id = ? AND user_id = ? ORDER BY created_at DESC',
        [req.params.plant_id, req.user.id],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows ?? []);
        }
    );
});

app.post('/api/notes', protect, (req, res) => {
    const { plant_id, content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Текст обязателен' });

    const id = crypto.randomUUID();
    db.run(
        'INSERT INTO notes (id, plant_id, user_id, content) VALUES (?, ?, ?, ?)',
        [id, plant_id, req.user.id, content.trim()],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            db.get('SELECT * FROM notes WHERE id = ?', [id], (err, note) => {
                res.status(201).json(note);
            });
        }
    );
});

app.delete('/api/notes/:id', protect, (req, res) => {
    db.run(
        'DELETE FROM notes WHERE id = ? AND user_id = ?',
        [req.params.id, req.user.id],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true });
        }
    );
});

app.listen(3000, () => console.log('http://localhost:3000'));