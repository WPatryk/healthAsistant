# Shared Agent Context

**Purpose**: This file is automatically included in all agent interactions. Agents use this to stay coordinated and share critical information.

---

## Current User Status

### Active Phase
- **Phase**: In-Season / Competition Phase
- **Week**: Initial setup - establishing baseline
- **Focus**: Fat loss while maintaining elite triathlon performance
- **Next Milestone**: 5-8 race starts during competition season

### Current Restrictions & Clearances
- **ACL Status**: ✅ **FULLY CLEARED - NO RESTRICTIONS**
  - Left knee: 2+ years post second reconstruction (2023)
  - Complete rehabilitation achieved
  - Full clearance for all triathlon and strength training activities
  - Equal bilateral strength (100%)
  - No pain, swelling, or instability
- **Dietary**: No restrictions
- **Other**: None

### This Week's Priorities
- **Training**: Establish baseline training structure (6-7 triathlon + 1-2 strength sessions/week)
- **Nutrition**: Calculate optimal calorie deficit for fat loss without compromising performance (~2,900 kcal/day target)
- **Health**: Preventive monitoring despite full ACL recovery
- **Recovery**: Ensure adequate rest with high training volume (7-9 sessions/week)

---

## Inter-Agent Communication

### Agent Notes & Decisions
*Agents: Add dated notes here when making decisions that affect other agents*

#### 2025-11-17 - Real Coach Integration
- **Status**: System modified to integrate real triathlon coach's plans
- **Key Changes**:
  - User works with real triathlon coach via TrainingPeaks
  - New tool: `/import-trainer-plan` to import weekly plans
  - AI Triathlon Coach now in ANALYSIS/COMPARISON mode (not primary plan creator)
  - Nutritionist bases all calculations on real coach's training volume
  - Strength Coach schedules around real coach's key sessions
  - Plan-week workflow prioritizes imported trainer plans
- **Affects**: All agents
- **Action Required**:
  - Always check `data/training/plans/trainer-plan-*.json` FIRST
  - Use real coach's plan as PRIMARY training source
  - AI agents support and coordinate around real coach's programming

#### 2025-11-19 - Comprehensive 16-Week Strength Plan Created
- **Status**: Complete periodized strength program designed and implemented
- **File**: `data/training/plans/strength-16week-periodization.xlsx`
- **Key Features**:
  - 16-week periodization (4 weeks adaptation, 8 weeks max strength, 4 weeks maintenance)
  - 2 sessions/week (Session 1: Lower/Push, Session 2: Lower/Pull)
  - ALL immediate improvements implemented (plyometrics moved post-strength, hip work added, cool-downs included)
  - Phase 2 additions integrated (Pallof press Week 5+, BOSU balance work Week 5+)
  - Comprehensive warm-up/cool-down protocols (8-10min warm-up, 5-10min cool-down)
  - ACL-protective exercises emphasized (Nordic curls, Copenhagen planks, single-leg RDL, hip thrusts)
  - 7 sheets: Overview, Session 1 & 2 details, Warm-ups, Cool-downs, Exercise Library, Progress Tracker
- **Critical Changes from Current Plan**:
  - Plyometrics NOW AFTER strength work (not before) - MAJOR SAFETY FIX
  - Added: Single-leg RDL, Hip thrusts, Pallof press, BOSU balance work
  - Added: Complete warm-up and cool-down routines
  - Progressive periodization structure across 16 weeks
- **Affects**: Triathlon Coach (coordinate scheduling), Nutritionist (protein needs during max strength phase)
- **Action Required**:
  - User to begin Week 1 (Anatomical Adaptation phase)
  - Schedule sessions around real coach's key triathlon workouts
  - Monitor knee status every session (Progress Tracker sheet)
  - Strength Coach to update progress every 4 weeks

#### 2025-11-17 - System Initialization
- **Status**: User profile completed
- **Key Information**:
  - Elite triathlete, 34 years old, 182cm, 82kg
  - Training volume: 7-9 sessions/week (6-7 triathlon + 1-2 strength)
  - Goal: Fat loss while maintaining performance
  - ACL: FULLY CLEARED - no restrictions
  - Equipment: Professional-level (Cervélo P5, quality running shoes)
  - Comprehensive supplementation protocol in place
- **Affects**: All agents
- **Action Required**: Each agent to establish baseline understanding of user's current status

---

## Data Recently Updated
*Agents: Note when you update important data files*

- **2025-11-19** - Comprehensive strength training plan created:
  - `data/training/plans/strength-16week-periodization.xlsx`: Complete 16-week periodized program
  - 7 sheets with full details, warm-ups, cool-downs, exercise library, progress tracker
  - All immediate improvements and Phase 2 additions integrated

- **2025-11-17** - System setup completed all user profile files:
  - profile.md: Complete user information, equipment, supplementation
  - acl-injury-history.md: Full ACL history - CURRENTLY FULLY CLEARED
  - current-phase.md: In-season phase with fat loss goal

---

## Pending Cross-Agent Tasks
*Coordination needed between multiple agents*

- [ ] **Task**: Import first week's training plan from TrainingPeaks
  - **Tool**: `/import-trainer-plan`
  - **User Action Required**: Paste weekly plan from TrainingPeaks
  - **Deadline**: Before first weekly planning session
  - **Status**: Pending

- [ ] **Task**: Initial nutrition plan for fat loss during competition phase
  - **Agents**: Nutritionist (lead), uses imported trainer plan for volume
  - **Deadline**: After first trainer plan is imported
  - **Status**: Pending - waiting for trainer plan import

- [x] **Task**: Preventive strength program design
  - **Agents**: Strength Coach (lead), Medical Trainer (knee maintenance recommendations)
  - **Coordination**: Schedule around imported trainer plan
  - **Deadline**: After first trainer plan is imported
  - **Status**: ✅ COMPLETED 2025-11-19 - Comprehensive 16-week periodized plan created

---

## User Feedback & Adjustments
*Important user feedback that all agents should know*

- **2025-11-17**: User works with a real triathlon coach who provides weekly plans via TrainingPeaks. This is the PRIMARY training source. AI Triathlon Coach provides analysis and education only, not primary programming.

- **2025-11-17**: User is fully rehabilitated from ACL surgery (2023) and competing at elite level. No restrictions, but agents should emphasize preventive care to maintain knee health given history of two reconstructions on same knee.

---

## Quick Reference: Current Numbers

| Metric | Current Value | Target | Last Updated |
|--------|--------------|--------|--------------|
| Daily Calories | 2,900 kcal | Optimize for fat loss | 2025-11-17 |
| Weekly Training Hours | 8-12 hrs estimated | Maintain current | 2025-11-17 |
| Body Weight | 82 kg | TBD (fat loss) | 2025-11-17 |
| Sleep Average | TBD | 7-9 hrs | - |
| Training Sessions/Week | 7-9 sessions | 6-7 tri + 1-2 strength | 2025-11-17 |
| Daily Steps | 15,000 avg | Maintain | 2024 annual avg |

---

## Critical Information for All Agents

### ACL Status - READ CAREFULLY
**User has history of TWO ACL reconstructions on LEFT knee:**
- First reconstruction: 2010 (held 13 years)
- Second reconstruction: 2023 (2+ years ago)
- **Current status**: FULLY CLEARED, no restrictions
- **Training at**: Elite level with 5-8 races/season
- **Agent responsibility**: While no restrictions exist, emphasize PREVENTIVE care:
  - Strength Coach: Include knee-protective exercises
  - Triathlon Coach: Monitor volume/recovery
  - Medical Trainer: Annual check-ups recommended
  - All coaches: Any knee discomfort should be addressed immediately

### Training Load
**HIGH VOLUME**: 7-9 sessions/week
- This is elite-level training volume
- Recovery is CRITICAL
- Nutrition must support this load (especially during fat loss phase)
- Monitor for signs of overtraining

### Fat Loss Challenge
**User goal: Fat loss while maintaining performance**
- Risk: Under-fueling with high training volume
- Nutritionist: Calculate conservative deficit
- All coaches: Monitor energy levels, recovery, performance
- If performance drops, reassess calorie target

### Supplementation
User has comprehensive protocol in place:
- Daily: Creatine, Omega-3, Vitamin D, Choline+Inositol, Magnesium, B-Complex
- Training: Collagen, pre-workout, electrolytes, isotonic
- Periodized: Tart cherry, rhodiola rosea
- Agents can reference but user already managing

---

**Last Updated**: 2025-11-17
**Next Review**: Weekly or as major changes occur
