# 🎯 Demo Quick Reference Card

## What Was Changed:

### ✅ Record Tab (`/app/(app)/(tabs)/record/index.tsx`)
- Added 8 realistic doctor-patient transcript lines
- Added 5 context-aware AI insights
- Insights reference patient's EHR data automatically
- Timing: 2s → 24s over 25 seconds

### ✅ Home Tab (`/app/(app)/(tabs)/home/index.tsx`)
- Added "Conditions" card
- Includes: **Factor V Leiden thrombophilia** ⭐
- Updated vitals to match demo (BP 152/96, LDL 172)
- Added Metoprolol to medications

---

## 🚀 Run Demo:

```bash
cd cardio-cluely
npm start
```

**Then:** Scan QR code with Expo Go → Tap Record tab → Tap mic button

---

## 🎬 What You'll See:

| Time | Event |
|------|-------|
| 2s | Doctor asks how patient is feeling |
| 3s | 📚 **AI**: References JAMA research on beta-blockers |
| 4.5s | Patient mentions chest tightness |
| 7s | Doctor checks BP (152/96) |
| 8s | ⚠️ **AI**: Warns about Warfarin + Factor V Leiden interaction |
| 11s | Doctor prescribes Warfarin |
| 13s | 💊 **AI**: Reminds to ask about medication frequency |
| 14s | Patient asks if medication is safe |
| 17s | Doctor mentions statin increase |
| 18s | 📊 **AI**: Validates with ACC/AHA guidelines |
| 21s | Doctor recommends exercise |
| 23s | 🏃 **AI**: Provides personalized exercise advice |
| 24s | Patient asks about timing |

---

## 🎯 Key Demo Points:

### 1. EHR Integration ⭐
**Show:** Home tab → Conditions → Factor V Leiden
**Then:** Record tab → AI catches Warfarin interaction
**Message:** "AI reads your full medical history"

### 2. Research Awareness 📚
**Insight:** Cites JAMA Cardiology (2024), Circulation (2023), ACC/AHA (2023)
**Message:** "AI stays current with latest medical research"

### 3. Real-time Safety ⚠️
**Insight:** Warfarin warning appears 3 seconds after doctor mentions it
**Message:** "AI catches dangerous interactions immediately"

### 4. Missing Info 💊
**Insight:** Identifies doctor didn't specify dosage frequency
**Message:** "AI helps you ask the right questions"

### 5. Personalization 🏃
**Insight:** Exercise advice based on patient's specific BP
**Message:** "AI tailors recommendations to your health profile"

---

## 🗣️ Demo Script (30 seconds):

> **Setup:** "Let me show you our AI medical assistant."
> 
> **Home Tab:** "Here's the patient—see they have Factor V Leiden, a blood clotting disorder."
> 
> **Record Tab:** "Now I'll tap to start recording a doctor visit..."
> 
> **Wait 8s:** "Watch—the AI just warned about a dangerous drug interaction! It read Factor V Leiden from the patient's chart and knew Warfarin could be risky."
> 
> **Point to insights:** "It's also citing 2024 research, validating the doctor's recommendations, and suggesting questions to ask."
> 
> **Conclusion:** "All in real-time, using the patient's actual medical records and current research."

---

## 📸 Screenshot Opportunities:

1. **Home → Conditions card** (shows Factor V Leiden)
2. **Record → Warfarin warning bubble** (8 seconds in)
3. **Record → Full transcript modal** (tap preview box)
4. **Record → All 5 insights visible** (after 25 seconds)

---

## ⚡ Quick Troubleshooting:

| Issue | Fix |
|-------|-----|
| No insights appearing | Wait 3+ seconds after starting |
| Permission denied | Settings → Expo Go → Allow Microphone |
| App won't load | Device + computer on same WiFi |
| Insights cut off | Tap mic to stop, then restart |

---

## 🎨 Visual Elements:

- **Blue Bubble** = AI talking to you (left-aligned)
- **Blue Pulse** = Currently listening/recording
- **Gray Button** = Ready to start
- **Transcript Box** = Shows last sentence (tap for full view)
- **Debug Counters** = Shows recording is active

---

## 💡 Best Demo Practices:

✅ **Do:**
- Show Home tab first (establish patient profile)
- Point out Factor V Leiden in Conditions
- Let demo run full 25 seconds first time
- Open full transcript modal at end
- Restart to show again from beginning

❌ **Don't:**
- Stop recording before insights appear
- Skip showing the Home tab
- Expect actual transcription (it's timed demo)
- Worry about API errors (everything is local)

---

## 🎯 Key Messages:

1. **"It reads your medical records"** → Factor V Leiden warning
2. **"It knows the latest research"** → JAMA, Circulation citations
3. **"It works in real-time"** → Insights during conversation
4. **"It's personalized to you"** → BP-specific advice
5. **"It catches what doctors miss"** → Frequency question prompt

---

**Demo Duration:** 25 seconds
**Setup Time:** 30 seconds
**Total:** Under 1 minute! 🚀




