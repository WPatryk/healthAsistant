/**
 * Atomic file write: content is staged in `<path>.<pid>.tmp` in the same directory and
 * renamed over the target, so a reader or a failure never sees a partial file.
 *
 * Deliberately has no imports from the shared logger, which creates a `logs/` directory.
 */

import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

/** The filesystem operations used, replaceable in tests to inject failures. */
export interface AtomicWriteFs {
  mkdir: typeof mkdir;
  writeFile: typeof writeFile;
  rename: typeof rename;
  rm: typeof rm;
}

const nodeFs: AtomicWriteFs = { mkdir, writeFile, rename, rm };

/**
 * Write `content` to `path`, creating missing parent directories, replacing any existing
 * file only by the final rename. On any failure the temporary file is removed, an existing
 * target is left unchanged and the original error is rethrown.
 */
export async function writeFileAtomic(
  path: string,
  content: string,
  fs: AtomicWriteFs = nodeFs
): Promise<void> {
  const temporary = `${path}.${process.pid}.tmp`;
  await fs.mkdir(dirname(path), { recursive: true });
  try {
    await fs.writeFile(temporary, content, 'utf-8');
    await fs.rename(temporary, path);
  } catch (error) {
    await fs.rm(temporary, { force: true }).catch(() => undefined);
    throw error;
  }
}
