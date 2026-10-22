import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import * as realFs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeFileAtomic } from '../../../src/utils/atomic-write.js';

describe('writeFileAtomic', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'atomic-write-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  const listing = (directory: string) => readdirSync(directory).sort();

  it('creates the file and any missing parent directories', async () => {
    const path = join(dir, 'reports', 'nutrition', 'week.md');

    await writeFileAtomic(path, '# first\n');

    expect(readFileSync(path, 'utf-8')).toBe('# first\n');
    expect(listing(join(dir, 'reports', 'nutrition'))).toEqual(['week.md']);
  });

  it('replaces an existing file and leaves no temporary file', async () => {
    const path = join(dir, 'week.md');
    writeFileSync(path, 'old');

    await writeFileAtomic(path, 'new');

    expect(readFileSync(path, 'utf-8')).toBe('new');
    expect(listing(dir)).toEqual(['week.md']);
  });

  it('stages the content in <path>.<pid>.tmp in the same directory before the rename', async () => {
    const path = join(dir, 'week.md');
    let renamed: { from: string; to: string } | undefined;

    await writeFileAtomic(path, 'new', {
      ...realFs,
      rename: async (from, to) => {
        renamed = { from: String(from), to: String(to) };
        expect(readFileSync(String(from), 'utf-8')).toBe('new');
        await realFs.rename(from, to);
      },
    });

    expect(renamed).toEqual({ from: `${path}.${process.pid}.tmp`, to: path });
  });

  it('keeps the existing file and removes the temporary file when the rename fails (S23)', async () => {
    const path = join(dir, 'week.md');
    writeFileSync(path, 'existing report');
    const failure = Object.assign(new Error('EPERM: operation not permitted, rename'), {
      code: 'EPERM',
    });

    await expect(
      writeFileAtomic(path, 'new', {
        ...realFs,
        rename: () => Promise.reject(failure),
      })
    ).rejects.toBe(failure);

    expect(readFileSync(path, 'utf-8')).toBe('existing report');
    expect(listing(dir)).toEqual(['week.md']);
  });

  it('keeps the existing file and removes a partial temporary file when the write fails (S23)', async () => {
    const path = join(dir, 'week.md');
    writeFileSync(path, 'existing report');
    const failure = new Error('ENOSPC: no space left on device');

    await expect(
      writeFileAtomic(path, 'new', {
        ...realFs,
        writeFile: async (file) => {
          await realFs.writeFile(file, 'par');
          throw failure;
        },
      })
    ).rejects.toBe(failure);

    expect(readFileSync(path, 'utf-8')).toBe('existing report');
    expect(listing(dir)).toEqual(['week.md']);
  });

  it('reports the original error even when cleanup fails too', async () => {
    const path = join(dir, 'week.md');
    const failure = new Error('rename failed');

    await expect(
      writeFileAtomic(path, 'new', {
        ...realFs,
        rename: () => Promise.reject(failure),
        rm: () => Promise.reject(new Error('cleanup failed')),
      })
    ).rejects.toBe(failure);
  });

  it('fails without creating anything when a parent path is occupied by a regular file', async () => {
    writeFileSync(join(dir, 'reports'), 'occupied');

    await expect(
      writeFileAtomic(join(dir, 'reports', 'nutrition', 'week.md'), 'new')
    ).rejects.toThrow();

    expect(listing(dir)).toEqual(['reports']);
    expect(readFileSync(join(dir, 'reports'), 'utf-8')).toBe('occupied');
  });

  it('fails when the target is a directory and removes its temporary file', async () => {
    mkdirSync(join(dir, 'week.md'));

    await expect(writeFileAtomic(join(dir, 'week.md'), 'new')).rejects.toThrow();

    expect(listing(dir)).toEqual(['week.md']);
  });
});
