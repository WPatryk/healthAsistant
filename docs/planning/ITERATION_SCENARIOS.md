# Health Assistant - Iteration Scenarios

**Date**: January 26, 2026
**Branch**: fix/sleep-quality-calculation
**Purpose**: Planning next 3 iterations with technical analysis

---

## Executive Summary

The Health Assistant project has achieved **Feature Complete** status for TrainingPeaks → intervals.icu synchronization with:
- **63.15% test coverage** (605 tests)
- **Production-ready** TypeScript ecosystem
- **7 AI agents** for health coordination

This document presents 3 strategic scenarios for the next development phase, incorporating technical analysis of user-proposed improvements.

---

## Current State Analysis

### Achievements
| Area | Status |
|------|--------|
| TrainingPeaks Scraper | ✅ Production (Playwright) |
| Intervals.icu Client | ✅ Full CRUD operations |
| Weekly Sync | ✅ Auto-update, conflict resolution |
| Test Coverage | 63.15% (target was 80%) |
| Core Analysis Modules | ✅ 73.9% coverage |

### Technical Debt
| Item | Priority |
|------|----------|
| Scraper test coverage | 0% - Medium |
| Repository layer tests | 0% - Low |
| Standardized logging | Medium |
| Data validation layer | Medium |

### Data Storage (Current)
- **91 JSON files** in `data/` directory
- Weekly wellness, activities, events, analysis
- Simple file-per-week pattern
- No relationships between data types
- Easy backup (git-friendly)

---

## Technical Analysis

### 1. Database vs JSON Storage

#### Current JSON Approach
**Pros:**
- Git-friendly, easy version control
- Human-readable, easy debugging
- No dependencies, simple deployment
- Claude Code agents read/write directly
- Zero configuration

**Cons:**
- No query capabilities
- No relationships/joins
- Full file read for any access
- No indexing for large datasets
- Manual data integrity

#### SQLite Option
**Pros:**
- Single file, still portable
- Full SQL query capability
- ACID transactions
- Relationships between entities
- Better for historical queries

**Cons:**
- Binary format (git unfriendly)
- Migration complexity
- Claude Code agents need query layer
- Overkill for current data volume (~100 files)

#### Recommendation
**DEFER** database migration. Current JSON approach is sufficient for:
- ~1 year of weekly data (52 files/type)
- Claude Code agent compatibility
- Simple backup/restore

**Revisit when:**
- Need cross-week queries (e.g., "all swims in last 3 months")
- Data exceeds 500+ files
- Need real-time dashboards with complex aggregations

---

### 2. TrainingPeaks Scraping Alternatives

#### Current: Playwright
**Pros:**
- Modern, actively maintained
- Auto-wait, reliable selectors
- Good TypeScript support
- Already implemented and working

**Cons:**
- Heavyweight (full browser)
- Slow startup time
- Resource intensive

#### Official TrainingPeaks API
**Status:** Available but restricted

From [TrainingPeaks Help](https://help.trainingpeaks.com/hc/en-us/articles/234441128-TrainingPeaks-API):
- **Commercial apps only** - no personal use
- Request access at api.trainingpeaks.com
- 7-10 day approval process
- Limited scope: profile, zones, metrics upload

**Verdict:** Not viable for personal use project.

#### Puppeteer
**Pros:**
- Slightly faster for Chrome-only
- Better stealth plugins
- Smaller footprint

**Cons:**
- Chrome-only
- Less cross-platform
- Similar architecture to Playwright

**Verdict:** Not worth migration - marginal gains.

#### Mobile API Interception
**Concept:** Capture API calls from TrainingPeaks mobile app

**Challenges:**
- SSL pinning on mobile apps
- Requires mitmproxy setup
- API endpoints may change
- Legal/ToS concerns

**Verdict:** High risk, maintenance burden.

#### Browser Extension
**Concept:** Chrome extension that exports data

**Pros:**
- User-driven, always logged in
- Could auto-export on schedule

**Cons:**
- Requires user action
- Different codebase (Chrome APIs)
- Browser-dependent

**Verdict:** Could be UX improvement but significant development.

#### Recommendation
**KEEP Playwright** - It's working, maintained, and robust. Focus optimization efforts on:
- Add checkpoint/resume for long scrapes
- Improve error recovery
- Consider browser context reuse

---

### 3. Fitatu Integration Analysis

#### Official API
**Status:** No public developer API

From [Fitatu Help](https://www.fitatu.com/en/help/can-fitatu-sync-with-other-devices-and-apps):
- Integrates via Google Fit, Apple Health
- Data export to XLS/CSV (last 30 days)
- No direct API for developers

#### Integration Options

**Option A: Google Fit Bridge**
```
Fitatu → Google Fit → Health Assistant
```
- Fitatu already syncs to Google Fit
- Use Google Fit API to read nutrition data
- Requires Google Cloud project setup

**Pros:** Official, supported integration
**Cons:** Google API complexity, OAuth setup

**Option B: CSV Import**
```
Fitatu → Export CSV → Health Assistant Import
```
- User exports from Fitatu manually
- Create CSV parser in Health Assistant
- Semi-automated workflow

**Pros:** Simple, no API needed
**Cons:** Manual step, max 30 days

**Option C: Web Scraping**
- Similar to TrainingPeaks approach
- Fitatu has web interface at fitatu.com

**Pros:** Full automation possible
**Cons:** Maintenance burden, ToS risk

#### Recommendation
**Start with Option B (CSV Import)** as MVP:
1. Low effort, immediate value
2. Proves the integration concept
3. Can upgrade to Google Fit bridge later

---

### 4. UI Options Analysis

#### Current CLI Experience
- Commands: `npm run scrape`, `npm run intervals:sync`
- Reports: Markdown files in `reports/`
- AI agents via Claude Code slash commands

#### Option A: Enhanced CLI (Ink/Blessed)
**Concept:** Rich terminal UI with colors, progress bars, menus

**Effort:** 8-16 hours
**Pros:** Stays in terminal, low overhead
**Cons:** Limited visualization, developer-centric

#### Option B: Local Web Dashboard
**Concept:** Express/Fastify server serving React/Vue dashboard

**Effort:** 40-60 hours
**Pros:** Full visualization, charts, mobile-friendly
**Cons:** Significant effort, separate stack

#### Option C: Electron App
**Concept:** Desktop app wrapping web dashboard

**Effort:** 60-80 hours
**Pros:** Native feel, system tray, notifications
**Cons:** Large binary, maintenance overhead

#### Option D: VS Code Extension
**Concept:** Extension for VS Code with webview panels

**Effort:** 30-40 hours
**Pros:** Already in dev environment, good integration
**Cons:** Requires VS Code, niche audience

#### Recommendation
**Start with Option A (Enhanced CLI)** then consider **Option B (Web Dashboard)** for Phase 2:
1. Enhanced CLI improves daily workflow quickly
2. Web dashboard can be built incrementally
3. Both can coexist

---

## Iteration Scenarios

### Scenario A: Foundation & Stability (Conservative)

**Theme:** Strengthen the core before expanding

#### Iteration A1 (2 weeks)
**Focus:** Test Coverage & Quality

**Deliverables:**
- [ ] Reach 75% overall test coverage
- [ ] Add scraper tests (mock browser)
- [ ] Repository layer tests
- [ ] Standardized Winston logging
- [ ] Error tracking foundation

**Why:** Reduces technical debt, improves maintainability before adding features.

#### Iteration A2 (2 weeks)
**Focus:** Data Layer Improvements

**Deliverables:**
- [ ] Data validation with Zod schemas on import
- [ ] Checkpoint/resume for TrainingPeaks scraper
- [ ] Historical data migration script
- [ ] Backup automation (scheduled)
- [ ] Data integrity verification tool

**Why:** Prepares foundation for more integrations.

#### Iteration A3 (2 weeks)
**Focus:** CLI & Documentation

**Deliverables:**
- [ ] Enhanced CLI with Ink (colors, progress, menus)
- [ ] `--help` improvements for all commands
- [ ] Complete user documentation
- [ ] Video tutorial / getting started guide
- [ ] Performance benchmarks

**Why:** Improves daily user experience without major architecture changes.

#### Scenario A Pros
- Lower risk, proven technologies
- Improves reliability for existing users
- Solid foundation for future expansion
- No new external dependencies

#### Scenario A Cons
- No new major features
- Slower visible progress
- May feel stagnant to users
- Doesn't address nutrition gap

---

### Scenario B: Nutrition Integration (Feature-Focused)

**Theme:** Complete the health triangle (Training + Recovery + Nutrition)

#### Iteration B1 (2 weeks)
**Focus:** Fitatu CSV Import

**Deliverables:**
- [ ] CSV parser for Fitatu exports
- [ ] `npm run fitatu:import` command
- [ ] Nutrition data schema (Zod)
- [ ] Store in `data/nutrition/logs/`
- [ ] Basic nutrition summary in weekly report

**Why:** Quick win, proves integration concept with minimal effort.

#### Iteration B2 (2 weeks)
**Focus:** Nutrition Analysis

**Deliverables:**
- [ ] Weekly nutrition analyzer (macros, calories)
- [ ] Training-to-nutrition correlation
- [ ] Nutritionist agent gets real data
- [ ] `/nutrition-review` workflow
- [ ] Calorie deficit/surplus tracking

**Why:** Unlocks AI agent capabilities with real nutrition data.

#### Iteration B3 (2 weeks)
**Focus:** Google Fit Bridge (Advanced)

**Deliverables:**
- [ ] Google Fit API client
- [ ] OAuth2 flow for authentication
- [ ] Automatic Fitatu sync via Google Fit
- [ ] Bi-directional: push weight to Google Fit
- [ ] Remove manual CSV step

**Why:** Full automation of nutrition data pipeline.

#### Scenario B Pros
- High user value (complete health picture)
- Enables AI agents to give nutrition advice
- Addresses major feature gap
- Progressive enhancement (CSV → API)

#### Scenario B Cons
- Google API complexity in B3
- Depends on Fitatu's CSV format stability
- Testing requires real nutrition data
- May introduce new bugs in existing workflow

---

### Scenario C: User Experience (UX-Focused)

**Theme:** Make the system accessible to non-developers

#### Iteration C1 (2 weeks)
**Focus:** Enhanced CLI & Progress UX

**Deliverables:**
- [ ] Ink-based rich CLI interface
- [ ] Real-time progress for scraping/sync
- [ ] Interactive menu for common operations
- [ ] Color-coded output (errors, warnings, success)
- [ ] `npm run assistant` - unified entry point

**Why:** Immediate UX improvement, low risk.

#### Iteration C2 (2 weeks)
**Focus:** Local Web Dashboard (Read-Only)

**Deliverables:**
- [ ] Express server with static build
- [ ] Dashboard: weekly overview
- [ ] Charts: training load, wellness trends
- [ ] Calendar view of workouts
- [ ] Mobile-responsive design

**Why:** Visual representation of data, shareable with coach.

#### Iteration C3 (2 weeks)
**Focus:** Dashboard Actions & Automation

**Deliverables:**
- [ ] Trigger sync from dashboard
- [ ] View/compare weekly reports
- [ ] Schedule automated syncs (node-cron)
- [ ] Notifications (desktop/email)
- [ ] Export to PDF for coach sharing

**Why:** Full self-service without command line.

#### Scenario C Pros
- Broadens user base beyond developers
- Visual data is more actionable
- Shareable with coach/nutritionist
- Modern user experience

#### Scenario C Cons
- Significant development effort
- New technology stack (React/Vue)
- Duplicates some Claude Code functionality
- Maintenance of two interfaces

---

## Comparison Matrix

| Criteria | Scenario A | Scenario B | Scenario C |
|----------|------------|------------|------------|
| Development Risk | Low | Medium | Medium-High |
| User Value (Short-term) | Medium | High | High |
| Technical Debt Reduction | High | Low | Low |
| New Features | None | Major (Nutrition) | Major (UI) |
| Effort | 6 weeks | 6 weeks | 6 weeks |
| External Dependencies | None | Google API (B3) | React/Express |
| AI Agent Enhancement | Minor | Major | Minor |

---

## Recommendation

### Hybrid Approach (Recommended)

Combine elements from all scenarios for balanced progress:

**Iteration 1 (Foundation + Fitatu MVP)**
- 75% test coverage target
- Fitatu CSV import (B1 simplified)
- Standardized logging

**Iteration 2 (Nutrition Analysis + CLI)**
- Nutrition analyzer (B2)
- Enhanced CLI with Ink (C1)
- Data validation layer

**Iteration 3 (Dashboard MVP)**
- Read-only web dashboard (C2 simplified)
- Automated sync scheduling
- Documentation update

This approach:
1. Reduces technical debt first
2. Adds high-value nutrition feature
3. Improves UX progressively
4. Maintains manageable scope

---

## Decision Required

**Choose one scenario** or approve the hybrid approach:

- [ ] **Scenario A** - Conservative/Foundation
- [ ] **Scenario B** - Nutrition Integration
- [ ] **Scenario C** - User Experience
- [x] **Hybrid** - Recommended balanced approach **SELECTED (2026-01-26)**

---

## Implementation Documents

The hybrid approach has been selected. See detailed implementation plans:

| Document | Description |
|----------|-------------|
| [HYBRID_IMPLEMENTATION_PLAN.md](./HYBRID_IMPLEMENTATION_PLAN.md) | 30 one-day tasks across 3 iterations |
| [TASK_TRACKER.md](./TASK_TRACKER.md) | Progress tracking checklist |
| [TECHNICAL_SPECS.md](./TECHNICAL_SPECS.md) | Detailed technical specifications |

---

## Appendix: Research Sources

### TrainingPeaks API
- [TrainingPeaks Help Center - API](https://help.trainingpeaks.com/hc/en-us/articles/234441128-TrainingPeaks-API)
- [TrainingPeaks Partner API Update](https://www.trainingpeaks.com/blog/an-update-on-trainingpeaks-partner-api/)
- [GitHub - TrainingPeaks/PartnersAPI](https://github.com/TrainingPeaks/PartnersAPI)

### Fitatu Integration
- [Fitatu Sync Capabilities](https://www.fitatu.com/en/help/can-fitatu-sync-with-other-devices-and-apps)
- [Fitatu GitHub](https://github.com/Fitatu)
- [Fitatu New Version Guide](https://www.fitatu.com/blog/en/fitatu-new-version/)

### Scraping Tools Comparison
- [Playwright vs Puppeteer (BrowserStack)](https://www.browserstack.com/guide/playwright-vs-puppeteer)
- [Puppeteer vs Playwright vs Selenium (PromptFuel)](https://promptfuel.io/blog/playwright-vs-selenium-vs-puppeteer-2025)
- [Web Scraping Tools Comparison (Bright Data)](https://brightdata.com/blog/web-data/puppeteer-vs-playwright)

---

*Document prepared by: Claude Code*
*Next review: After iteration decision*
