const db = require('../database/db');

function getSettings() {
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const settings = {};
    for (const row of rows) settings[row.key] = row.value;
    return settings;
}

function updateSettings(obj) {
    const upsert = db.prepare(`
        INSERT INTO settings (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);
    const tx = db.transaction((entries) => {
        for (const [key, value] of entries) upsert.run(key, value);
    });
    tx(Object.entries(obj));
}

module.exports = { getSettings, updateSettings };
