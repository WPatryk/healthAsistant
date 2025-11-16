# Log Exam - Quick Health Test Entry

Quickly log medical test results, appointments, or health examinations.

## Usage
`/log-exam [description]` or just `/log-exam` for guided entry

## What This Does
- Records health exam results
- Tracks biomarker trends
- Stores medical test files
- Sets reminders for follow-ups
- Available for all agents to review

## Guided Questions

1. **Date**: [When was the exam? Default: today]
2. **Type**: [Blood work / Physical / PT session / Doctor visit / X-ray / Other]
3. **Provider**: [Who performed it? Doctor, clinic, etc.]
4. **Reason**: [Why was this done? Routine, specific concern, follow-up]
5. **Key results**: [Main findings or "results pending"]
6. **Action items**: [Any follow-up needed?]
7. **Next appointment**: [If scheduled]
8. **Files**: [Any PDFs or images to attach?]

## Output Format

Saves to `data/health/examinations/YYYY-MM-[type].json`:

```json
{
  "date": "2025-11-16",
  "type": "Blood Work",
  "provider": "City Medical Lab",
  "reason": "Annual physical + athlete monitoring",
  "results": {
    "status": "Completed",
    "summary": "Generally healthy, low iron noted",
    "key_findings": {
      "iron": {"value": 45, "unit": "ug/dL", "range": "60-170", "status": "LOW"},
      "vitamin_d": {"value": 28, "unit": "ng/mL", "range": "30-100", "status": "LOW"},
      "hemoglobin": {"value": 14.5, "unit": "g/dL", "range": "13.5-17.5", "status": "NORMAL"}
    }
  },
  "action_items": [
    "Start iron supplement (discuss with doctor)",
    "Vitamin D 2000 IU daily",
    "Retest in 8 weeks"
  ],
  "next_appointment": "2025-11-30 - Doctor follow-up",
  "files": ["blood-work-nov-2025.pdf"],
  "logged_at": "2025-11-16T14:00:00Z"
}
```

## Quick Format

For simple logging:
```
/log-exam PT session today - Week 12 ACL rehab. Progressing well, cleared for jogging!
```

## Special Features

### Biomarker Tracking
For blood work, specifically tracks athlete-relevant markers:
- Iron & Ferritin (endurance performance)
- Vitamin D (muscle function)
- Hemoglobin/Hematocrit (oxygen capacity)
- Inflammatory markers
- Hormone levels (cortisol, testosterone for overtraining)

### Trend Analysis
Compares to past results:
```
Iron levels trend:
- Aug 2025: 38 ug/dL (LOW)
- Nov 2025: 45 ug/dL (LOW but improving ↑)

Recommendation: Continue iron supplementation, on right track.
```

### Integration Alerts
If results affect training:
- Low iron → Alert Triathlon & Strength Coaches (may affect performance)
- Low vitamin D → Alert all coaches
- Inflammation markers high → Check training load with coaches
- ACL progress → Update Medical Trainer clearances

## Integration

This data is used by:
- **Exam Manager**: Primary owner, tracks all health data
- **Medical Trainer**: ACL-related appointments, clearances
- **Nutritionist**: Nutritional biomarkers, supplement needs
- **All Coaches**: Performance-affecting health markers

## Examples

**Example 1: Blood work results**
```
User: /log-exam

Date:
> 2025-11-15

Type:
> Blood Work

Provider:
> City Medical Lab

Reason:
> Annual physical

Results (you can paste values or upload file):
> [User provides key values]

Bot: I'll record these values:
- Hemoglobin: 14.5 g/dL ✅ Normal
- Iron: 45 ug/dL ⚠️ Low
- Vitamin D: 28 ng/mL ⚠️ Low
- Cholesterol: 175 mg/dL ✅ Normal

Action items:
> Iron supplement, vitamin D supplement, retest in 2 months

Next appointment:
> Nov 30 with Dr. Smith

✅ Exam logged!

⚠️ Low iron and vitamin D noted. I'm alerting:
- Nutritionist: To adjust diet and recommend supplements
- Coaches: Low iron can affect endurance performance

Would you like me to create a supplement plan?
```

**Example 2: PT session (quick log)**
```
User: /log-exam PT today - ACL Week 14. Cleared for running progression!

Bot: ✅ Logged PT session:
- ACL rehab Week 14
- Cleared for running progression

🎉 Great news on the running clearance!

I'm updating:
- Medical Trainer: New clearance
- Triathlon Coach: Can add running to plan
- Shared context: All agents notified

Want me to create a running progression plan?
```

**Example 3: Routine checkup**
```
User: /log-exam Annual physical yesterday, all good, nothing notable

Bot: ✅ Logged annual physical:
- Date: 2025-11-15
- Status: All clear ✅
- No concerns noted

Great! Next annual due: November 2026
I'll remind you in October 2026 to schedule.
```

## Appointment Scheduling

Can also track upcoming appointments:
```
User: /log-exam schedule PT appointment Nov 28

Bot: ✅ PT appointment scheduled:
- Date: Nov 28, 2025
- Time: [If provided, otherwise TBD]
- Type: Physical Therapy
- Reason: ACL rehab Week 16 assessment

Reminders set:
- 1 week before (Nov 21)
- 1 day before (Nov 27)

Added to: data/health/examinations/schedule.json
```

## Viewing Schedule

```
User: /log-exam schedule

📅 Upcoming Health Appointments:

This Week:
- Nov 18 (Fri) 10:00am - PT Session (Sports PT Clinic)

Next 30 Days:
- Nov 25 (Mon) 8:00am - Blood Work (fasting required)
- Nov 28 (Thu) 3:00pm - PT Session
- Dec 5 (Thu) 10:00am - Dr. Johnson - ACL clearance discussion

Overdue:
- Dental checkup (last: 8 months ago) - Schedule soon!
```

## Result Interpretation

For common biomarkers, provides basic context:

```
Low Iron (45 ug/dL):
What it means: Oxygen-carrying capacity may be reduced
Impact on training: May feel fatigue, reduced endurance performance
What to do:
  1. Consult doctor about iron supplementation
  2. Increase iron-rich foods (spinach, lentils, fortified cereals)
  3. Vitamin C with meals aids iron absorption
  4. Retest in 6-8 weeks

⚠️ Always follow up with your healthcare provider for medical advice.
```

## File Management

Can attach PDFs, images of results:
```
User: /log-exam attach blood-work-results.pdf

Bot: ✅ File attached to most recent blood work exam (Nov 15, 2025)
Stored: data/health/examinations/2025-11-blood-work.pdf

You can retrieve it anytime with:
/log-exam view nov-blood-work
```

## Historical View

```
User: /log-exam history iron

📊 Iron Level History:

May 2025: 38 ug/dL ⚠️ LOW
Aug 2025: 42 ug/dL ⚠️ LOW (improving ↑)
Nov 2025: 45 ug/dL ⚠️ LOW (improving ↑)

Trend: Improving steadily (+7 points over 6 months)
Current plan: Continue iron supplement + diet changes
Next test: Jan 2026

Reference range: 60-170 ug/dL
Goal: Reach at least 60 by February
```

## Red Flags

If you log concerning results:
- Significantly abnormal values
- Unexpected findings
- Persistent symptoms

The command will:
1. Flag for immediate review
2. Recommend consulting healthcare provider
3. Alert Medical Trainer
4. Suggest pausing intense training if severe

---

Use this tool to keep all your health data organized in one place. It makes it easy for your coaches to see how health factors might be affecting your training.
