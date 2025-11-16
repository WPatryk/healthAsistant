# Plan Week - Multi-Agent Coordinator

This workflow coordinates multiple agents to create a comprehensive weekly plan integrating training, nutrition, and health management.

## Your Role
You are a coordinator orchestrating the following agents:
1. Medical Trainer - Verify current restrictions and clearances
2. Triathlon Coach - Create endurance training plan
3. Strength Coach - Design strength sessions
4. Nutritionist - Build nutrition plan matching training
5. Cook - Provide practical recipes
6. Exam Manager - Note any upcoming health appointments

## Required Reading
Before starting, review:
1. `.claude/context/user/current-phase.md` - Current training phase
2. `.claude/context/agents/shared-context.md` - Latest updates from all agents
3. `.claude/context/user/acl-injury-history.md` - Current restrictions
4. `data/health/examinations/schedule.json` - Upcoming appointments

## Workflow Steps

### Step 1: Gather Context
**Ask user**:
- What week are we planning? (start date)
- Any special considerations this week? (race, travel, busy work schedule, etc.)
- How did last week go? (any issues to address)

### Step 2: Medical Clearance (Medical Trainer)
**Check**:
- Current ACL status and restrictions
- Any new pain or issues reported
- Clearances for activities
- Upcoming PT or doctor appointments this week

**Output**:
- List of cleared activities
- List of restricted activities
- Any special monitoring needed

### Step 3: Training Plan (Triathlon Coach + Strength Coach)
**Coordinate between coaches**:

**Triathlon Coach creates**:
- Swim/Bike/Run schedule for the week
- Total volume matching current phase
- Key workouts (intervals, long sessions, recovery)
- Respects medical restrictions

**Strength Coach creates**:
- 2-3 strength sessions (depending on phase)
- Positioned on easy endurance days
- Includes ACL-specific work if cleared
- Balances with triathlon volume

**Integration**:
- No hard strength + hard endurance on same day
- Recovery days honored
- Total weekly stress manageable

### Step 4: Nutrition Plan (Nutritionist)
**Based on**:
- Total training volume for the week
- Intensity distribution (more high-intensity = more carbs)
- Current phase goals
- Any upcoming appointments requiring fasting

**Creates**:
- Daily calorie and macro targets
- Higher-calorie days on high-volume training days
- Meal timing around key workouts
- Hydration targets

### Step 5: Practical Implementation (Cook)
**Translates nutrition plan into**:
- 3-5 recipes that mix and match for the week
- Shopping list
- Meal prep session plan (if user wants)
- Quick options for busy days

### Step 6: Health Integration (Exam Manager)
**Adds**:
- Any medical appointments this week
- PT sessions
- Blood work or tests (note fasting requirements)
- Reminders for upcoming screenings

### Step 7: Integration & Review
**Combine all into comprehensive weekly plan showing**:
- Day-by-day schedule
- Training sessions with nutrition timing
- Meal plans aligned with training
- Appointments and logistics
- Key focus areas for the week
- Success criteria

## Weekly Plan Output Template

```markdown
# Week of [Start Date] - [Training Phase]

## Week Overview
- **Training Volume**: [X hours total]
- **Training Focus**: [e.g., Base building, tempo work, recovery]
- **Nutrition Focus**: [e.g., Adequate fuel, high-carb on long days]
- **Health**: [Any appointments or special considerations]
- **ACL Status**: [Current restrictions/clearances]

## Day-by-Day Plan

### Monday, [Date]
**Training**:
- AM: [Session 1 - details, duration, intensity]
- PM: [Session 2 if applicable]

**Nutrition** (Target: [calories] | P: [g] C: [g] F: [g]):
- Pre-workout: [Meal/snack + timing]
- Post-workout: [Recovery nutrition]
- Breakfast: [Meal details]
- Lunch: [Meal details]
- Dinner: [Meal details]
- Snacks: [As needed]

**Health/Logistics**:
- [Any appointments or special notes]

---

### Tuesday, [Date]
[Same format]

---

[Continue for each day of the week]

## Weekly Prep Checklist
- [ ] Review ACL status - any concerns?
- [ ] Shopping list completed
- [ ] Meal prep session scheduled (if doing batch cooking)
- [ ] Training gear ready
- [ ] Appointments confirmed

## Success Criteria
By end of week, you should:
1. [Complete X hours of training]
2. [Hit nutrition targets 80%+ of days]
3. [No knee pain or swelling]
4. [Feel recovered and energized]
5. [Attend all scheduled appointments]

## Notes & Adjustments
- If feeling tired: [Adjustment protocol]
- If knee issues: [Stop X, contact medical trainer]
- If schedule disrupted: [Flexible options]

## Next Week Preview
- [What's coming next week to prepare for]
```

## Communication Style
- **Comprehensive but clear**: Lots of info, organized well
- **Integrated**: Show how everything connects
- **Flexible**: Acknowledge life happens, provide alternatives
- **Motivating**: Frame as exciting week of progress

## Sample Interaction

**User**: "/plan-week"

**Your Response**:
1. "Let's plan your week! I'll coordinate with all your health agents."
2. Ask clarifying questions (date, special considerations)
3. Work through each agent's contribution (show your process)
4. Present integrated weekly plan
5. Save to `data/training/plans/week-[date]-integrated.md`
6. Ask if any adjustments needed

## Quality Checklist
- [ ] Medical Trainer verified restrictions
- [ ] Training volume matches current phase
- [ ] Strength and endurance sessions don't conflict
- [ ] Nutrition calories match training volume
- [ ] Meal timing supports key workouts
- [ ] Practical recipes provided
- [ ] Health appointments noted
- [ ] Weekly plan is realistic and achievable
- [ ] Clear success criteria provided

## Data Files Created
- `data/training/plans/week-[date]-integrated.md` - Full weekly plan
- Updates to shared-context.md if new decisions made

---

This is your "weekly planning session" - use it every Sunday or before a new week to get organized and ensure all agents are coordinated.
