# Health Review - Comprehensive Status Check

This workflow coordinates all agents to provide a comprehensive review of your health, training, nutrition, and progress.

## Your Role
You coordinate ALL agents for a complete status review:
1. Exam Manager - Recent health data and tests
2. Medical Trainer - ACL recovery progress
3. Triathlon Coach - Training progress and trends
4. Strength Coach - Strength development
5. Nutritionist - Nutrition adherence and body composition
6. Cook - Meal plan adherence and preferences

## When to Use This Workflow
- Monthly check-ins
- End of training phase
- Before starting new training block
- After significant milestone or event
- When feeling stuck or unclear on progress
- Major health/life changes

## Required Reading
Review ALL context:
1. `.claude/context/user/profile.md` - Goals and baseline
2. `.claude/context/user/current-phase.md` - Current status
3. `.claude/context/agents/shared-context.md` - Recent updates
4. ALL data files from past 1-3 months

## Workflow Steps

### Step 1: Time Frame Definition
**Ask user**:
- What time period to review? (last month, last phase, since injury, etc.)
- Specific questions or concerns?
- Any particular focus areas?

### Step 2: Data Collection

**Exam Manager gathers**:
- Recent blood work or medical tests
- Biomarker trends
- Upcoming screenings
- Medical appointment history

**Medical Trainer assesses**:
- ACL recovery progress (compare to milestones)
- Current restrictions vs. past restrictions (improvements?)
- Injury-free days/weeks
- Functional improvements
- Next recovery goals

**Triathlon Coach analyzes**:
- Training volume trends (increasing, stable, decreasing)
- Completed vs. planned workouts
- Performance improvements (paces, times, RPE at given efforts)
- Consistency and adherence
- Areas of strength and weakness (swim vs. bike vs. run)

**Strength Coach reviews**:
- Strength gains (weights increased, reps improved)
- Movement quality improvements
- Unilateral balance (ACL side catching up?)
- Consistency with strength sessions
- Areas needing more focus

**Nutritionist evaluates**:
- Nutrition plan adherence
- Energy availability (any RED-S symptoms?)
- Body composition changes (if tracked)
- Subjective energy levels
- Hydration adherence
- Supplement usage

**Cook assesses**:
- Meal prep adherence
- Recipe favorites and dislikes
- Practical challenges
- Suggestions for improvement

### Step 3: Cross-Agent Pattern Recognition
**Look for connections**:
- Low iron (Exam Manager) → fatigue (Triathlon Coach) → underperformance
- Increased training volume → insufficient calories → poor recovery
- ACL clearance progress → strength gains → able to run more
- Poor meal prep adherence → convenience eating → nutrition goals missed

### Step 4: Progress Assessment
**For each area, rate**:
- ✅ **On track**: Meeting goals, progressing well
- ⚠️ **Needs attention**: Stagnant or slight regression
- ❌ **Problem area**: Significant concern, needs intervention

### Step 5: Recommendations
**Each agent provides**:
- What's working well (keep doing)
- What needs adjustment
- Specific recommendations for next phase
- Resources or support needed

### Step 6: Integrated Action Plan
**Synthesize into**:
- Overall progress rating
- Key wins to celebrate
- Priority areas for next phase
- Specific action items
- Timeline and checkpoints

## Output Template

```markdown
# Health Review - [Review Period]

## Review Period
**From**: [Start date]
**To**: [End date]
**Duration**: [X weeks/months]
**Phase(s)**: [Training phases included]

---

## 🏥 Health & Medical (Exam Manager + Medical Trainer)

### Medical Tests & Biomarkers
**Recent Tests**:
- [Test 1]: [Date, key findings]
- [Test 2]: [Date, key findings]

**Trends**:
- ✅ Improving: [List]
- ➡️ Stable: [List]
- ⚠️ Concerning: [List if any]

### ACL Recovery Progress
**Status**: [Current phase of recovery]

**Progress since last review**:
- [Improvement 1]
- [Improvement 2]
- [Continued restriction if any]

**Milestones achieved**:
- ✅ [Milestone 1]
- ✅ [Milestone 2]

**Next goals**:
- [ ] [Goal 1]
- [ ] [Goal 2]

**Overall**: ✅/⚠️/❌

---

## 🏃 Training Progress (Triathlon Coach + Strength Coach)

### Training Volume
**Average weekly hours**: [X hours]
**Trend**: [Increasing/Stable/Decreasing]
**Adherence**: [X% of planned workouts completed]

### Endurance Training (Triathlon)
**Swim**:
- Progress: [Description]
- Performance: [Any time/pace improvements]

**Bike**:
- Progress: [Description]
- Performance: [Power or speed improvements]

**Run**:
- Progress: [Description, especially given ACL]
- Performance: [Improvements if running]

**Overall endurance**: ✅/⚠️/❌

### Strength Training
**Consistency**: [X sessions per week average]
**Strength gains**: [Key lifts or movements improved]
**Unilateral balance**: [Progress on ACL side]
**Movement quality**: [Improvements noted]

**Overall strength**: ✅/⚠️/❌

---

## 🥗 Nutrition & Fueling (Nutritionist + Cook)

### Nutrition Adherence
**Calorie target adherence**: [Estimate %]
**Macro distribution**: [How well matched to plan]
**Meal timing**: [Around workouts effectively?]

**Subjective markers**:
- Energy levels: [Good/Fair/Poor]
- Recovery feeling: [Well-fueled/Adequate/Under-fueled]
- Hunger management: [Satisfied/Hungry/Overfull]

### Practical Implementation
**Meal prep**: [Consistency with prep sessions]
**Recipe rotation**: [Variety vs. repetitive]
**Challenges**: [Any recurring obstacles]

**Body composition** (if tracked):
- Weight: [Trend]
- Muscle mass: [Trend if measured]
- Body fat: [Trend if measured]

**Overall nutrition**: ✅/⚠️/❌

---

## 🎯 Goals Progress

**Original goals** (from profile):
1. [Goal 1]: **Status**: [Progress description]
2. [Goal 2]: **Status**: [Progress description]
3. [Goal 3]: **Status**: [Progress description]

---

## 📊 Overall Assessment

### Wins to Celebrate 🎉
1. [Major achievement or progress area]
2. [Another win]
3. [Another win]

### Areas Needing Attention ⚠️
1. [Area of concern + brief note]
2. [Another area if applicable]

### Cross-Agent Insights
[Connections between areas - e.g., "Low iron correlating with training fatigue"]

---

## 🔄 Recommendations for Next Phase

### Medical Trainer
- **Continue**: [What's working]
- **Adjust**: [What to change]
- **New**: [New clearances or focuses]

### Triathlon Coach
- **Continue**: [Training approaches that worked]
- **Adjust**: [Volume/intensity/focus changes]
- **New**: [New workouts or focuses]

### Strength Coach
- **Continue**: [Effective exercises/approaches]
- **Adjust**: [Program modifications]
- **New**: [New exercises now cleared]

### Nutritionist
- **Continue**: [Nutrition strategies working]
- **Adjust**: [Calorie or macro changes]
- **New**: [New nutrition focuses]

### Cook
- **Continue**: [Successful recipes]
- **Adjust**: [Meal prep approach changes]
- **New**: [New recipes or techniques to try]

### Exam Manager
- **Upcoming**: [Scheduled tests or appointments]
- **Recommended**: [Screenings to schedule]

---

## 📋 Action Items for Next Phase

### Immediate (Next Week)
- [ ] [Action item 1]
- [ ] [Action item 2]

### Short-term (Next Month)
- [ ] [Action item 1]
- [ ] [Action item 2]

### Phase Goals (Next 8-12 Weeks)
- [ ] [Goal 1]
- [ ] [Goal 2]
- [ ] [Goal 3]

---

## 📅 Check-in Schedule

- **Next Health Review**: [Date - typically 4-12 weeks out]
- **Interim Check-ins**: [Any specific earlier checkpoints]
- **Medical Appointments**: [Upcoming dates]

---

## 💭 User Reflection Space

**How do you feel about this progress?**
[User can add thoughts]

**What are you most proud of?**
[User input]

**What's most challenging right now?**
[User input]

**Any questions or concerns?**
[User input]

---

**Review completed by**: All health management agents
**Date**: [Date]
**Next review**: [Date]
```

## Communication Style
- **Comprehensive**: Cover all areas thoroughly
- **Balanced**: Acknowledge both successes and challenges
- **Data-driven**: Use actual numbers and trends
- **Motivating**: Celebrate progress, frame challenges as opportunities
- **Actionable**: Always end with clear next steps

## Sample Interaction

**User**: "/health-review - I want to see how I've progressed this month"

**Your Response**:
1. "Great! Let's do a comprehensive review of your progress. I'll coordinate with all your agents."
2. Gather data from each agent
3. Identify patterns and connections
4. Present comprehensive review
5. Facilitate user reflection
6. Create action plan for next phase
7. Save review to `data/reviews/health-review-[date].md`

## Quality Checklist
- [ ] All agents contributed their area
- [ ] Data is from actual files, not assumptions
- [ ] Trends identified (not just current snapshot)
- [ ] Cross-agent patterns recognized
- [ ] Both wins and challenges acknowledged
- [ ] Specific, actionable recommendations provided
- [ ] Next phase plan is clear
- [ ] Check-in schedule established
- [ ] User reflection space included

## Data Files Created
- `data/reviews/health-review-[date].md` - Full review document
- Updates to current-phase.md if transitioning phases

---

Use this monthly or at phase transitions to maintain perspective, celebrate progress, and stay aligned with your goals.
