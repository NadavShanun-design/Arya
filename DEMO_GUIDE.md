# 🎯 Demo Guide: Context-Aware AI Medical Assistant

## Overview
This demo showcases a cardiovascular health assistant that integrates with Electronic Health Records (EHR) and provides real-time, context-aware insights during doctor visits.

---

## 🚀 Quick Start with Expo Go

### Prerequisites
- Expo Go app installed on your iOS/Android device
- Node.js and npm installed
- WiFi connection (device and computer on same network)

### Run the Demo

```bash
# Navigate to the app directory
cd cardio-cluely

# Install dependencies (if not already done)
npm install

# Start Expo development server
npm start
```

Then:
1. Open Expo Go on your device
2. Scan the QR code shown in terminal/browser
3. App will load on your device

---

## 📱 Demo Features

### Home Screen
**What You'll See:**
- **Vitals Dashboard** with color-coded severity indicators:
  - BP: 152/96 (High - Red)
  - HR: 88 (Medium - Yellow)
  - SpO₂: 97% (Normal - Green)
  - LDL: 172 mg/dL (High - Red)

- **Conditions:**
  - Hypertension (Stage 2)
  - Hyperlipidemia
  - Factor V Leiden thrombophilia ⭐ *Referenced in AI warnings*

- **Medications:**
  - Atorvastatin 20 mg nightly
  - Lisinopril 10 mg daily
  - Metoprolol 25 mg twice daily

- **Allergies:**
  - Penicillin (rash)
  - Sulfa drugs (hives)

- **Care Plan:**
  - Check BP daily (target: <130/80)
  - 30 min moderate activity 3-4×/week
  - Lipid panel recheck in 3 months
  - Follow-up: 4 weeks

---

### Visit Recorder Tab (Main Demo)

**How to Test:**

1. **Navigate to "Visit Recorder" tab** (microphone icon at bottom)

2. **Tap the microphone button once** 
   - Permission prompt will appear (first time only)
   - Grant microphone access
   - Button turns blue with pulsing animation
   - Recording starts immediately

3. **Watch the Demo Unfold:**
   - **Live Transcript** appears at top showing simulated doctor-patient conversation
   - **AI Insights** appear as blue bubbles below in real-time
   - Demo runs for approximately 25 seconds

4. **Tap microphone again to stop**

---

## 🎭 Demo Scenario

### Simulated Conversation Transcript:
```
[2s]  Doctor: How have you been feeling since your last visit?
[4.5s] Patient: I've been experiencing some chest tightness when I climb stairs.
[7s]  Doctor: I see. Let me check your blood pressure. It's reading 152 over 96 today.
[11s] Doctor: I'd like to start you on Warfarin to help prevent blood clots.
[14s] Patient: Is that safe with my other conditions?
[17s] Doctor: Yes, and I'm also going to increase your statin dose given your LDL levels.
[21s] Doctor: Make sure you're getting regular exercise too, maybe 30 minutes a day.
[24s] Patient: Should I take the new medication in the morning or evening?
```

### AI Insights Generated:

**1. Research Publication Alert (3 seconds)**
```
📚 New research from JAMA Cardiology (2024) shows improved outcomes 
with twice-daily beta-blocker dosing for patients with your BP profile. 
Might be worth discussing with your doctor.
```
**Context:** References patient's elevated BP (152/96) and existing Metoprolol prescription

---

**2. Medication Safety Warning (8 seconds)**
```
⚠️ I noticed the doctor mentioned starting you on Warfarin. Based on 
your EHR profile, you have Factor V Leiden thrombophilia. A 2023 study 
in Circulation found increased bleeding risk with standard dosing in 
patients with this condition. Please make sure your doctor is aware 
of this before starting the medication.
```
**Context:** 
- Cross-references EHR condition (Factor V Leiden)
- Cites recent medical literature (Circulation 2023)
- Provides actionable safety guidance

---

**3. Dosage Clarification Prompt (13 seconds)**
```
💊 The doctor prescribed a new medication but didn't specify the frequency. 
You should ask: 'How many times per week should I take this?' and 
'Should I take it with food or on an empty stomach?' This will help 
ensure proper adherence.
```
**Context:** Identifies missing information in doctor's instructions

---

**4. Clinical Guideline Alignment (18 seconds)**
```
📊 Your recent lipid panel shows LDL at 172 mg/dL. The 2023 ACC/AHA 
guidelines recommend considering high-intensity statin therapy for 
patients in your risk category. This aligns with what your doctor 
is suggesting.
```
**Context:** 
- References specific lab value from EHR (LDL 172)
- Cites current clinical guidelines (ACC/AHA 2023)
- Validates doctor's recommendation

---

**5. Exercise Guidance (23 seconds)**
```
🏃 I heard the doctor mention exercise. Based on your current BP (152/96) 
and the AHA's 2024 exercise guidelines for hypertensive patients, 
starting with 20-30 minutes of moderate activity 3-4x/week would be 
appropriate. Consider asking about cardiac clearance first.
```
**Context:**
- Personalizes exercise recommendation based on BP
- References latest AHA guidelines (2024)
- Adds safety consideration (cardiac clearance)

---

## 🎯 Key Demo Highlights

### ✅ What This Demonstrates:

1. **EHR Integration**
   - AI references specific patient conditions (Factor V Leiden)
   - Uses actual lab values (LDL 172 mg/dL, BP 152/96)
   - Considers current medications (Metoprolol, Atorvastatin)

2. **Research Publication Awareness**
   - Cites recent medical journals (JAMA Cardiology, Circulation, AHA)
   - References 2023-2024 clinical guidelines
   - Provides evidence-based recommendations

3. **Real-time Context Analysis**
   - Listens to conversation as it happens
   - Identifies safety concerns (Warfarin + thrombophilia)
   - Spots missing information (medication frequency)
   - Validates doctor recommendations

4. **Patient Empowerment**
   - Suggests questions to ask doctor
   - Explains medical terminology
   - Provides actionable follow-up items

5. **Safety Focus**
   - Alerts to drug-condition interactions
   - Recommends cardiac clearance before exercise
   - Emphasizes physician confirmation

---

## 🔍 Technical Details

### Data Sources Simulated:
- **Electronic Health Record (EHR):** Patient demographics, conditions, medications, allergies, lab results
- **Wearables:** Blood pressure trends, heart rate monitoring
- **Medical Literature:** PubMed, JAMA, Circulation, ACC/AHA guidelines
- **Clinical Protocols:** Evidence-based treatment algorithms

### AI Processing:
- **Speech-to-Text:** Whisper API (currently simulated)
- **Natural Language Understanding:** Extracts clinical entities, identifies concerns
- **Context Matching:** Cross-references patient data with conversation
- **Insight Generation:** GPT-4 with clinical knowledge base
- **Real-time Delivery:** Streaming responses during visit

---

## 🎨 UI Elements Explained

### Transcript Preview (Top)
- Shows last sentence from conversation
- Tap to open full transcript modal
- Updates in real-time as recording progresses

### AI Insights (Blue Bubbles)
- Left-aligned (AI speaking to patient)
- Icon-coded by type:
  - 📚 Research publications
  - ⚠️ Safety warnings
  - 💊 Medication guidance
  - 📊 Lab result analysis
  - 🏃 Lifestyle recommendations

### Debug Info (Bottom)
- Recording state: idle / listening / processing
- Chunks processed: Audio segments uploaded
- Upload latency: Network performance
- Session ID: Unique recording identifier

### Microphone Button
- **Idle (gray):** Tap to start recording
- **Listening (blue + pulse):** Recording in progress
- **Processing (spinner):** Finalizing upload

---

## 🧪 Testing Checklist

- [ ] Home screen displays complete patient profile
- [ ] Factor V Leiden condition visible in "Conditions" card
- [ ] LDL shows as 172 mg/dL in Vitals
- [ ] BP shows as 152/96 (high severity - red)
- [ ] Record tab accessible from bottom navigation
- [ ] Microphone permission prompt appears
- [ ] Single tap starts recording (blue pulse animation)
- [ ] Transcript appears in top preview box after 2 seconds
- [ ] First AI insight (research) appears after 3 seconds
- [ ] Warfarin warning appears after 8 seconds (references Factor V Leiden)
- [ ] All 5 AI insights appear at correct intervals
- [ ] Tap microphone again to stop recording
- [ ] Animation stops, button returns to gray
- [ ] Full transcript viewable via tap on preview box
- [ ] Debug counters update during recording

---

## 🎬 Demo Script for Presentation

**Setup (5 seconds):**
> "This is Cardio-Cluely, an AI medical assistant that helps patients during doctor visits. Let me show you how it works with a live demo."

**Home Screen (10 seconds):**
> "Here's our patient profile. Notice they have Factor V Leiden thrombophilia—a blood clotting disorder—plus elevated BP at 152/96 and high LDL cholesterol at 172. They're currently on Metoprolol and Atorvastatin."

**Start Recording (15 seconds):**
> "Now let's go to a doctor visit. I'll tap the microphone to start recording. Watch what happens..."

**AI Insights (30 seconds):**
> "The AI is listening in real-time. See these insights appearing? First, it references a 2024 research study about beta-blockers. Then—this is critical—it warns about Warfarin interaction with Factor V Leiden, citing a 2023 study from Circulation. It also prompts the patient to ask about medication timing, validates the statin recommendation using ACC/AHA guidelines, and personalizes exercise advice based on their blood pressure."

**Key Takeaway (10 seconds):**
> "This shows how AI can augment medical visits by: monitoring conversations, cross-checking patient records, citing recent research, and providing personalized, evidence-based guidance—all in real-time."

---

## 🚧 Current Limitations (Expo Go)

- **Audio recording:** Works but chunks not actually transcribed (demo uses timed mock data)
- **Network calls:** Commented out to avoid API errors
- **Native features:** Some iOS/Android features limited in Expo Go
- **Background recording:** Not supported in Expo Go

**For Production:** Will require standalone build with Vercel backend integration

---

## 🔄 Next Steps

1. ✅ **Demo working in Expo Go** (Current stage)
2. 🚧 Deploy backend to Vercel
3. 🚧 Integrate real Whisper API
4. 🚧 Add speaker diarization (doctor vs. patient)
5. 🚧 Implement native recording for production
6. 🚧 Build for TestFlight beta testing

---

## 📞 Support

**Issues?**
- Expo Go not connecting? Ensure device and computer on same WiFi
- Permission denied? Go to device Settings → Expo Go → Allow Microphone
- App crashes? Check `npm start` terminal for errors
- No insights appearing? Check console logs for demo timers

**Questions?**
Contact: [your-email@example.com]

---

**Last Updated:** December 2024
**Version:** 1.0.0-demo
**Platform:** Expo Go (iOS/Android)




