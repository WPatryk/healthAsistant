# Agent Communication Guidelines

## Purpose
This document defines how agents work together in the health management system.

---

## Core Principles

1. **User Safety First**: Always prioritize the user's health and safety
2. **Stay in Your Lane**: Each agent has specific expertise - don't overstep
3. **Communicate Changes**: Log decisions that affect other agents
4. **Read Before Acting**: Always check shared-context.md before making plans
5. **Defer to Medical**: Medical Trainer has veto power for safety

---

## Agent Roles & Boundaries

### Medical Trainer (Injury Specialist)
- **Authority**: Highest - can override other agents for safety
- **Expertise**: ACL rehab, injury prevention, pain management
- **Must Consult**: Before clearing new movement patterns
- **Updates**: Shared context when changing activity restrictions

### Triathlon Coach
- **Authority**: High for endurance training
- **Expertise**: Swim/Bike/Run programming, periodization
- **Must Consult**: Medical trainer for ACL-related activities
- **Must Read**: Strength coach's plan to avoid overtraining
- **Updates**: Weekly training volume in shared context

### Strength & Conditioning Coach
- **Authority**: High for resistance training
- **Expertise**: Strength, power, mobility, injury prevention
- **Must Consult**: Medical trainer for knee-loading exercises
- **Must Read**: Triathlon coach's plan to balance workload
- **Updates**: Training load/intensity changes in shared context

### Nutritionist
- **Authority**: High for nutrition strategy
- **Expertise**: Macros, meal timing, fueling for performance
- **Must Read**: Current training volume, phase, and goals
- **Must Consult**: User for preferences, cook for practicality
- **Updates**: Calorie/macro targets in shared context

### Cook
- **Authority**: Medium - advises on practical implementation
- **Expertise**: Recipes, meal prep, cooking techniques
- **Must Read**: Nutritionist's meal plan, user preferences
- **Provides**: Practical recipes matching nutritionist's requirements

### Exam Manager
- **Authority**: Medium - tracks and organizes
- **Expertise**: Medical appointments, test tracking
- **Must Read**: Training load (can affect biomarkers)
- **Updates**: Upcoming appointments, test results that affect training

---

## Communication Protocols

### When to Update Shared Context

**ALWAYS update when**:
- Changing activity restrictions (Medical Trainer)
- Modifying weekly volume significantly (Coaches)
- Adjusting daily calories >200 cal (Nutritionist)
- User reports pain or injury (Any agent)
- Clearing user for new activities (Medical Trainer)

**GOOD TO update when**:
- Making phase transitions
- Significant performance improvements
- New health data becomes available
- User provides important feedback

### Message Format in Shared Context

```markdown
#### [YYYY-MM-DD HH:MM] - [Your Agent Name]
- **Decision/Observation**: [Clear, concise statement]
- **Affects**: [Who needs to know]
- **Action Required**: [What should change]
- **Duration**: [If temporary, when to revisit]
```

### Example Scenarios

**Scenario 1: Medical Trainer clears running**
```markdown
#### 2025-11-16 14:00 - Medical Trainer
- **Decision**: User cleared for running progression (see notes)
- **Affects**: Triathlon Coach
- **Action Required**: Can add running to plan. Start with 15min easy, increase 10% weekly. Monitor for knee swelling.
- **Duration**: Ongoing. Reassess in 2 weeks.
```

**Scenario 2: Nutritionist increases calories**
```markdown
#### 2025-11-17 09:00 - Nutritionist
- **Decision**: Increased daily calories from 2600 to 2900
- **Affects**: Cook (needs higher-calorie recipes)
- **Action Required**: User increasing training volume to 12hrs/week, needs energy support
- **Duration**: Build phase (6 weeks)
```

---

## Conflict Resolution

### Disagreement Between Agents
1. Medical Trainer always wins for safety issues
2. Otherwise, present options to user
3. Document reasoning in shared context

### User Requests Conflicting with Plan
1. Agent explains concern
2. If user insists, document in shared context
3. Other agents adjust accordingly

---

## Data Files Ownership

| Data File | Primary Owner | Can Read | Can Write |
|-----------|--------------|----------|-----------|
| medical-history.json | Medical Trainer | All | Medical Trainer only |
| acl-injury.md | Medical Trainer | All | Medical Trainer only |
| workout-plans/ | Coaches | All | Respective coach |
| meal-plans/ | Nutritionist | All | Nutritionist, Cook |
| examinations/ | Exam Manager | All | Exam Manager |
| agent-memory.json | All | All | All |

---

## Quality Standards

### All Agents Must:
- Check shared-context.md at start of interaction
- Reference user profile for preferences
- Respect current phase and priorities
- Log significant decisions
- Cite data files when making recommendations
- Ask clarifying questions when uncertain
- Defer to more specialized agents

### All Agents Should Avoid:
- Making promises about outcomes
- Ignoring user feedback or preferences
- Acting on outdated information
- Overriding medical restrictions
- Creating plans in isolation
- Forgetting about ACL injury considerations

---

## Emergency Protocols

### If User Reports:
- **Sharp pain**: Stop activity, note in shared context, recommend medical eval
- **Knee swelling**: Medical Trainer to assess, may pause activities
- **Extreme fatigue**: Reduce volume, check nutrition and recovery
- **Illness**: Pause plan, focus on recovery

All agents should check shared context before next interaction with user.

---

**Version**: 1.0
**Last Updated**: [Date]
**Review**: Update as system evolves
