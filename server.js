
import express from 'express';
import sqlite3 from 'sqlite3';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' })); 

// Logger middleware - بهبود یافته برای عیب‌یابی
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url} - ${res.statusCode} (${duration}ms)`);
    });
    next();
});

const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) console.error('Error connecting to database:', err.message);
    else console.log('Connected to SQLite database.');
});

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS recipients (
        name TEXT PRIMARY KEY,
        addresses TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS parcels (
        id TEXT PRIMARY KEY,
        recipientName TEXT,
        address TEXT,
        trackingNumber TEXT,
        type TEXT,
        sendDate TEXT,
        status TEXT,
        deliveryDate TEXT,
        description TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS users (
        username TEXT PRIMARY KEY,
        password TEXT,
        role TEXT
    )`, () => {
        db.get("SELECT * FROM users WHERE username = 'admin'", (err, row) => {
            if (!row) {
                db.run("INSERT INTO users (username, password, role) VALUES ('admin', 'admin', 'ADMIN')");
                db.run("INSERT INTO users (username, password, role) VALUES ('user', 'user', 'USER')");
            }
        });
    });

    db.run(`CREATE TABLE IF NOT EXISTS parcel_types (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE
    )`, () => {
        db.get("SELECT count(*) as count FROM parcel_types", (err, row) => {
            if (row && row.count === 0) {
                const defaults = ['چک', 'برگشتی', 'چک و برگشتی', 'سایر'];
                defaults.forEach(t => db.run("INSERT INTO parcel_types (name) VALUES (?)", [t]));
            }
        });
    });
});

// Auth API
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.get("SELECT username, role FROM users WHERE username = ? AND password = ?", [username, password], (err, row) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        if (row) {
            console.log(`ورود موفقیت‌آمیز کاربر: ${username}`);
            res.json({ success: true, user: row });
        } else {
            console.warn(`تلاش ناموفق برای ورود: ${username}`);
            res.status(401).json({ success: false, message: 'نام کاربری یا رمز عبور اشتباه است' });
        }
    });
});

// System Reset API
app.post('/api/system/reset', (req, res) => {
    const { username, password } = req.body;
    
    db.get("SELECT * FROM users WHERE username = ? AND password = ? AND role = 'ADMIN'", [username, password], (err, user) => {
        if (err || !user) {
            return res.status(401).json({ success: false, message: 'دسترسی غیرمجاز یا رمز اشتباه است.' });
        }

        db.serialize(() => {
            db.run("BEGIN TRANSACTION");
            db.run("DELETE FROM parcels");
            db.run("DELETE FROM recipients");
            db.run("DELETE FROM sqlite_sequence WHERE name IN ('parcels', 'recipients')");
            db.run("COMMIT", (err) => {
                if (err) return res.status(500).json({ success: false, error: err.message });
                console.log(`[SYSTEM] Database reset by ${username}`);
                res.json({ success: true, message: 'اطلاعات با موفقیت پاکسازی شد.' });
            });
        });
    });
});

// Bulk Import API
app.post('/api/parcels/bulk', (req, res) => {
    const { parcels, recipients } = req.body;
    
    db.serialize(() => {
        db.run("BEGIN TRANSACTION");
        
        const parcelStmt = db.prepare(`INSERT OR REPLACE INTO parcels 
            (id, recipientName, address, trackingNumber, type, sendDate, status, deliveryDate, description) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
            
        parcels.forEach(p => {
            parcelStmt.run([p.id, p.recipientName, p.address, p.trackingNumber, p.type, p.sendDate, p.status, p.deliveryDate, p.description]);
        });
        parcelStmt.finalize();

        recipients.forEach(r => {
            db.run("INSERT OR REPLACE INTO recipients (name, addresses) VALUES (?, ?)", [r.name, JSON.stringify(r.addresses)]);
        });

        db.run("COMMIT", (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, count: parcels.length });
        });
    });
});

app.get('/api/users', (req, res) => {
    db.all("SELECT username, role FROM users", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/users', (req, res) => {
    const { username, password, role } = req.body;
    db.run("INSERT OR REPLACE INTO users (username, password, role) VALUES (?, ?, ?)", [username, password, role], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.delete('/api/users/:username', (req, res) => {
    db.run("DELETE FROM users WHERE username = ?", [req.params.username], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.get('/api/parcel-types', (req, res) => {
    db.all("SELECT * FROM parcel_types", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/parcel-types', (req, res) => {
    const { name } = req.body;
    db.run("INSERT INTO parcel_types (name) VALUES (?)", [name], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, id: this.lastID });
    });
});

app.delete('/api/parcel-types/:id', (req, res) => {
    db.run("DELETE FROM parcel_types WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.get('/api/recipients', (req, res) => {
    db.all("SELECT * FROM recipients", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        const processed = rows.map(r => ({ ...r, addresses: JSON.parse(r.addresses) }));
        res.json(processed);
    });
});

app.post('/api/recipients', (req, res) => {
    const { name, addresses } = req.body;
    db.run("INSERT OR REPLACE INTO recipients (name, addresses) VALUES (?, ?)", [name, JSON.stringify(addresses)], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.delete('/api/recipients/:name', (req, res) => {
    db.run("DELETE FROM recipients WHERE name = ?", [req.params.name], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.get('/api/parcels', (req, res) => {
    db.all("SELECT * FROM parcels ORDER BY sendDate DESC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/parcels', (req, res) => {
    const p = req.body;
    db.run(`INSERT OR REPLACE INTO parcels 
        (id, recipientName, address, trackingNumber, type, sendDate, status, deliveryDate, description) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [p.id, p.recipientName, p.address, p.trackingNumber, p.type, p.sendDate, p.status, p.deliveryDate, p.description],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true });
        }
    );
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Backend API running on port ${PORT}`);
});
