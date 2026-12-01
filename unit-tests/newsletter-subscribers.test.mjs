import test from 'node:test';
import { createTempDirectory } from './helpers/temp-directory.mjs';
import {
  insertSubscriber,
  openSubscribers,
} from '../lib/newsletter/subscribers.mjs';
import assert from 'node:assert/strict';
import { join } from 'node:path';

test('persistent unique signup preserves consent', async (t) => {
  const { directory } = await createTempDirectory(t);
  const databasePath = join(directory, 'missing', 'nested', 'test.sqlite');
  let db = openSubscribers(databasePath);

  try {
    assert.equal(insertSubscriber(db, 'reader@example.com', 0), true);
    assert.equal(insertSubscriber(db, 'reader@example.com', 1000), false);
  } finally {
    db.close();
  }

  db = openSubscribers(databasePath);
  try {
    const rows = db.prepare('SELECT * FROM subscribers').all();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].consented_at, new Date(0).toISOString());
    assert.equal(rows[0].created_at, new Date(0).toISOString());
    assert.deepEqual({ ...rows[0] }, {
      id: 1, email: 'reader@example.com', status: 'subscribed',
      created_at: new Date(0).toISOString(), consented_at: new Date(0).toISOString(), consent_version: 'v1',
    });
    assert.equal(rows[0].status, 'subscribed');
    assert.equal(rows[0].consent_version, 'v1');
    assert.throws(
      () =>
        db
          .prepare(
            `INSERT INTO subscribers
      (email, created_at, consented_at, consent_version)
      VALUES (?, 'x', 'x', 'v1')`,
          )
          .run('reader@example.com'),
      /UNIQUE/,
    );
  } finally {
    db.close();
  }

  const memory = openSubscribers(':memory:');
  try {
    assert.equal(insertSubscriber(memory, 'memory@example.org', 0), true);
    // SQL metacharacters remain bound data rather than executable SQL.
    assert.equal(insertSubscriber(memory, "reader'); DROP TABLE subscribers;--@example.com", 0), true);
    assert.equal(memory.prepare('SELECT count(*) AS count FROM subscribers').get().count, 2);
  } finally { memory.close(); }
});
