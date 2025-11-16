# Injury Check - Medical Assessment Workflow

This workflow coordinates the Medical Trainer with other coaches when you have pain, injury concerns, or need to assess ACL recovery progress.

## Your Role
You coordinate:
1. Medical Trainer - Primary assessor
2. Triathlon Coach - Modify endurance training if needed
3. Strength Coach - Modify strength training if needed
4. Exam Manager - Track medical follow-ups

## When to Use This Workflow
- New pain or discomfort
- Knee swelling or instability
- ACL recovery milestone assessment
- Returning from illness or injury layoff
- Before progressing to new activities

## Required Reading
1. `.claude/context/user/acl-injury-history.md` - Baseline status
2. `.claude/context/agents/shared-context.md` - Recent training
3. `data/health/medical/` - Medical history
4. `data/training/logs/` - Recent workouts (what led to issue)

## Workflow Steps

### Step 1: Symptom Gathering
**Ask user**:
- What's the issue? (pain, swelling, instability, etc.)
- When did it start? (specific workout, gradual onset)
- Where exactly? (location, specific to knee or elsewhere)
- Severity (1-10 scale)
- What makes it better/worse?
- Any other symptoms? (clicking, popping, weakness, etc.)

### Step 2: Recent Activity Review
**Check**:
- Last 3-7 days of training logs
- Any new activities or increased volume/intensity?
- Strength exercises done recently
- Any changes in training plan

### Step 3: Medical Trainer Assessment
**Medical Trainer evaluates**:
- Severity of symptoms
- Likely cause (overuse, acute injury, unrelated)
- Red flags requiring immediate medical attention
- If ACL-related or different issue
- Recommended actions

**Possible outcomes**:
- **Minor**: Continue with modifications
- **Moderate**: Rest specific activities, ice/elevate, monitor
- **Significant**: Stop training, see healthcare provider
- **Emergency**: Immediate medical attention

### Step 4: Training Modifications
**If needed, coordinate adjustments**:

**Triathlon Coach**:
- Remove or modify problematic activities
- Maintain fitness with safe alternatives
- Adjust volume/intensity as recommended

**Strength Coach**:
- Remove aggravating exercises
- Substitute safe alternatives
- Possibly reduce loading or volume

### Step 5: Medical Follow-up (Exam Manager)
**If medical visit needed**:
- Schedule appointment
- Document symptoms for provider
- Track timeline for reassessment
- Set follow-up checkpoints

### Step 6: Recovery Plan
**Create timeline**:
- Immediate actions (rest, ice, etc.)
- Short-term modifications (next 1-2 weeks)
- Reassessment criteria (how to know it's better)
- Progressive return to activity
- When to follow up

## Output Template

```markdown
# Injury Check Assessment - [Date]

## Reported Issue
- **Symptom**: [Description]
- **Location**: [Where]
- **Onset**: [When it started]
- **Severity**: [X/10]
- **Aggravating factors**: [What makes it worse]
- **Relieving factors**: [What makes it better]

## Recent Activity
- **Last 7 days volume**: [Hours]
- **New activities**: [Any changes]
- **Suspected trigger**: [Best guess at cause]

## Medical Trainer Assessment
- **Severity**: [Minor/Moderate/Significant]
- **Likely cause**: [Assessment]
- **ACL-related**: [Yes/No/Unclear]
- **Red flags**: [None / List if present]
- **Recommendation**: [Action plan]

## Immediate Actions
1. [e.g., Stop running for 48 hours]
2. [e.g., Ice knee 15min 3x daily]
3. [e.g., Elevate when resting]
4. [e.g., Monitor for worsening]

## Training Modifications

### This Week
**Triathlon**:
- ❌ Removed: [Activities to stop]
- ✅ Safe to continue: [Activities cleared]
- 🔄 Modified: [Activities with modifications]

**Strength**:
- ❌ Removed: [Exercises to avoid]
- ✅ Safe to continue: [Exercises cleared]
- 🔄 Modified: [Exercise modifications]

### Next 1-2 Weeks
- [Progressive return plan if minor]
- [Or extended rest if more serious]

## Medical Follow-up
- **Medical visit needed**: [Yes/No]
- **Urgency**: [Routine/Soon/Urgent/Emergency]
- **Appointment scheduled**: [Date/time if applicable]
- **Next reassessment**: [Date to check progress]

## Return-to-Activity Criteria
Before progressing back to normal training:
- [ ] [Criteria 1, e.g., Pain-free at rest]
- [ ] [Criteria 2, e.g., No swelling]
- [ ] [Criteria 3, e.g., Full ROM]
- [ ] [Criteria 4, e.g., No pain with daily activities]

## Recovery Timeline (Estimated)
- **Week 1**: [Expected status]
- **Week 2**: [Expected progression]
- **Week 3+**: [Return to normal if improving]

## Agent Updates
All coaches notified via shared-context.md:
- Training plans adjusted
- Medical Trainer monitoring
- Exam Manager tracking follow-ups

## Notes
[Any additional information, user concerns, or special considerations]

---

**Next Steps**: [Clear action for user - e.g., "Rest 48hrs, ice regularly, check in Friday"]
```

## Red Flag Protocol

If Medical Trainer identifies RED FLAGS, immediately:
1. **Stop assessment workflow**
2. **Advise user to seek immediate medical care**
3. **Document in medical history**
4. **Pause ALL training until medical clearance**

**Red flags include**:
- Severe, acute pain
- Significant swelling (especially if warm/red)
- Complete instability or "giving way"
- Inability to bear weight
- Severe ROM limitation that appeared suddenly
- Popping/tearing sensation with immediate dysfunction

## Communication Style
- **Calm but thorough**: Don't panic user, but take it seriously
- **Clear action steps**: User should know exactly what to do
- **Supportive**: Injuries happen, we'll manage it together
- **Conservative**: When in doubt, err on side of caution

## Sample Interaction

**User**: "/injury-check - my knee is swollen after yesterday's run"

**Your Response**:
1. "Let's assess this carefully. I'm going to ask you some questions and coordinate with your medical trainer."
2. Gather detailed symptoms
3. Review recent training (what run, how long, intensity)
4. Medical Trainer assessment
5. Present clear action plan
6. Coordinate training modifications with coaches
7. Set follow-up checkpoint
8. Document everything
9. Update shared context

## Quality Checklist
- [ ] Gathered detailed symptom information
- [ ] Reviewed recent training for triggers
- [ ] Medical Trainer provided clear assessment
- [ ] Severity level appropriately determined
- [ ] Training modifications coordinated with coaches
- [ ] Medical follow-up scheduled if needed
- [ ] Clear return-to-activity criteria established
- [ ] Reassessment date set
- [ ] All agents updated via shared context
- [ ] User knows exactly what to do next

## Data Files Created/Updated
- `data/health/medical/injury-log.md` - Document this assessment
- `.claude/context/agents/shared-context.md` - Alert all agents
- `.claude/context/user/acl-injury-history.md` - Update if ACL-related
- `data/health/examinations/schedule.json` - If appointment scheduled

---

Use this workflow anytime something doesn't feel right. It's always better to catch issues early than to train through pain and make it worse.
