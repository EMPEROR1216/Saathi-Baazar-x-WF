# Saathi Parchee (`Saathi-Baazar-x-WF`)

**Scaler × Wispr: India Runs on Voice Hackathon**  
*The voice memory layer for the promises behind a shop's purchases.*

Saathi Parchee helps Indian small retailers capture verbal distributor promises (damaged goods adjustments, free stock schemes, shortages, and verbal discounts) using natural voice—then confirms the structured commitment, sends a polite WhatsApp confirmation (`wa.me`), and tracks every rupee until settled.

---

## Live Links & Android APK

- **Live Web App (Vercel — Latest Round 3 Build):** [https://saathi-baazar-x-wf.vercel.app](https://saathi-baazar-x-wf.vercel.app)
- **Android APK (TWA wrapping the live Vercel app):** [release/Saathi_Parchee.apk](https://github.com/EMPEROR1216/Saathi-Baazar-x-WF/raw/main/release/Saathi_Parchee.apk) *(loads the latest live web build directly in an Android app shell)*
- **GitHub Repository:** [https://github.com/EMPEROR1216/Saathi-Baazar-x-WF](https://github.com/EMPEROR1216/Saathi-Baazar-x-WF)

---

## Core Loop

**Speak → Structure → Confirm → Send Proof → Remember → Remind → Recover → Settle**

---

## Key Features

- **Hybrid Multilingual Voice Capture (11 Indian Languages):**
  - **Google Voice (Default Online) + Local Whisper AI Fallback (`onnx-community/whisper-small`):** Automatically routes online dictation through Browser Speech Recognition across 11 Indian languages (`EN/Hinglish`, `हिन्दी`, `मराठी`, `मारवाड़ी`, `ગુજરાતી`, `ಕನ್ನಡ`, `தமிழ்`, `తెలుగు`, `മലയാളം`, `বাংলা`, `ଓଡ଼ିଆ`) and falls back to on-device Whisper (`WebGPU fp16` / `WASM q8`) with a 1-tap **Preload Offline AI** cache button.
  - **Neural Female Voice Output (`/api/tts`) + Browser Fallback:** Speaks answers and summaries aloud in the shopkeeper's language via `/api/tts` (`server/ttsHelper.mjs`), with automatic `window.speechSynthesis` fallback offline, optional **Auto-Listen** follow-up mode, and **Repeat** voice command support.
  - **Two-Way Voice Co-Pilot & Commands:** Ask multi-supplier memory questions (*"Sharma aur Gupta ka kitna baaki?"*, *"आज वसुली किती झाली?"*), combine a question + a new promise in one sentence, or run voice actions (*"Open Pending"*, *"Remind Sharma"*, *"Before you pay check"*).
- **Batch Snap Proof OCR (`Gemini 3.5 Flash Lite` + `Tesseract.js` Offline Fallback):** Compresses photos client-side to 720px JPEG (`src/utils/image.ts`), extracts multi-supplier handwritten/printed parchees via `api/ocr.mjs` (`gemini-3.5-flash-lite`), falls back locally to `Tesseract.js` if offline, and jumps straight to paged confirmation.
- **Anti-Hallucination Confirmation Gate & Speak-to-Fix:** Supports multi-supplier batches (`1..N` paged cards), `"nahi"` self-corrections, spoken numbers up to ₹50,000, `Requires Confirmation (Not Guessed)` guards for missing ₹/items, and inline **Speak-to-Fix** mic capture.
- **Batch WhatsApp Queue, Voice Phone Fill & Visual Parchee Slip (PNG):** Auto-advances through all confirmed suppliers with time-aware greetings (`Good morning/afternoon/evening`), supports speaking supplier phone numbers directly in Step 3, saves new supplier numbers, and generates downloadable HTML5 `<canvas>` PNG slips (`src/utils/parcheeSlip.ts`).
- **"Before You Pay" Counter Card:** Live `Supplier's Bill Total` deduction calculator, **partial deduction carry-forward**, **Speak Summary** neural voice readout, and 1-tap `Deducted` / `Received` actions.
- **Zero Login Wall + Light & Dark Editorial Modes:** Opens straight to *"Tell Saathi what happened."* with warm paper light mode (`#F6F3EC`) and dark editorial mode (`#121317`), persisted in `localStorage`.

---

## Quick Start & Environment

Core voice, parsing, TTS fallback, WhatsApp slips, and `Before You Pay` work **with zero API keys**. For cloud Gemini Vision batch OCR on Snap Proof, add `GEMINI_API_KEY` to `.env.local` (or Vercel Environment Variables).

### Option 1: Docker Compose (Port 3000)

```bash
docker compose up --build
```

Open **http://localhost:3000** in your browser.

### Option 2: Local Production Server (Node API + Static UI on Port 3000)

**Requirements:** Node.js 20+ and npm.

```bash
npm install
npm run build
npm start
```

Open **http://localhost:3000** in your browser.

### Option 3: Local Vite Dev Server

```bash
npm install
npm run dev
```

### Run Automated Tests

```bash
npm test
```

---

## Demo Walkthrough (No Mic Required)

1. Open **[https://saathi-baazar-x-wf.vercel.app](https://saathi-baazar-x-wf.vercel.app)** (or **http://localhost:3000**) — Home loads immediately with preloaded shop stats (`Pending ₹420`, `1 Open Promise`, `₹350 Recovered`).
2. Tap **"Tell Saathi what happened."** (or tap one of the 3 Hinglish demo scenario cards directly on Home).
3. Record with **Whisper AI (Local)** / **Browser Speech** or click a demo scenario:
   - *Damaged Delivery:* Ramesh / Sharma Distributor / 2 Parle-G cartons / ₹850
   - *Verbal Scheme:* Gupta Wholesale / 20 cartons + 2 free
   - *Shortage:* Balaji Distributors / Suresh / 5 oil packets / ₹300
4. Review the extracted commitment on the **Confirmation Screen** (`Step 2`), edit any field or target settlement date if needed, and click **Confirm & Save**.
5. Copy or send the relationship-safe **WhatsApp Confirmation** (`Step 3`) via `wa.me`.
6. Switch to **Pending** to view commitments in **Cards** or **Table** mode, filter by **Date**, refresh the page to verify persistence, or click **Mark Adjusted** (`Step 4`) to update **Recovered**.
7. Open **Suppliers** to inspect supplier-level pending/settled histories, add new distributors, or **Reset Demo Data**.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Voice AI (STT & TTS):** Browser Web Speech API + Local Whisper (`onnx-community/whisper-small` via `@huggingface/transformers` WebGPU/WASM worker) + Neural `/api/tts` (`server/ttsHelper.mjs`) with browser `speechSynthesis` fallback
- **Vision OCR:** Gemini `gemini-3.5-flash-lite` (`api/ocr.mjs`, `server/geminiOcr.mjs`) with 720px JPEG compression + local `Tesseract.js` offline fallback
- **Extraction & Assistant:** Deterministic `<5 ms` local parser & Q&A engine (`src/utils/parser.ts`, `src/utils/voiceAssistant.ts`), verified by **8 Vitest suites (39/39 tests)**
- **Persistence:** Offline-first `localStorage` (`src/store/useSaathiStore.ts`) + Node.js API server (`server/index.mjs`)
- **Mobile & Packaging:** Installable PWA (`manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`) + Android TWA APK (`release/Saathi_Parchee.apk`) wrapping the live Vercel app
- **Container:** Multi-stage Node 22 Alpine Docker image serving UI + API on port `3000`
