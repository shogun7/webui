#!/usr/bin/env node
/**
 * Seed default system user + sample products.
 * Default admin: vheragbay@gmail.com / Letmein.26
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { randomBytes, scryptSync } from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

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

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'vheragbay@gmail.com';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Letmein.26';
const ADMIN_FIRST = process.env.SEED_ADMIN_FIRST_NAME || 'Vher';
const ADMIN_LAST = process.env.SEED_ADMIN_LAST_NAME || 'Agbay';

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
const databaseId = process.env.CLOUDFLARE_D1_DATABASE_ID?.trim();
const remote = Boolean(accountId && token && databaseId);
const localPath =
  process.env.D1_LOCAL_PATH?.trim() || path.join(ROOT, '.data', 'webui.sqlite');

const now = new Date().toISOString();
const passwordHash = hashPassword(ADMIN_PASSWORD);

const sampleProducts = [
  ['Soft Silk Soap', 'Gentle cleansing bar with botanical oils.', 12.5, 'Beauty Products'],
  ['Oak Desk Lamp', 'Warm LED desk lamp with adjustable arm.', 48.0, 'Furniture'],
  ['Canvas Tote', 'Everyday cotton tote with reinforced straps.', 19.99, 'Clothing'],
  ['Wireless Mouse', 'Ergonomic 2.4GHz mouse for daily work.', 29.0, 'Electronics'],
  ['Story Time Book', 'Illustrated hardcover for early readers.', 14.25, 'Books']
];

async function remoteRun(sql, params = []) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ sql, params })
  });
  const json = await res.json();
  if (!json.success) {
    throw new Error(JSON.stringify(json.errors));
  }
  return json.result?.[0];
}

async function seedRemote() {
  console.log(`Seeding remote D1 ${databaseId}…`);
  await remoteRun(
    `INSERT INTO users (username, first_name, last_name, email, phone, status, role, password_hash, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'Active', 'superadmin', ?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET
       password_hash = excluded.password_hash,
       username = excluded.username,
       first_name = excluded.first_name,
       last_name = excluded.last_name,
       role = 'superadmin',
       status = 'Active',
       updated_at = excluded.updated_at`,
    [
      ADMIN_EMAIL.split('@')[0].toLowerCase(),
      ADMIN_FIRST,
      ADMIN_LAST,
      ADMIN_EMAIL,
      '',
      passwordHash,
      now,
      now
    ]
  );
  console.log(`  ✓ admin ${ADMIN_EMAIL}`);

  const count = await remoteRun(`SELECT COUNT(*) as n FROM products`);
  const n = count?.results?.[0]?.n ?? 0;
  if (Number(n) === 0) {
    let i = 1;
    for (const [name, description, price, category] of sampleProducts) {
      await remoteRun(
        `INSERT INTO products (name, description, price, category, photo_url, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          name,
          description,
          price,
          category,
          `https://api.slingacademy.com/public/sample-products/${i}.png`,
          now,
          now
        ]
      );
      i += 1;
    }
    console.log(`  ✓ ${sampleProducts.length} sample products`);
  } else {
    console.log(`  · products already present (${n})`);
  }
}

function seedLocal() {
  const require = createRequire(import.meta.url);
  const Database = require('better-sqlite3');
  if (!fs.existsSync(localPath)) {
    console.error(`Missing DB at ${localPath}. Run: bun run db:migrate`);
    process.exit(1);
  }
  const db = new Database(localPath);
  console.log(`Seeding local SQLite → ${localPath}`);

  db.prepare(
    `INSERT INTO users (username, first_name, last_name, email, phone, status, role, password_hash, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'Active', 'superadmin', ?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET
       password_hash = excluded.password_hash,
       username = excluded.username,
       first_name = excluded.first_name,
       last_name = excluded.last_name,
       role = 'superadmin',
       status = 'Active',
       updated_at = excluded.updated_at`
  ).run(
    ADMIN_EMAIL.split('@')[0].toLowerCase(),
    ADMIN_FIRST,
    ADMIN_LAST,
    ADMIN_EMAIL,
    '',
    passwordHash,
    now,
    now
  );
  console.log(`  ✓ admin ${ADMIN_EMAIL}`);

  const n = db.prepare('SELECT COUNT(*) as n FROM products').get().n;
  if (n === 0) {
    const insert = db.prepare(
      `INSERT INTO products (name, description, price, category, photo_url, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    let i = 1;
    for (const [name, description, price, category] of sampleProducts) {
      insert.run(
        name,
        description,
        price,
        category,
        `https://api.slingacademy.com/public/sample-products/${i}.png`,
        now,
        now
      );
      i += 1;
    }
    console.log(`  ✓ ${sampleProducts.length} sample products`);
  } else {
    console.log(`  · products already present (${n})`);
  }
  db.close();
}

if (remote) {
  await seedRemote();
} else {
  seedLocal();
}

console.log('Done.');
console.log(`Login seed → ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
