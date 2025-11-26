# Health Management System for Claude Code

## Project Overview

This is a comprehensive health management system built for Claude Code that uses specialized AI agents to coordinate triathlon training, nutrition planning, injury recovery (specifically ACL rehabilitation), and overall wellness tracking.

## Architecture Type

**Hybrid Multi-Agent System** combining:
- Specialized slash command agents with distinct expertise
- Shared context files for inter-agent communication
- Coordinator workflows that orchestrate multiple agents
- Structured JSON data storage
- Local-first privacy approach

## System Philosophy

1. **Real Coach First**: User's real triathlon coach provides primary training plans via TrainingPeaks
2. **AI Support & Coordination**: AI agents analyze, explain, and coordinate around the real coach's programming
3. **Integrated Care**: Health, training, and nutrition are interconnected and managed holistically
4. **Safety First**: Medical oversight (Medical Trainer) has veto power, especially for ACL injury recovery
5. **Agent Autonomy with Coordination**: Each agent is expert in their domain but coordinates through shared context
6. **Privacy & Local Control**: All health data stored locally, user maintains full control
7. **Practical Over Perfect**: System designed for real-world use, not rigid protocols

## Directory Structure

```
health-assistant/
├── .claude/                       # AI AGENTS SYSTEM
│   ├── commands/
│   │   ├── agents/                # 7 specialized agents
│   │   │   ├── medical-trainer.md
│   │   │   ├── triathlon-coach.md
│   │   │   ├── training-analyst.md
│   │   │   ├── strength-coach.md
│   │   │   ├── nutritionist.md
│   │   │   ├── cook.md
│   │   │   └── exam-manager.md
│   │   ├── workflows/             # Multi-agent coordinators
│   │   │   ├── plan-week.md
│   │   │   ├── injury-check.md
│   │   │   ├── health-review.md
│   │   │   └── intervals-weekly-review.md
│   │   └── tools/                 # Quick logging commands
│   │       ├── import-trainer-plan.md
│   │       ├── log-workout.md
│   │       ├── log-meal.md
│   │       └── log-exam.md
│   └── context/
│       ├── agents/                # Inter-agent coordination
│       │   ├── shared-context.md  # PRIMARY COMMUNICATION HUB
│       │   └── agent-guidelines.md
│       └── user/                  # User profile data
│           ├── profile.md
│           ├── acl-injury-history.md
│           └── current-phase.md
│
├── src/                           # SOURCE CODE
│   ├── clients/                   # API clients
│   │   ├── intervals-client.ts
│   │   ├── api-error.ts
│   │   └── index.ts
│   ├── scrapers/                  # Web scrapers
│   │   ├── trainingpeaks-scraper.ts
│   │   ├── inspect-trainingpeaks.ts
│   │   ├── pages/
│   │   └── index.ts
│   ├── intervals/                 # Intervals.icu integration
│   │   ├── fetch-week-data.ts
│   │   ├── analyze-week.ts
│   │   ├── plan-comparison/
│   │   └── index.ts
│   ├── utils/                     # Shared utilities
│   │   ├── date-helpers.ts
│   │   └── index.ts
│   ├── types/                     # TypeScript types
│   │   ├── intervals-types.ts
│   │   ├── ai-insights-types.ts
│   │   └── index.ts
│   └── index.ts
│
├── tests/                         # ALL TESTS
│   ├── unit/
│   │   ├── clients/
│   │   ├── intervals/
│   │   └── utils/
│   ├── fixtures/
│   └── setup.ts
│
├── config/                        # CONFIGURATION
│   ├── intervals.json
│   ├── trainingpeaks.json
│   ├── templates/                 # JSON templates
│   │   ├── trainer-plan-template.json
│   │   ├── meal-plan-template.json
│   │   ├── workout-template.json
│   │   └── exam-record-template.json
│   └── README.md
│
├── data/                          # USER DATA (JSON)
│   ├── health/
│   │   ├── examinations/          # Medical appointments & tests
│   │   └── wellness/              # Daily wellness data (HRV, sleep, etc.)
│   ├── nutrition/
│   │   ├── plans/                 # Meal plans
│   │   └── logs/                  # Meal tracking logs
│   ├── training/
│   │   ├── plans/                 # Training plans (trainer & AI)
│   │   ├── analysis/              # Weekly analysis data
│   │   └── logs/                  # Workout logs
│   └── shared/
│       └── agent-memory.json      # Persistent agent notes
│
├── reports/                       # ANALYSIS REPORTS (Markdown)
│   ├── weekly/                    # Comprehensive weekly reports
│   │   └── YYYY-MM-DD_weekly-report.md
│   ├── training/                  # Training-specific analysis
│   │   ├── YYYY-MM-DD_recovery-summary.md
│   │   └── YYYY-MM-DD_plan-comparison-summary.md
│   ├── health/                    # Health & injury tracking
│   └── nutrition/                 # Nutrition plans & analysis
│
├── scripts/                       # SHELL SCRIPTS
│   ├── backup-data.sh
│   └── init-directories.sh
│
├── docs/                          # DOCUMENTATION
│   ├── README.md
│   ├── CLAUDE.md                  # This file
│   ├── GETTING-STARTED.md
│   └── PROJECT_ANALYSIS.md
│
├── dist/                          # Build output (gitignored)
├── coverage/                      # Test coverage (gitignored)
│
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── README.md                      # Short root README
```

## Agent System

### Agent Roles & Authority Hierarchy

**Tier 1 - Highest Authority (Safety)**
- **Medical Trainer**: Final say on injury-related decisions, can veto any activity

**Tier 2 - High Authority (Domain Expertise)**
- **Real Triathlon Coach (Human)**: PRIMARY training source via TrainingPeaks
- **AI Triathlon Coach**: Analysis, education, comparison (SECONDARY ROLE)
- **Strength Coach**: Resistance training (must respect Medical Trainer and coordinate with real coach's plan)
- **Nutritionist**: Nutrition strategy (adapts to real coach's training volume)

**Tier 3 - Medium Authority (Support)**
- **Cook**: Practical implementation of nutrition plans
- **Exam Manager**: Health data organization and tracking

### Communication Protocol

**Primary Hub**: `.claude/context/agents/shared-context.md`

Every agent:
1. **Reads** `shared-context.md` at start of interaction
2. **Acts** based on current information from all agents
3. **Updates** shared context when making decisions affecting others

**Message Format**:
```markdown
#### [YYYY-MM-DD HH:MM] - [Agent Name]
- **Decision/Observation**: [What happened]
- **Affects**: [Which agents need to know]
- **Action Required**: [What should change]
- **Duration**: [How long or when to reassess]
```

### Critical Files for Agent Coordination

1. **`.claude/context/agents/shared-context.md`** - Read by ALL agents, contains:
   - Current user status and phase
   - Recent agent decisions
   - Active restrictions (especially ACL)
   - Pending cross-agent tasks

2. **`.claude/context/user/acl-injury-history.md`** - CRITICAL for safety:
   - Current injury status
   - Activity clearances and restrictions
   - Medical team contacts
   - Recovery milestones

3. **`.claude/context/agents/agent-guidelines.md`** - Rules of engagement:
   - Authority hierarchy
   - Communication protocols
   - Conflict resolution
   - Data ownership

## Key Design Patterns

### Pattern 1: Clearance Propagation

When Medical Trainer clears new activity:
```
Medical Trainer updates shared-context.md
    ↓
Triathlon Coach reads update → adds activity to plan
    ↓
Strength Coach reads update → adjusts exercises accordingly
    ↓
Nutritionist reads update → increases calories if needed
```

### Pattern 2: Volume-Driven Nutrition

When training volume changes:
```
User imports real coach's plan via /import-trainer-plan
    ↓
Stored as trainer-plan-*.json with volume breakdown
    ↓
Nutritionist reads real coach's plan → calculates calorie needs
    ↓
Creates meal plan matching real coach's training
    ↓
Cook reads meal plan → provides recipes
```

### Pattern 3: Health Data Integration

When health data affects performance:
```
Exam Manager logs low iron
    ↓
Updates shared-context.md
    ↓
Nutritionist sees it → adds iron-rich foods
    ↓
Coaches see it → monitor for fatigue
```

## Workflow Orchestration

Workflows coordinate multiple agents for complex tasks:

### `/plan-week` Flow
1. Check for imported trainer plan (if not present, prompt user to import)
2. Medical Trainer: Verify restrictions
3. AI Triathlon Coach: Analyze and explain real coach's plan
4. Strength Coach: Create sessions around real coach's key workouts
5. Nutritionist: Build nutrition matching real coach's training volume
6. Cook: Provide practical recipes
7. Exam Manager: Note appointments
8. Coordinator: Integrate into single weekly plan

### `/injury-check` Flow
1. Medical Trainer: Assess symptoms
2. Determine severity and new restrictions
3. All coaches: Modify plans based on restrictions
4. Exam Manager: Schedule medical follow-up if needed
5. Update shared context

### `/health-review` Flow
1. All agents: Contribute domain-specific progress
2. Coordinator: Identify cross-domain patterns
3. Generate comprehensive review
4. Create action plan for next phase

## Data Management

### Data Ownership

Each agent "owns" specific data files:
- Real Coach (via user): `data/training/plans/trainer-plan-*` (PRIMARY SOURCE)
- Medical Trainer: `data/health/medical/*`
- AI Triathlon Coach: `data/training/plans/ai-coach-*` (backup/comparison only)
- Strength Coach: `data/training/plans/strength-*`
- Nutritionist: `data/nutrition/plans/*`
- Cook: `data/nutrition/recipes/*`
- Exam Manager: `data/health/examinations/*`

### Shared Data

All agents can read/write:
- `.claude/context/agents/shared-context.md`
- `data/shared/agent-memory.json`

All agents can read (but limited write):
- `.claude/context/user/*` (user profile data)

### Data vs Reports Separation

**`data/` directory** - Machine-readable JSON files:
- Structured data for programmatic processing
- API responses, logs, calculated metrics
- Used by TypeScript code and AI agents
- Examples: `data/training/analysis/2025-11-17_weekly-analysis.json`

**`reports/` directory** - Human-readable Markdown files:
- AI-generated analysis and insights
- Weekly summaries, recovery assessments
- Training plan comparisons, health reviews
- Examples: `reports/weekly/2025-11-17_weekly-report.md`

This separation ensures:
1. Clean data architecture (JSON for machines, Markdown for humans)
2. Single entry point for all analysis reports
3. Easy navigation for users reviewing their progress
4. Clear boundaries between raw data and interpreted insights

## Development Guidelines

### Adding New Agents

1. Create new file in `.claude/commands/agents/[agent-name].md`
2. Define expertise, authority level, required reading
3. Specify collaboration protocols with existing agents
4. Document what data files the agent manages
5. Add communication examples to shared-context.md

### Modifying Agent Behavior

Agents are defined by markdown files - simply edit them:
- Change expertise areas
- Adjust communication style
- Modify required reading list
- Update collaboration protocols

### Creating New Workflows

1. Create file in `.claude/commands/workflows/[workflow-name].md`
2. Define orchestration order
3. Specify which agents are involved
4. Document output format
5. Create example interaction

### Extending Data Structure

1. Add new directories under `data/`
2. Create corresponding template in `templates/`
3. Update relevant agent to manage the new data
4. Document in shared-context.md format

## Safety Mechanisms

### ACL Injury Protection

1. **Medical Trainer Authority**: Can override any coach for safety
2. **Required Reading**: All coaches must read `acl-injury-history.md`
3. **Clearance System**: Activities must be explicitly cleared
4. **Monitoring**: Knee status logged with every workout
5. **Red Flag Protocol**: Automatic response to pain/swelling

### Conflict Resolution

When agents disagree:
1. Medical Trainer wins on safety issues
2. Domain expert wins on methodology
3. User makes final decision
4. Document resolution in shared context

## User Interaction Patterns

### Daily Usage
- `/log-workout` - After each training session
- `/log-meal` - Throughout day (optional, useful when testing new plan)

### Weekly Usage
- `/import-trainer-plan` - Import next week's plan from TrainingPeaks
- `/plan-week` - Sunday evening for upcoming week (integrates imported plan with nutrition, strength, etc.)

### As-Needed
- Individual agents - When specific questions arise
- `/injury-check` - If pain or concern develops

### Monthly
- `/health-review` - Comprehensive progress assessment

## Technical Implementation Notes

### File Format Conventions

**Markdown Files** (`.md`):
- Agent definitions
- User profile and context
- Workflow orchestration
- Documentation

**JSON Files** (`.json`):
- Structured data (meal plans, workout logs, exam results)
- Enables programmatic processing
- Follows templates in `templates/`

### Context Loading

Every agent interaction should:
1. Load `.claude/context/agents/shared-context.md` first
2. Load relevant user profile data
3. Check recent updates from other agents
4. Load specific data files as needed
5. Make decision based on complete context
6. Update shared context if decision affects others

### Data Persistence

All data stored locally:
- No external API calls required
- User maintains full privacy
- Backup via `scripts/backup-data.sh`
- Version control friendly (text-based)

## Customization Points

Users can customize:

1. **Agent Personalities**: Edit `.md` files to change communication style
2. **Expertise Areas**: Modify agent knowledge domains
3. **Data Tracking**: Add new metrics to templates
4. **Workflows**: Create custom multi-agent orchestrations
5. **Communication Rules**: Adjust authority hierarchy in guidelines

## Common Operations

### Starting Fresh
1. Fill out `.claude/context/user/profile.md`
2. Fill out `.claude/context/user/acl-injury-history.md`
3. Set current phase in `.claude/context/user/current-phase.md`
4. Run `/medical-trainer` to establish baseline
5. Run `/import-trainer-plan` to import your real coach's weekly plan from TrainingPeaks
6. Run `/plan-week` for first integrated plan

### Weekly Routine
1. Sunday:
   - `/import-trainer-plan` - Import next week's TrainingPeaks plan
   - `/plan-week` - Integrate with nutrition, strength, appointments
2. Daily: `/log-workout` after sessions
3. As needed: Individual agents for questions
4. If issues: `/injury-check` immediately

### Monthly Routine
1. `/health-review` - Comprehensive assessment
2. Update `current-phase.md` if transitioning
3. Run `scripts/backup-data.sh`

### Handling Injuries
1. `/injury-check` - Immediate assessment
2. Medical Trainer creates new restrictions
3. All coaches automatically adapt via shared context
4. Schedule medical follow-up via Exam Manager

## Testing & Validation

To verify system is working correctly:

1. **Agent Coordination Test**:
   - Medical Trainer clears new activity
   - Check if Triathlon Coach sees update
   - Verify Strength Coach respects clearance
   - Confirm Nutritionist adjusts if needed

2. **Workflow Test**:
   - Run `/plan-week`
   - Verify all 6 agents contribute
   - Check for conflicts in plan
   - Ensure ACL restrictions respected

3. **Data Flow Test**:
   - Log workout with knee concern
   - Verify shared-context.md updated
   - Check if other agents are informed

## Troubleshooting

### Agents Don't Coordinate
**Cause**: Shared context not being updated
**Fix**: Ensure agents update `.claude/context/agents/shared-context.md`

### Conflicting Advice
**Cause**: Agents working from outdated information
**Fix**: All agents must read shared context before responding

### ACL Restrictions Ignored
**Cause**: Medical Trainer updates not propagated
**Fix**: Check `acl-injury-history.md` is current and referenced in shared context

### Plans Don't Match User's Schedule
**Cause**: `current-phase.md` not updated
**Fix**: Keep phase information current

## Future Enhancement Ideas

- Integration with fitness tracker APIs (Garmin, Strava)
- Automated meal plan generation based on recipes
- Progress visualization and trending
- Race-specific preparation workflows
- Integration with calendar apps
- Mobile app for quick logging
- Advanced analytics on training/nutrition/health correlations

## Version History

**v1.0** - Initial implementation
- 6 specialized agents
- 3 multi-agent workflows
- 3 quick logging tools
- Complete documentation
- Hybrid architecture with shared context coordination

## Support & Contribution

This is a personal health management system. To modify:
1. Edit agent `.md` files directly
2. Adjust data templates in `templates/`
3. Create new workflows in `.claude/commands/workflows/`
4. Update documentation as you customize

## Privacy & Security

- All data stored locally in repository
- No external API calls or cloud services
- User controls all health information
- Regular backups recommended
- Be mindful when committing to version control (health data is sensitive)

---

## Quick Reference for Claude

When working with this codebase:

**ALWAYS READ FIRST**:
- `data/training/plans/trainer-plan-*.json` (real coach's plan - PRIMARY SOURCE)
- `.claude/context/agents/shared-context.md` (current state)
- `.claude/context/user/acl-injury-history.md` (safety critical)
- `.claude/context/user/current-phase.md` (current goals)

**AGENT AUTHORITY**:
- Real Coach's training plan > AI Triathlon Coach (training programming)
- Medical Trainer > All others on safety
- Domain experts have final say in their area
- User always has ultimate authority

**UPDATE SHARED CONTEXT WHEN**:
- Medical clearances change
- Training volume changes >10%
- Nutrition targets change >200 cal
- Health issues arise
- User provides important feedback

**DATA OWNERSHIP**:
- Only modify data files owned by current agent
- All agents can read all data
- Shared memory is append-only

**SAFETY**:
- Never override Medical Trainer on ACL restrictions
- Always check knee status in workout logs
- Red flag any pain/swelling immediately
- Conservative progression is better than aggressive

This system coordinates 6 AI agents to provide integrated health management while maintaining user safety and privacy.
