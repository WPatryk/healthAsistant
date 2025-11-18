# Health Management System for Claude Code

A comprehensive health management system with specialized AI agents for triathlon training, nutrition, injury recovery, and overall wellness.

## Overview

This system provides you with 6 specialized health agents that work together to help you manage:

- **Health & Medical**: ACL injury recovery, medical exams, health tracking
- **Triathlon Training**: Swim, bike, run programming and periodization
- **Strength & Conditioning**: Injury prevention, functional strength, ACL rehab
- **Nutrition**: Sports nutrition, meal planning, fueling strategies
- **Meal Preparation**: Practical recipes, meal prep, cooking support
- **Coordination**: Multi-agent workflows for integrated planning

## Getting Started

### Prerequisites

Before using the system, ensure you have:
- **Node.js** v18+ installed (for TrainingPeaks scraper)
- **npm** (comes with Node.js)

### Initial Setup (First Time Only)

**Step 1: Initialize Project Structure**

Run the initialization script to create required directories:
```bash
./scripts/init-directories.sh
```

This creates:
- `data/training/plans/` - For imported training plans
- `data/nutrition/` - For meal plans
- `data/screenshots/` - For scraper debug output

**Step 2: Install Dependencies (Optional - for TrainingPeaks scraper)**

If you want to automatically import training plans from TrainingPeaks:
```bash
npm install
npx playwright install chromium
```

**Step 3: Configure TrainingPeaks (Optional)**

If using automatic import:
```bash
cp config/trainingpeaks.json.template config/trainingpeaks.json
# Edit config/trainingpeaks.json with your credentials
```

See `scripts/scrapers/README.md` for detailed setup instructions.

---

## Quick Start

### 1. Set Up Your Profile (5 minutes)

Edit these files with your information:
```bash
.claude/context/user/profile.md              # Your stats, goals, preferences
.claude/context/user/acl-injury-history.md   # Injury details and status
.claude/context/user/current-phase.md        # Current training phase
```

### 2. Try Your First Agent

Talk to an agent:
```bash
/nutritionist - "Can you explain my nutritional needs for triathlon training?"
/medical-trainer - "What's my current ACL status?"
/triathlon-coach - "Create a training plan for this week"
```

### 3. Use a Workflow

For integrated planning:
```bash
/plan-week - Creates comprehensive weekly plan (training + nutrition + health)
/health-review - Monthly progress check across all areas
/injury-check - Assess pain or injury concerns
```

### 4. Log Your Data

Quick logging commands:
```bash
/log-workout - Log completed training sessions
/log-meal - Track nutrition
/log-exam - Record medical tests and appointments
```

## Available Agents

### Individual Agents
- `/medical-trainer` - ACL injury specialist, activity clearance
- `/triathlon-coach` - Swim/bike/run training plans
- `/strength-coach` - Strength training, injury prevention
- `/nutritionist` - Sports nutrition, meal planning
- `/cook` - Recipes, meal prep, practical cooking
- `/exam-manager` - Health tracking, appointment scheduling

### Workflows (Multi-Agent)
- `/plan-week` - Comprehensive weekly planning
- `/injury-check` - Medical assessment with training modifications
- `/health-review` - Complete progress review

### Quick Tools
- `/log-workout` - Log training sessions
- `/log-meal` - Track meals
- `/log-exam` - Record health data

## System Architecture

```
.claude/
├── commands/
│   ├── agents/           # 6 specialized agents
│   ├── workflows/        # Multi-agent coordinators
│   └── tools/            # Quick logging commands
└── context/
    ├── agents/           # Shared agent context
    └── user/             # Your profile and status

data/
├── health/               # Medical exams, injury tracking
├── nutrition/            # Meal plans and recipes
├── training/             # Workout plans and logs
└── shared/               # Cross-agent memory

templates/                # JSON templates for data entry
scripts/                  # Utility scripts (backup, etc.)
```

## How Agents Work Together

Agents share context through `.claude/context/agents/shared-context.md`:

**Example scenario**: Medical Trainer clears you for running
1. Medical Trainer updates shared context with clearance
2. Triathlon Coach sees it and adds running to plan
3. Strength Coach adjusts exercises accordingly
4. Nutritionist increases calories for added training volume
5. All coordinated automatically!

See [AGENT-COMMUNICATION.md](AGENT-COMMUNICATION.md) for detailed communication protocols.

## Key Features

### ACL Injury Management
- Medical Trainer has veto power for safety
- All coaches respect activity restrictions
- Progressive return-to-activity protocols
- Continuous monitoring and adjustment

### Training Periodization
- Triathlon and Strength coaches coordinate volume/intensity
- Training phases align with nutrition
- Recovery integrated into all plans
- Flexible adaptation to your schedule

### Nutrition Integration
- Calories/macros match training load
- Meal timing around workouts
- Practical recipes from Cook
- Dietary restrictions respected (vegetarian, lactose-free, etc.)

### Data Tracking
- Training logs build performance history
- Biomarker trends tracked over time
- Meal adherence monitored
- All data informs agent recommendations

### Privacy & Local Storage
- All data stored locally in this repository
- No external services required
- You control all your health information
- Backup script included (`scripts/backup-data.sh`)

## Daily Usage Patterns

### Sunday Evening - Plan the Week
```bash
/plan-week
```
Get integrated plan for training, nutrition, and health.

### After Each Workout
```bash
/log-workout
```
Track completion, how you felt, knee status.

### Throughout Day (Optional)
```bash
/log-meal
```
Track nutrition adherence if testing new meal plan.

### When Issues Arise
```bash
/injury-check
```
Immediate assessment and plan modification.

### Monthly
```bash
/health-review
```
Comprehensive progress review and next-phase planning.

## Tips for Success

1. **Start Simple**: Fill out your profile, try 1-2 agents first
2. **Update Shared Context**: Agents work best with current information
3. **Log Consistently**: Even brief logs build valuable history
4. **Trust the Medical Trainer**: Safety first with ACL recovery
5. **Communicate**: Tell agents when something isn't working
6. **Be Flexible**: Agents provide guidance, you make final decisions

## Customization

### Adding New Agents
Create new `.md` files in `.claude/commands/agents/`

### Modifying Agent Behavior
Edit agent prompt files to adjust expertise or communication style

### Data Structure
Modify `templates/` files to track additional metrics

### Workflows
Create custom workflows in `.claude/commands/workflows/`

## Data Backup

Regular backups recommended:
```bash
./scripts/backup-data.sh
```

Creates timestamped archive in `backups/` directory.

**Backup locations**:
- Cloud storage (encrypted)
- External drive
- Version control (Git) - be mindful of sensitive health data

## Troubleshooting

**Agent doesn't remember past conversations?**
- Check if `.claude/context/agents/shared-context.md` is up to date
- Agents read context files at each interaction

**Plans conflict (e.g., too much training)?**
- Use `/health-review` to identify conflicts
- Agents should coordinate through shared context

**ACL restrictions unclear?**
- Check `.claude/context/user/acl-injury-history.md`
- Use `/medical-trainer` to get current status

**Nutrition not matching training?**
- Nutritionist reads training plans - ensure they're up to date
- Use `/plan-week` for integrated planning

## Philosophy

This system is designed around three principles:

1. **Integrated Care**: Health, training, and nutrition are interconnected
2. **Safety First**: Especially with injury recovery
3. **Sustainable Progress**: Consistency over intensity, long-term thinking

## Next Steps

1. ✅ Fill out your profile files (15 minutes)
2. ✅ Talk to Medical Trainer about ACL status
3. ✅ Use `/plan-week` for your first integrated plan
4. ✅ Start logging workouts and meals
5. ✅ Schedule your first `/health-review` in 4 weeks

## Questions or Issues?

- Check [GETTING-STARTED.md](GETTING-STARTED.md) for step-by-step setup
- Review [AGENT-COMMUNICATION.md](AGENT-COMMUNICATION.md) for how agents coordinate
- Modify agents to better fit your needs (they're just text files!)

---

**Remember**: This is YOUR health management system. Customize it, use what works, skip what doesn't. The agents are here to support you, not control you.

Good luck with your training and recovery! 🏊‍♂️🚴‍♂️🏃‍♂️
