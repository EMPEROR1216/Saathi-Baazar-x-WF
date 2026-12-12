# Saathi Parchee (`Saathi-Baazar-x-WF`)

**Scaler × Wispr: India Runs on Voice Hackathon**  
*The voice memory layer for the promises behind a shop's purchases.*

Saathi Parchee helps Indian small retailers capture verbal distributor promises (damaged goods adjustments, free stock schemes, shortages, and verbal discounts) using natural voice—then confirms the structured commitment, sends a polite WhatsApp confirmation (`wa.me`), and tracks every rupee until settled.

---

## Live Links & Android APK

- **Live Web App (Vercel):** [https://saathi-baazar-x-wf.vercel.app](https://saathi-baazar-x-wf.vercel.app)
- **Android APK:** [release/Saathi_Parchee.apk](https://github.com/EMPEROR1216/Saathi-Baazar-x-WF/raw/main/release/Saathi_Parchee.apk)
- **GitHub Repository:** [https://github.com/EMPEROR1216/Saathi-Baazar-x-WF](https://github.com/EMPEROR1216/Saathi-Baazar-x-WF)

---

## Core Loop

**Speak → Structure → Confirm → Send Proof → Remember → Remind → Recover → Settle**

---

## Key Features

- **Hybrid Multilingual Voice Capture (11 Indian Languages):**
  - **Google Voice (Default Online) + Local Whisper AI Fallback (`onnx-community/whisper-small`):** Automatically routes online dictation through Chrome/Android Speech Recognition across 11 Indian languages (`EN/Hinglish`, `हिन्दी`, `मराठी`, `मारवाड़ी`, `ગુજરાતી`, `ಕನ್ನಡ`, `தமிழ்`, `తెలుగు`, `മലയാളം`, `বাংলা`, `ଓଡ଼ିଆ`) and auto-switches to local Whisper if network speech fails, with silence trimming and pause VAD.
  - **Two-Way Voice Assistant & Commands:** Ask memory questions (*"Sharma ka kitna baaki?"*, *"आज वसुली किती झाली?"*), combine a question + a new promise in one sentence, or run voice actions (*"Open Pending"*, *"Remind Sharma"*, *"Before you pay check"*).
- **Batch Snap Proof OCR (`Gemini 3.5 Flash Lite` + `Tesseract.js` Offline Fallback):** Snap a handwritten notepad or printed bill with multiple distributors (`api/ocr.mjs` + `server/geminiOcr.mjs`) and jump straight to paged confirmation.
- **Voice-Editable Confirmation Gate & Unlimited Suppliers:** Supports multi-supplier batches (`1..N` paged cards), `"nahi"` self-corrections, spoken numbers up to ₹50,000, and inline **Tap Mic to Fill by Voice** for missing fields.
- **Batch WhatsApp Queue & Visual Parchee Slip (PNG):** Auto-advances through all confirmed suppliers with time-aware greetings (`Good morning/afternoon/evening`), saves new supplier numbers, and generates crisp client-side PNG slips (`src/utils/parcheeSlip.ts`).
- **"Before You Pay" Counter Card:** Live `Supplier's Bill Total` deduction calculator, **partial deduction carry-forward**, `Speak Summary`, and 1-tap `Deducted` / `Received` actions.
- **Light & Dark Editorial Modes:** Warm paper light mode (`#F6F3EC`) and dark editorial mode (`#121317`), persisted across reloads.

---

## Quick Start (Zero API Keys / Zero `.env` Required)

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
- **Voice AI:** Local Whisper (`@huggingface/transformers` WebGPU/WASM worker) + Browser Web Speech API
- **Extraction:** Deterministic local parser (`src/utils/parser.ts`) — zero paid APIs
- **Persistence:** Zero-dependency Node.js file-store API (`server/index.mjs`) with seamless browser `localStorage` fallback
- **Mobile & Packaging:** Installable PWA (`manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`) + Android APK (`release/Saathi_Parchee.apk`)
- **Container:** Multi-stage Node 22 Alpine Docker image serving UI + API on port `3000`
