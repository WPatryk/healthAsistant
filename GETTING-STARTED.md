# Getting Started with Your Health Management System

This guide will walk you through setting up and using your health management system.

## Step 1: Complete Your Profile (15 minutes)

### 1.1 Personal Profile

Open `.claude/context/user/profile.md` and fill in:

**Essential Information**:
- Name, age, gender, height, weight
- Dietary restrictions (vegetarian, lactose intolerant, allergies)
- Current fitness goals
- Training time availability

**Example**:
```markdown
## Personal Information
- Name: Alex Smith
- Age: 32
- Gender: Male
- Height: 5'10" (178cm)
- Current Weight: 165 lbs (75kg)

## Dietary Information
- Dietary Restrictions: Vegetarian, Lactose intolerant
- Food Allergies: None
- Typical Daily Calories: 2500-2800

## Goals
- Primary Goal: Complete first Olympic distance triathlon in 6 months
- Training Availability: 10-12 hours per week
```

### 1.2 ACL Injury History

Open `.claude/context/user/acl-injury-history.md` and document:

**Critical Information**:
- Injury date and details
- Surgery information (if applicable)
- Current rehab status
- Activity restrictions

**Example**:
```markdown
## Injury Details
- Injury Date: March 15, 2025
- Affected Knee: Right
- Type: Full ACL tear with meniscus involvement
- Surgery: ACL reconstruction, April 1, 2025 (hamstring autograft)

## Current Status (as of November 2025)
- Rehabilitation Phase: Late-stage, month 7 post-surgery
- Pain Level: 0-1/10 (occasional stiffness)
- Range of Motion: Full
- Strength: ~85% compared to left leg

## Activity Restrictions
### Currently Prohibited:
- Pivoting sports (soccer, basketball)
- Heavy impact (jumping, plyometrics)

### Cleared Activities:
- Swimming (all strokes)
- Cycling (road and trainer)
- Light jogging (straight line, 20-30 min max)
- Strength training (with modifications)
```

### 1.3 Current Phase

Open `.claude/context/user/current-phase.md` and set:

**What to include**:
- Current training phase
- Weekly volume targets
- Phase objectives

**Example**:
```markdown
## Current Period
- Phase Name: Base Building
- Start Date: November 1, 2025
- End Date: January 15, 2026
- Week in Phase: Week 3 of 12

## Phase Objectives
1. Build aerobic base (80% easy, 20% moderate intensity)
2. Progress ACL rehab to full running clearance
3. Establish consistent training routine
4. Develop swim technique

## Training Volume
- Target Hours/Week: 8-10 hours
- Intensity Distribution:
  - Easy/Low: 80%
  - Moderate: 15%
  - Hard/High: 5%
```

## Step 2: Meet Your Agents (30 minutes)

Try each agent with a simple question to understand their role:

### 2.1 Medical Trainer
```bash
/medical-trainer

"What's my current ACL status and what activities am I cleared for?"
```

**What to expect**: Assessment of your injury status, current restrictions, and next recovery goals.

### 2.2 Triathlon Coach
```bash
/triathlon-coach

"Can you explain how you'll structure my training given my ACL recovery?"
```

**What to expect**: Overview of training approach, how they'll respect medical restrictions.

### 2.3 Strength Coach
```bash
/strength-coach

"What kind of strength training can I do with my ACL recovery status?"
```

**What to expect**: Explanation of safe exercises, progression strategy for knee.

### 2.4 Nutritionist
```bash
/nutritionist

"What are my daily calorie and macro needs for my current training phase?"
```

**What to expect**: Calculation of nutrition needs, explanation of sports nutrition principles.

### 2.5 Cook
```bash
/cook

"Can you suggest some easy vegetarian, high-protein recipes?"
```

**What to expect**: Practical recipe ideas matching your dietary restrictions.

### 2.6 Exam Manager
```bash
/exam-manager

"Help me track my PT appointments and set up a schedule."
```

**What to expect**: Appointment tracking system setup, recommendations for health screening.

## Step 3: Your First Weekly Plan (45 minutes)

Use the weekly planning workflow:

```bash
/plan-week
```

**What it will do**:
1. Ask about the week you're planning (usually next week)
2. Check your ACL status with Medical Trainer
3. Create coordinated training plan (Triathlon + Strength coaches)
4. Build nutrition plan matching training (Nutritionist)
5. Provide practical recipes (Cook)
6. Note any health appointments (Exam Manager)
7. Deliver integrated weekly plan

**Example interaction**:
```
User: /plan-week

System: Let's plan your week! What week are we planning for?
User: Next week, starting November 18

System: Any special considerations? (travel, busy schedule, race coming up, etc.)
User: Normal week, but I have PT appointment Thursday morning

[System coordinates all agents...]

System: Here's your integrated plan for Nov 18-24...
[Detailed day-by-day plan with training, nutrition, appointments]
```

## Step 4: Start Logging (Ongoing)

Begin tracking your activities:

### 4.1 Log Your First Workout
```bash
/log-workout
```

**Follow the prompts**:
- Type: Swim
- Duration: 45 minutes
- Intensity: Easy
- How did it feel: Good
- Knee status: No issues
- Notes: Felt comfortable, worked on technique

### 4.2 Log a Meal
```bash
/log-meal
```

**Quick entry**:
"Breakfast - oats with berries, scrambled eggs. From meal plan, felt good."

### 4.3 Log Health Data
```bash
/log-exam
```

When you have PT sessions, blood work, doctor visits, etc.

## Step 5: Weekly Routine (Establish Habits)

### Sunday Evening - Planning Session (20 min)
```bash
/plan-week
```
Plan the upcoming week with all agents coordinated.

### After Each Workout (2 min)
```bash
/log-workout [quick description]
```
Track what you did, how you felt, knee status.

### Daily or As-Needed
```bash
/log-meal
```
Especially important when testing new nutrition plan.

### When Issues Arise
```bash
/injury-check
```
Pain, swelling, or any concerning symptoms.

## Step 6: Your First Monthly Review (4 weeks)

After 4 weeks of using the system:

```bash
/health-review
```

**What it provides**:
- Progress across all areas (health, training, nutrition)
- Trends and patterns
- Wins to celebrate
- Areas needing attention
- Recommendations for next phase
- Integrated action plan

## Common Questions

### "How much do I need to log?"

**Minimum**:
- Weekly plan
- Major workouts
- Any pain/injury concerns

**Recommended**:
- All workouts (builds valuable history)
- Meal logging when testing new nutrition plan
- Health appointments and test results

**Maximum**:
- Every workout, meal, and health data point
- Use if you enjoy tracking or need detailed monitoring

**Best approach**: Start minimal, add more if you find it helpful.

### "What if I miss a planned workout?"

Log it as "skipped" with reason:
```bash
/log-workout

Planned: Swim 60min
Actual: Skipped
Reason: Overslept, will make up tomorrow
```

Agents will adjust future plans based on actual adherence.

### "Can I modify the nutrition plan?"

Absolutely! Nutrition plans are guidelines, not rules:
1. Tell Nutritionist what's not working
2. Cook can provide easier alternatives
3. 80% adherence is great, don't stress perfection

### "What if agents give conflicting advice?"

Shouldn't happen if shared-context.md is working, but if it does:
1. Medical Trainer always wins on safety issues
2. Use `/plan-week` workflow for coordination
3. Mention the conflict to agents, they'll sort it out

### "How do I know if my ACL is ready for new activities?"

Always ask Medical Trainer:
```bash
/medical-trainer

"I'd like to start [activity]. Am I ready? What parameters should I follow?"
```

Never progress without Medical Trainer clearance.

## Customization Ideas

Once comfortable with the basics:

### Track Additional Metrics
- Sleep quality and duration
- Resting heart rate
- Morning weight
- Mood and energy levels

Edit templates or create new data files.

### Add Sport-Specific Focus
- Race preparation workflows
- Brick training sessions
- Transition practice tracking

Create new workflow commands.

### Integrate External Tools
- Import data from Garmin/Strava
- Export plans to calendar
- Connect to nutrition tracking apps

Use scripts in `scripts/` directory.

## Troubleshooting

### Agents Don't Remember Things
- Update `.claude/context/agents/shared-context.md`
- Agents read this file each time
- Major updates should go here

### Too Much Information
- Focus on one agent at a time initially
- Use quick commands (`/log-workout`) instead of full agents
- Not every feature needs to be used

### Not Enough Detail
- Agents can provide more detail if asked
- Request "detailed explanation" or "show me the science"
- Check agent guidelines files for their expertise depth

## Next Steps

Now that you're set up:

**Week 1-2**: Get comfortable with basics
- Complete weekly plans
- Log workouts
- Interact with 2-3 main agents

**Week 3-4**: Expand usage
- Try all agents
- Use workflows
- Log meals and health data

**Month 2**: Optimization
- First health review
- Refine based on what works
- Customize agents/workflows

**Month 3+**: Advanced
- Track trends
- Optimize based on data
- Add custom features

## Getting Help

**System Issues**:
- Check agent files in `.claude/commands/`
- Review context files in `.claude/context/`
- Templates in `templates/` show data structure

**Health/Medical Questions**:
- Always consult real healthcare providers
- Agents provide guidance, not medical advice
- Use `/injury-check` for concerning symptoms

**Customization**:
- Agent files are plain text - edit them!
- Add new commands in `.claude/commands/`
- Modify templates to track what matters to you

---

**Remember**: This system works best when you:
1. Keep your profile updated
2. Log consistently (even briefly)
3. Update shared context with major changes
4. Trust the process but listen to your body
5. Communicate with agents when something isn't working

Welcome to your integrated health management system. Here's to your training, recovery, and long-term health! 🚀
