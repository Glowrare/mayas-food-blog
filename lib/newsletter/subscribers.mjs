import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openSubscribers(
  path = resolve(
    /* turbopackIgnore: true */ process.env.NEWSLETTER_DB_PATH ||
      'data/newsletter.sqlite',
  ),
) {
  if (path !== ':memory:')
    mkdirSync(dirname(resolve(/* turbopackIgnore: true */ path)), {
      recursive: true,
    });

  const db = new DatabaseSync(path);
  try {
    db.exec(`PRAGMA busy_timeout = 1000;
        CREATE TABLE IF NOT EXISTS subscribers (
        id INTEGER PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL DEFAULT 'subscribed' CHECK(status = 'subscribed'),
        created_at TEXT NOT NULL,
        consented_at TEXT NOT NULL,
        consent_version TEXT NOT NULL
        ) STRICT;`);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

export function insertSubscriber(db, email, now = Date.now()) {
  const timestamp = new Date(now).toISOString();
  const result = db
    .prepare(
      `INSERT INTO subscribers
    (email, created_at, consented_at, consent_version)
    VALUES (?, ?, ?, 'v1') ON CONFLICT(email) DO NOTHING`,
    )
    .run(email, timestamp, timestamp);

  return result.changes === 1;
}
