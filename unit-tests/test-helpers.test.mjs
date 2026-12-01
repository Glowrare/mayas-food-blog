import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdir, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createTempDirectory } from './helpers/temp-directory.mjs';
import { createTestClock } from './helpers/clock.mjs';

test('temporary directory cleanup is scoped and runs after a test', async t => {
  const other = await createTempDirectory(t);
  let removedDirectory;

  await t.test('individual test workspace', async t => {
    const workspace = await createTempDirectory(t);
    removedDirectory = workspace.directory;
    assert.notEqual(workspace.directory, other.directory);
    assert.equal(workspace.databasePath, join(workspace.directory, 'test.sqlite'));
    assert.deepEqual(await readdir(workspace.directory), []);
    await mkdir(join(workspace.directory, 'nested'));
    await writeFile(join(workspace.directory, 'nested', 'artifact.txt'), 'synthetic');
  });

  await assert.rejects(access(removedDirectory), { code: 'ENOENT' });
  await access(other.directory);
  await other.cleanup();
  await other.cleanup();
});

test('test clocks advance independently without replacing the system clock', () => {
  const systemNow = Date.now;
  const first = createTestClock(1_000);
  const second = createTestClock();
  assert.equal(first.advance(250), 1_250);
  assert.equal(first.now(), 1_250);
  assert.equal(first.now(), 1_250);
  assert.equal(second.now(), 0);
  assert.equal(second.advance(100), 100);
  assert.equal(first.now(), 1_250);
  assert.equal(Date.now, systemNow);
});
