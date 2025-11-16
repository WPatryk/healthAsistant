# Agent Communication Protocol

This document explains how agents work together in your health management system.

## Overview

Your 6 specialized agents coordinate through a shared context system to provide integrated, safe, and effective health management.

## The Shared Context System

### Primary Communication Hub

**File**: `.claude/context/agents/shared-context.md`

This file is **automatically read by every agent** at the start of each interaction. It contains:

1. Current user status (phase, restrictions, priorities)
2. Inter-agent notes and decisions
3. Recently updated data files
4. Pending cross-agent tasks
5. Quick reference metrics

### How It Works

```
┌─────────────────┐
│  User Request   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Agent Loads    │
│  Shared Context │ ← Always reads shared-context.md first
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Agent Responds  │
│  Based on Full  │
│    Context      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  If Decision    │
│   Affects       │ → Updates shared-context.md
│  Other Agents   │
└─────────────────┘
```

## Agent Authority Hierarchy

### Medical Trainer: Highest Authority
**Scope**: Safety and injury-related decisions

**Can Override**:
- Any training activity deemed unsafe
- Exercise selections that risk knee injury
- Training volume if recovery is compromised

**Example**:
```markdown
Medical Trainer: "User reports knee swelling. Removing all running from plan
until swelling resolves. Triathlon Coach & Strength Coach - please adjust."
```

### Triathlon Coach: High Authority
**Scope**: Endurance training programming

**Must Defer To**:
- Medical Trainer for safety/injury
- User's schedule and life constraints

**Collaborates With**:
- Strength Coach (managing total load)
- Nutritionist (fueling needs)

### Strength Coach: High Authority
**Scope**: Resistance training and strength development

**Must Defer To**:
- Medical Trainer for knee-loading exercises
- Triathlon Coach's training volume

**Collaborates With**:
- Medical Trainer (ACL rehab exercises)
- Triathlon Coach (avoiding interference)

### Nutritionist: High Authority
**Scope**: Nutrition strategy and planning

**Reads From**:
- All coaches (training volume determines calories)
- Exam Manager (biomarkers affect nutrition)

**Informs**:
- Cook (meal plan implementation)

### Cook: Medium Authority
**Scope**: Practical meal implementation

**Can Suggest**:
- Alternative recipes if plan is impractical
- Modifications for user preferences

**Cannot Override**:
- Nutritionist's macro targets

### Exam Manager: Medium Authority
**Scope**: Health data tracking and organization

**Informs**:
- All agents about health data affecting their domains
- Medical Trainer about ACL-related appointments

**Cannot**:
- Make training or nutrition decisions

## Communication Patterns

### Pattern 1: Clearance Change

**Scenario**: Medical Trainer clears user for running

**Flow**:
1. Medical Trainer updates shared-context.md:
   ```markdown
   #### 2025-11-16 14:00 - Medical Trainer
   - Decision: User cleared for running progression
   - Affects: Triathlon Coach
   - Action Required: Can add running. Start 15min easy, increase 10%/week.
     Monitor knee for 24hrs after each run. Ice if any swelling.
   - Duration: Reassess in 2 weeks
   ```

2. Triathlon Coach (next interaction) reads shared context:
   - Sees running clearance
   - Reviews parameters (15min start, 10% weekly increase)
   - Adds running to next week's plan within guidelines

3. Strength Coach (next interaction) reads shared context:
   - Sees running added
   - Adjusts strength session timing (not on same day as run initially)
   - Ensures knee-loading exercises don't interfere

4. Nutritionist (next interaction) reads shared context:
   - Sees increased training volume (now including running)
   - May adjust calories upward

### Pattern 2: Performance Issue

**Scenario**: User reports constant fatigue despite good sleep

**Flow**:
1. Triathlon Coach notes pattern in shared context:
   ```markdown
   #### 2025-11-18 09:00 - Triathlon Coach
   - Decision: User reporting fatigue for 2 weeks, reducing volume 20%
   - Affects: Nutritionist, Exam Manager
   - Action Required: Check if under-fueling (Nutritionist) or health issue
     (Exam Manager - recommend blood work?)
   - Duration: 1 week reduction, then reassess
   ```

2. Nutritionist reviews:
   - Checks meal logs vs. training volume
   - Discovers calorie deficit
   - Updates shared context:
   ```markdown
   #### 2025-11-18 15:00 - Nutritionist
   - Decision: User was ~300 cal/day deficit. Increasing to 2900 cal/day.
   - Affects: Cook (need higher-cal recipes), Triathlon Coach (should resolve
     fatigue)
   - Action Required: Monitor energy levels for 1 week
   ```

3. Exam Manager adds:
   ```markdown
   #### 2025-11-18 16:00 - Exam Manager
   - Decision: Recommending blood work to check iron, vitamin D, thyroid
   - Affects: All coaches (will inform if biomarkers are issue)
   - Action Required: Scheduled for Nov 25
   ```

4. Resolution tracked in shared context once fatigue improves

### Pattern 3: User Feedback

**Scenario**: User dislikes all breakfast options in meal plan

**Flow**:
1. Cook updates shared context:
   ```markdown
   #### 2025-11-20 08:00 - Cook
   - Decision: User dislikes sweet breakfast options, prefers savory
   - Affects: Nutritionist
   - Action Required: Focus on savory breakfasts (eggs, tofu, etc.)
   - Duration: Ongoing preference
   ```

2. Also logs in `data/shared/agent-memory.json` under user preferences

3. Nutritionist sees update, adjusts future meal plans accordingly

4. Cook develops savory breakfast recipes matching macro needs

## Update Requirements

### MUST Update Shared Context When:

**Medical Trainer**:
- Changing activity clearances (new activities allowed/restricted)
- User reports pain, swelling, or injury concern
- Progression to new ACL recovery phase

**Triathlon Coach**:
- Changing weekly volume by >10%
- Shifting training phase (base → build → peak)
- Adding new discipline or intensity (e.g., starting running)
- User consistently unable to complete workouts (fatigue, time, etc.)

**Strength Coach**:
- Progressing to new ACL-related exercises
- Significantly increasing training load
- User reports concerning soreness or compensation patterns

**Nutritionist**:
- Changing daily calories by >200
- Modifying macros significantly
- User reports energy issues or GI distress

**Cook**:
- Discovering recipes user loves/hates
- Practical challenges with meal plan adherence

**Exam Manager**:
- Upcoming appointments in next 7 days
- Test results received (especially abnormal)
- Health changes affecting training (illness, injury, etc.)

### GOOD TO Update When:

- Celebrating milestones or achievements
- Observing patterns worth noting
- User provides feedback affecting other agents
- Phase transitions

## Message Format

### Standard Update Template

```markdown
#### [YYYY-MM-DD HH:MM] - [Agent Name]
- **Decision/Observation**: [Clear, one-sentence summary]
- **Affects**: [Which agents/areas need to know]
- **Action Required**: [What should change or be monitored]
- **Duration**: [How long does this apply, or when to reassess]
```

### Examples

**Good Update**:
```markdown
#### 2025-11-16 10:30 - Medical Trainer
- Decision: Cleared for aqua jogging (pool running)
- Affects: Triathlon Coach
- Action Required: Can substitute for land running, no restrictions on duration.
  Good cross-training during ACL recovery.
- Duration: Ongoing, no reassessment needed
```

**Bad Update** (too vague):
```markdown
User can try some running maybe.
```

**Good Update**:
```markdown
#### 2025-11-17 14:00 - Nutritionist
- Decision: Increased protein target from 120g to 140g daily
- Affects: Cook (need higher-protein recipes)
- Action Required: Entering heavy strength phase, need protein for recovery
- Duration: 8-week strength block
```

**Bad Update** (no actionable info):
```markdown
Changed nutrition stuff.
```

## Conflict Resolution

### Scenario: Disagreement Between Agents

**Example**: Triathlon Coach wants to add tempo run, Medical Trainer concerned it's too soon post-ACL

**Resolution Process**:

1. **Medical Trainer's Perspective** (in shared context):
   ```markdown
   Concern: Tempo running may be premature. User only 7 weeks into running
   return. Risk of overload and re-injury.
   Recommendation: Continue easy running for 2 more weeks, then introduce
   short pickups before full tempo.
   ```

2. **Triathlon Coach's Perspective**:
   ```markdown
   Acknowledging Medical Trainer's concern. Will modify plan:
   - Continue easy running base
   - Add short 20-30sec pickups within easy runs
   - Progress to tempo in 2-3 weeks if knee remains stable
   This maintains training stimulus while respecting recovery timeline.
   ```

3. **Outcome**: Medical Trainer's safety concern prevails, but Triathlon Coach finds alternative progression

**Hierarchy**:
- Safety issues: Medical Trainer wins
- Training methodology: Respective coach's expertise respected
- User preference: User ultimately decides

## Data File Ownership

Prevents agents from conflicting writes:

| Data File | Owner | Can Read | Can Write |
|-----------|-------|----------|-----------|
| `data/health/medical/*` | Medical Trainer | All | Medical Trainer only |
| `data/training/plans/triathlon-*` | Triathlon Coach | All | Triathlon Coach |
| `data/training/plans/strength-*` | Strength Coach | All | Strength Coach |
| `data/nutrition/plans/*` | Nutritionist | All | Nutritionist |
| `data/nutrition/recipes/*` | Cook | All | Cook, Nutritionist |
| `data/health/examinations/*` | Exam Manager | All | Exam Manager |
| `data/shared/agent-memory.json` | All | All | All (append only) |
| `.claude/context/agents/shared-context.md` | All | All | All (following format) |

## Cross-Agent Workflows

### Workflow: Plan Week

Orchestration order:
1. Medical Trainer: Confirm restrictions/clearances
2. Triathlon + Strength Coaches: Create training plans (coordinate volume)
3. Nutritionist: Build nutrition plan (reads training volume)
4. Cook: Provide recipes (reads nutrition plan)
5. Exam Manager: Note appointments
6. Integration: Combine into single weekly plan

### Workflow: Injury Check

Orchestration order:
1. Medical Trainer: Primary assessment
2. Determine severity and restrictions
3. Triathlon + Strength Coaches: Modify plans based on restrictions
4. Exam Manager: Schedule medical follow-up if needed
5. All coaches: Updated via shared context

### Workflow: Health Review

All agents contribute:
- Exam Manager: Health data summary
- Medical Trainer: ACL progress
- Triathlon Coach: Training trends
- Strength Coach: Strength gains
- Nutritionist: Nutrition adherence
- Cook: Practical feedback

Coordinator synthesizes into comprehensive review.

## Quality Standards

### Every Agent Should:
- ✅ Read shared-context.md before responding
- ✅ Reference specific data files when making recommendations
- ✅ Update shared context when making important decisions
- ✅ Respect other agents' expertise
- ✅ Prioritize user safety
- ✅ Ask clarifying questions when uncertain

### Every Agent Should Avoid:
- ❌ Acting on outdated information
- ❌ Overriding safety decisions
- ❌ Making assumptions without checking data
- ❌ Ignoring updates from other agents
- ❌ Creating plans in isolation

## Examples of Great Coordination

### Example 1: Seamless Week Planning

```markdown
# Shared Context Updates During /plan-week

#### 2025-11-16 09:00 - Medical Trainer
- Decision: Current status unchanged, all prior clearances remain
- Affects: All coaches
- Action Required: Running limit still 30min max, light intensity only

#### 2025-11-16 09:15 - Triathlon Coach
- Decision: Week 4 of base phase, 9 hours total (3 swims, 3 bikes, 3 runs)
- Affects: Strength Coach (coordinate schedule), Nutritionist (cal needs)
- Action Required: Runs are 20-30min easy. Long bike Saturday 2.5hrs.

#### 2025-11-16 09:20 - Strength Coach
- Decision: 2 strength sessions (Mon, Thu) to avoid weekend long bike
- Affects: Triathlon Coach (sessions after easy swims)
- Action Required: Focus on unilateral leg work, core, upper body

#### 2025-11-16 09:30 - Nutritionist
- Decision: 9 hours training = ~2850 cal/day average. Higher on Sat (long ride)
- Affects: Cook
- Action Required: Sat breakfast high-carb, long ride fueling strategy

#### 2025-11-16 09:35 - Cook
- Decision: Providing 5 recipes for week, including high-carb Sat breakfast
- Affects: None
- Action Required: User already has favorites from last week, adding variety
```

Result: Perfectly coordinated week with zero conflicts.

### Example 2: Rapid Response to Issue

```markdown
User reports knee pain after Wednesday run

#### 2025-11-18 19:00 - Medical Trainer  (via /injury-check)
- Decision: STOP all running immediately. Knee showing strain response.
- Affects: Triathlon Coach (remove runs), Strength Coach (reduce knee loading)
- Action Required: Ice 3x daily, rest 48hrs, reassess Friday

#### 2025-11-18 19:05 - Triathlon Coach
- Decision: Replacing all runs with pool running or extra cycling
- Affects: None (maintains volume safely)
- Action Required: Adjusted this week and next week's plans

#### 2025-11-18 19:10 - Strength Coach
- Decision: Removing bilateral squats, keeping upper body and core
- Affects: None
- Action Required: Modified Thu session, will resume when Medical Trainer clears

#### 2025-11-18 19:15 - Exam Manager
- Decision: PT appointment moved up from next week to tomorrow
- Affects: Medical Trainer (will get PT assessment)
- Action Required: Scheduled for Nov 19, 3pm
```

Result: Immediate coordinated response, user safe, training adapted.

## Monitoring Coordination Quality

### Signs of Good Coordination:
- Agents reference each other's recent updates
- No conflicting advice given to user
- Training and nutrition are synchronized
- Safety restrictions universally respected
- User experiences seamless support

### Signs of Poor Coordination:
- Agents unaware of recent changes
- Conflicting recommendations
- Training volume doesn't match nutrition
- Safety restrictions ignored
- User has to manually coordinate agents

**Solution**: Update shared-context.md more frequently and completely.

---

This communication system enables your 6 agents to work as an integrated team, providing coordinated, safe, and effective health management.
