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

- **Dual Voice Capture:**
  - **Local Whisper AI (`onnx-community/whisper-small`):** Runs directly in the browser via WebGPU/WASM with zero API keys, audio peak normalization, and dual-language verification (spoken language + English translation).
  - **Browser Speech API:** Instant streaming dictation where supported, plus **3 clickable Hinglish demo scenarios** so judges can test without microphone access.
- **6-Language Shop Interface:** Instant switching across **English**, **Hinglish**, **हिन्दी (Hindi)**, **मराठी (Marathi)**, **தமிழ் (Tamil)**, and **ಕನ್ನಡ (Kannada)**.
- **Deterministic Local Extraction & Confirmation Gate:** Zero-key Hinglish/English parser (`src/utils/parser.ts`) that flags missing fields for confirmation instead of guessing, paired with **Confirm & Save / Edit / Cancel**.
- **Relationship-Safe WhatsApp Integration:** Generates polite confirmation and reminder messages via `wa.me` deep links (with inline phone entry when a supplier has no saved number) and one-tap copy.
- **Pending Ledger, Table/Card Views & Settlement:** Filter by date with the interactive calendar, switch between **Cards** and **Table** views, send reminders, and **Mark Adjusted** to track actual **Recovered** vs. promised amounts.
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
