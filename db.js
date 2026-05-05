// Uses Node.js built-in sqlite module (available in newer Node versions).
// If this throws on startup, upgrade Node and re-run.
let DatabaseSync;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch (e) {
  const msg =
    "This app requires a Node version that supports the built-in 'node:sqlite' module.\n" +
    `Current Node: ${process.version}\n` +
    "Fix: install/activate a newer Node (then re-run `npm run seed` and `npm start`).";
  const err = new Error(msg);
  err.cause = e;
  throw err;
}
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'data', 'portal.db');

// Ensure data dir exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(DB_PATH);

module.exports = db;
