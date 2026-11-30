# Saathi Parchee (`saathi-parchee-wispr`)

**Scaler × Wispr: India Runs on Voice Hackathon**  
*The voice memory layer for the promises behind a shop's purchases.*

Saathi Parchee helps Indian small retailers capture verbal distributor promises (damaged goods adjustments, free stock schemes, shortages, and verbal discounts) using natural Hindi, Hinglish, or English voice—then confirms the structured commitment, sends a polite WhatsApp confirmation (`wa.me`), and tracks every rupee until settled.

---

## Core Loop

**Speak → Structure → Confirm → Send Proof → Remember → Remind → Recover → Settle**

---

## Quick Start (Zero API Keys / Zero `.env` Required)

### Option 1: Docker Compose (Port 3000)

```bash
docker compose up --build
```

Open **http://localhost:3000** in your browser.

### Option 2: Local Node.js Development

**Requirements:** Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open **http://localhost:3000** in your browser.

### Run Automated Tests & Production Build

```bash
npm test
npm run build
```

---

## Demo Walkthrough (No Mic Required)

1. Open **http://localhost:3000** — Home loads immediately with preloaded shop stats (`Pending ₹420`, `1 Open Promise`, `₹350 Recovered`).
2. Tap **"Tell Saathi what happened."** (or tap one of the 3 Hinglish demo scenario cards directly on Home).
3. Speak into your mic (Chrome/Edge Web Speech API) or select a demo scenario:
   - *Damaged Delivery:* Ramesh / Sharma Distributor / 2 Parle-G cartons / ₹850
   - *Verbal Scheme:* Gupta Wholesale / 20 cartons + 2 free
   - *Shortage:* Balaji Distributors / Suresh / 5 oil packets / ₹300
4. Review the extracted commitment on the **Confirmation Screen**, edit any field if needed, and click **Confirm & Save**.
5. Copy or send the relationship-safe **WhatsApp Confirmation** via `wa.me` (if a supplier like Gupta Wholesale has no saved phone, enter one inline or open the WhatsApp share picker).
6. Switch to **Pending** to see commitments grouped by supplier, refresh the page to verify `localStorage` persistence, send a reminder, or click **Mark Adjusted** to move the item into settlement history and update **Total Recovered**.
7. Open **Suppliers** to inspect supplier-level pending/settled histories or add new distributors.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Voice Input:** Browser Web Speech API (`en-IN` / `hi-IN`) with clickable Hinglish fallback scenarios
- **Extraction:** Deterministic local Hinglish/Hindi/English parser (`src/utils/parser.ts`) — zero paid APIs
- **Persistence:** Browser `localStorage` (`saathi_parchee_state_v1`)
- **Messaging:** WhatsApp `wa.me` deep links + clipboard copy
- **Container:** Multi-stage Docker + Nginx serving on port `3000`
