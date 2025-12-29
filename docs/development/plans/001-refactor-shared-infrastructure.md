# Project Analysis & Implementation Proposal

## 📊 Current Status Analysis

Based on `docs/PROJECT_ANALYSIS.md` (November 2025), the project is in **Phase 2: Code Quality**.

- **Status**: Production Ready (Grade A-).
- **Recent Wins**: Converted to TypeScript, Page Object Model implemented, Performance optimized (4x speedup).
- **Current Blockers**: Code duplication in configuration/credentials loading, lack of data validation, pending documentation updates.

We are currently at the "Refactoring & cleanup" stage before moving to feature expansion.

## 🎯 3 Potential Next Steps

These are the most impactful steps to take next, ordered by priority:

### 1. Refactor Shared Infrastructure (Recommended)

**Goal**: Centralize configuration, paths, and credentials loading.

- **Why**: Currently, `trainingpeaks-scraper.ts`, `inspect-trainingpeaks.ts`, and `tests/setup.ts` all duplicate logic for resolving paths and loading `config/trainingpeaks.json`.
- **Impact**: High. Prevents configuration drift and simplifies future test setup.

### 2. Implement Data Integrity Layer

**Goal**: Validate scraped data before saving.

- **Why**: The scraper currently saves whatever it finds. If TrainingPeaks updates their UI, we might save corrupted JSON without knowing.
- **Impact**: High. Ensures database quality.

### 3. Update Project Documentation

**Goal**: Finalize `README.md` and `docs/` for new developers.

- **Why**: `PROJECT_ANALYSIS.md` notes that the main README doesn't verify the new directory structure or setup scripts.
- **Impact**: Medium. Essential for onboarding but code works without it.

---

## 🛠️ Step-by-Step Implementation Guide

### Chosen Path: Refactor Shared Infrastructure

This guide details how to unify configuration and credentials management.

### Step 1: Create Shared Config Utility

Create `src/utils/config.ts` to handle path resolution and constants.

```typescript
// src/utils/config.ts
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Root is 2 levels up from src/utils (src/utils -> src -> root)
export const PROJECT_ROOT = resolve(__dirname, '../..');

export const PATHS = {
  ROOT: PROJECT_ROOT,
  CONFIG_DIR: resolve(PROJECT_ROOT, 'config'),
  DATA_DIR: resolve(PROJECT_ROOT, 'data'),
  SCRAPERS_DIR: resolve(PROJECT_ROOT, 'src/scrapers'),
};

export const CONFIG_FILES = {
  TRAININGPEAKS: resolve(PATHS.CONFIG_DIR, 'trainingpeaks.json'),
};
```

### Step 2: Create Credentials Manager

Create `src/utils/credentials.ts` to centralize safe loading.

```typescript
// src/utils/credentials.ts
import { existsSync, readFileSync } from 'fs';
import { CONFIG_FILES } from './config.js';

export interface TrainingPeaksCredentials {
  username: string;
  password?: string; // Optional as verify script might only need one
  base_url: string;
  calendar_url: string;
}

export function loadTrainingPeaksCredentials(): TrainingPeaksCredentials {
  if (!existsSync(CONFIG_FILES.TRAININGPEAKS)) {
    throw new Error(`Credentials file not found at: ${CONFIG_FILES.TRAININGPEAKS}`);
  }

  try {
    const data = readFileSync(CONFIG_FILES.TRAININGPEAKS, 'utf-8');
    return JSON.parse(data) as TrainingPeaksCredentials;
  } catch (error) {
    throw new Error(`Failed to parse credentials: ${(error as Error).message}`);
  }
}
```

### Step 3: Refactor Consumers

Update the following files to use the new utilities:

#### `src/scrapers/inspect-trainingpeaks.ts`

```diff
- import { resolve, dirname } from 'path';
- import { fileURLToPath } from 'url';
- const PROJECT_ROOT = resolve(__dirname, '../..');
+ import { loadTrainingPeaksCredentials } from '../utils/credentials.js';

async function inspectTrainingPeaks() {
-   const creds = loadCredentials();
+   const creds = loadTrainingPeaksCredentials();
    // ...
}
```

#### `tests/setup.ts`

```diff
- const credFile = resolve(PROJECT_ROOT, 'config/trainingpeaks.json');
+ import { CONFIG_FILES } from '../src/utils/config.js';
+ import { loadTrainingPeaksCredentials } from '../src/utils/credentials.js';

// Use shared loader
const creds = loadTrainingPeaksCredentials();
```

## Verification Plan

### Automated Verification

1.  **Run Test Setup**: Execute `npx ts-node tests/setup.ts`. It should pass without finding the config file (or with finding it, if it exists) using the new path logic.
2.  **Run Inspector**: Execute `npx ts-node src/scrapers/inspect-trainingpeaks.ts`. It should successfully load credentials and launch the browser.
