#!/usr/bin/env node
/**
 * Apply SQL migrations to local SQLite or remote Cloudflare D1.
 * Usage: node scripts/db-migrate.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const MIGRATIONS = path.join(ROOT, 'migrations');

function loadEnvFiles() {
  for (const name of ['.env.local', '.env']) {
    const p = path.join(ROOT, name);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const i = t.indexOf('=');
      if (i < 0) continue;
      const k = t.slice(0, i).trim();
      let v = t.slice(i + 1).trim();
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      ) {
        v = v.slice(1, -1);
      }
      if (!(k in process.env)) process.env[k] = v;
    }
  }
}

loadEnvFiles();

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
const databaseId = process.env.CLOUDFLARE_D1_DATABASE_ID?.trim();
const remote = Boolean(accountId && token && databaseId);
const localPath =
  process.env.D1_LOCAL_PATH?.trim() || path.join(ROOT, '.data', 'webui.sqlite');

function migrationFiles() {
  return fs
    .readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => ({ name: f, sql: fs.readFileSync(path.join(MIGRATIONS, f), 'utf8') }));
}

async function migrateRemote() {
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`;
  console.log(`Migrating remote D1 ${databaseId}…`);

  for (const file of migrationFiles()) {
    // Split on statement boundaries; D1 HTTP accepts one statement per call safely
    const statements = file.sql
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('--'));

    for (const sql of statements) {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sql })
      });
      const json = await res.json();
      if (!json.success) {
        console.error(`Failed on ${file.name}:`, json.errors);
        process.exit(1);
      }
    }
    console.log(`  ✓ ${file.name}`);
  }
}

function migrateLocal() {
  const require = createRequire(import.meta.url);
  const Database = require('better-sqlite3');
  fs.mkdirSync(path.dirname(localPath), { recursive: true });
  const db = new Database(localPath);
  console.log(`Migrating local SQLite → ${localPath}`);

  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);

  const applied = new Set(
    db.prepare('SELECT id FROM _migrations').all().map((r) => r.id)
  );

  for (const file of migrationFiles()) {
    if (applied.has(file.name)) {
      console.log(`  · ${file.name} (already applied)`);
      continue;
    }
    db.exec(file.sql);
    db.prepare('INSERT INTO _migrations (id) VALUES (?)').run(file.name);
    console.log(`  ✓ ${file.name}`);
  }
  db.close();
}

if (remote) {
  await migrateRemote();
} else {
  migrateLocal();
}

console.log('Done.');
