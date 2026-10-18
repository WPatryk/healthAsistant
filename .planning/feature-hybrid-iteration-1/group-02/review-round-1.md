What this change does: Prevents empty selected weeks from overwriting intake and rejects malformed nutrition numbers.

- **Ticket 02: CLEAR.** Empty selections fail before saving, give actionable guidance, and preserve prior bytes. Valid selections persist correctly.
- **Ticket 15: CLEAR.** Required headers and complete numeric strings are validated. Zero/comma decimals remain valid; optional fiber has a documented policy. Invalid and mixed rows follow the expected reporting and persistence paths.
- **Documentation/evidence: CLEAR.** Reviewed all four updated project documents, both handoffs, and baseline/intermediate/final CLI captures. Source hashes match; all six retained temporary inputs and persisted files match their captures.

**Technical reference**

Reviewed snapshot:
- Base/HEAD: `40708f62adb164b22a27592c8259c2cabcd2ccc8`
- Staged tree: `4063a8bd898fa61bf7caa0ff112d0cdeb5410c8a`
- Patch SHA-256: `d2386baec0ca2360fd18f8216f166442ef3437cab7970a9d1fad738c58936e87`

Validation performed:
- Reran the four requested Vitest files: **109 passed**.
- Ran `npx --no-install tsc --noEmit`, ESLint on four changed TypeScript files, and Prettier checks: **passed**.
- Used read-only Node checks to verify manifest blobs, staged tree, patch/source/capture hashes, persisted files, and changed documentation links.
- `git diff --cached --check` found only trailing blank lines in three captured logs; nonblocking.

No blocking findings. No edits, installs, remote writes, or further delegation.

Full suite remains reserved for the commit hook. Existing unrelated report-test lint failures and the unavailable test-inclusive gate remain documented limitations. Commit, publication, and merge are still pending.
