import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Pass a Node test context to register cleanup even when the test fails.
export async function createTempDirectory(testContext) {
  const directory = await mkdtemp(join(tmpdir(), 'mayas-test-'));
  const cleanup = () => rm(directory, { recursive: true, force: true });
  testContext.after(cleanup);

  return {
    directory,
    databasePath: join(directory, 'test.sqlite'),
    cleanup,
  };
}
