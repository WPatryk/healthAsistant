# Health Assistant

> Comprehensive health management system with AI agents for triathlon training, nutrition, and injury recovery

## Quick Start

This project combines AI agents with TypeScript code to provide integrated health management.

### For Users

- See **[docs/GETTING-STARTED.md](docs/GETTING-STARTED.md)** for user guide
- See **[docs/CLAUDE.md](docs/CLAUDE.md)** for AI agent system documentation

### For Developers

```bash
# Install dependencies
npm install

# Run tests
npm test

# Build TypeScript
npm run build

# Type checking
npm run type-check
```

## Project Structure

```
health-assistant/
├── .claude/        # AI agent system (agents, workflows, tools)
├── src/            # TypeScript source code
├── tests/          # All test files
├── config/         # Configuration & templates
├── data/           # User health data (local-first)
├── docs/           # Complete documentation
└── scripts/        # Shell scripts
```

## Key Features

- **7 AI Agents**: Medical trainer, triathlon coach, strength coach, nutritionist, cook, exam manager, training analyst
- **Multi-Agent Workflows**: Coordinated planning across health domains
- **Intervals.icu Integration**: Automated training data analysis
- **TrainingPeaks Scraper**: Import real coach's programming
- **Local-First Privacy**: All data stored locally, no cloud required

## Documentation

- **[docs/README.md](docs/README.md)** - Complete project documentation
- **[docs/CLAUDE.md](docs/CLAUDE.md)** - AI agent system guide
- **[docs/GETTING-STARTED.md](docs/GETTING-STARTED.md)** - Quick start guide
- **[docs/PROJECT_ANALYSIS.md](docs/PROJECT_ANALYSIS.md)** - Technical analysis

## Development

### Scripts

- `npm run intervals:fetch` - Fetch data from intervals.icu
- `npm run intervals:analyze` - Analyze weekly training data
- `npm run scrape` - Scrape TrainingPeaks data
- `npm test` - Run test suite
- `npm run test:coverage` - Generate coverage report

### AI Agents

Use slash commands to interact with AI agents:

- `/medical-trainer` - ACL injury specialist
- `/triathlon-coach` - Training analysis
- `/plan-week` - Integrated weekly planning

See [docs/CLAUDE.md](docs/CLAUDE.md) for complete agent documentation.

## Technology Stack

- **TypeScript** - Type-safe code
- **Vitest** - Fast unit testing
- **Playwright** - Web scraping
- **Intervals.icu API** - Training data integration
- **Claude Code** - AI agent orchestration

## License

MIT

---

**Note**: This is a personal health management system. All health data is stored locally for privacy.
