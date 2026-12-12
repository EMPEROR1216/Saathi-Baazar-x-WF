import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runGeminiVisionOcr } from './geminiOcr.mjs';
import { fetchNaturalTtsAudio } from './ttsHelper.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT_DIR = resolve(__dirname, '..');
const DIST_DIR = join(ROOT_DIR, 'dist');
const DATA_DIR = join(__dirname, 'data');
const DB_PATH = join(DATA_DIR, 'db.json');
const PORT = Number(process.env.PORT || 3000);

function daysAgoIso(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function getDemoSeed() {
  return {
    suppliers: [
      {
        id: 'sup-sharma',
        name: 'Sharma Distributor',
        contactName: 'Ramesh',
        phone: '919876543210',
        category: 'FMCG & Biscuits',
        createdAt: daysAgoIso(30),
      },
      {
        id: 'sup-gupta',
        name: 'Gupta Wholesale',
        contactName: 'Sales representative',
        phone: '',
        category: 'Beverages & Bulk Packs',
        createdAt: daysAgoIso(25),
      },
      {
        id: 'sup-balaji',
        name: 'Balaji Distributors',
        contactName: 'Suresh',
        phone: '919811122334',
        category: 'Edible Oil & Staples',
        createdAt: daysAgoIso(20),
      },
    ],
    commitments: [
      {
        id: 'com-demo-1',
        supplierId: 'sup-sharma',
        supplierName: 'Sharma Distributor',
        salespersonName: 'Ramesh',
        productOrIssue: 'Britannia Marie cartons crushed in transit',
        quantity: '1 carton',
        amountPromised: 420,
        commitmentText: 'Adjust ₹420 in the next order',
        expectedSettlement: 'Next order',
        type: 'damage_adjustment',
        dateRecorded: daysAgoIso(2),
        status: 'pending',
        sourceTranscript:
          'Sharma distributor ke Ramesh bhai ne bola 1 crushed Britannia Marie carton ke 420 rupaye next order mein adjust kar denge.',
      },
      {
        id: 'com-demo-2',
        supplierId: 'sup-balaji',
        supplierName: 'Balaji Distributors',
        salespersonName: 'Suresh',
        productOrIssue: 'Mustard Oil 1L seal leaked',
        quantity: '2 pouches',
        amountPromised: 350,
        commitmentText: '₹350 credited in bill',
        expectedSettlement: 'Next bill',
        type: 'damage_adjustment',
        dateRecorded: daysAgoIso(5),
        status: 'settled',
        settledAt: daysAgoIso(1),
        amountRecovered: 350,
        whatsappSentAt: daysAgoIso(5),
      },
    ],
  };
}

let writeQueue = Promise.resolve();

async function ensureDb() {
  await mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await readFile(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.suppliers) && Array.isArray(parsed.commitments)) {
      return parsed;
    }
  } catch {
    // Seed fresh db.json when missing or unreadable.
  }
  const seed = getDemoSeed();
  await writeFile(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
  return seed;
}

function withDbLock(task) {
  const next = writeQueue.then(async () => {
    const db = await ensureDb();
    const result = await task(db);
    await writeFile(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
    return result;
  });
  writeQueue = next.catch(() => {});
  return next;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 5 * 1024 * 1024) {
      throw new Error('Payload too large');
    }
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  return text ? JSON.parse(text) : {};
}

async function handleApi(req, res, pathname) {
  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, mode: 'file-store' });
  }

  if (req.method === 'GET' && pathname === '/api/tts') {
    const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    const text = reqUrl.searchParams.get('text') || '';
    const lang = reqUrl.searchParams.get('lang') || 'en-IN';
    if (!text.trim()) {
      return sendJson(res, 400, { error: 'text query param required' });
    }
    const audioBuf = await fetchNaturalTtsAudio(text, lang);
    res.writeHead(200, {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'public, max-age=3600',
    });
    res.end(audioBuf);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/ocr') {
    const body = await readBody(req);
    const apiKey = process.env.GEMINI_API_KEY || '';
    const imageDataUrl = typeof body?.imageDataUrl === 'string' ? body.imageDataUrl : '';
    if (!imageDataUrl) {
      return sendJson(res, 400, { error: 'imageDataUrl is required' });
    }
    if (!apiKey) {
      return sendJson(res, 200, { available: false, text: '' });
    }
    const result = await runGeminiVisionOcr(imageDataUrl, apiKey);
    return sendJson(res, 200, result);
  }

  if (req.method === 'GET' && pathname === '/api/state') {
    const db = await ensureDb();
    return sendJson(res, 200, db);
  }

  if (req.method === 'POST' && pathname === '/api/demo/reset') {
    const seed = await withDbLock(async (db) => {
      const fresh = getDemoSeed();
      db.suppliers = fresh.suppliers;
      db.commitments = fresh.commitments;
      return db;
    });
    return sendJson(res, 200, seed);
  }

  if (req.method === 'POST' && pathname === '/api/commitments') {
    const body = await readBody(req);
    const incoming = Array.isArray(body.commitments) ? body.commitments : [];
    const incomingSuppliers = Array.isArray(body.suppliers) ? body.suppliers : [];

    const updated = await withDbLock(async (db) => {
      for (const sup of incomingSuppliers) {
        const idx = db.suppliers.findIndex((s) => s.id === sup.id);
        if (idx >= 0) {
          db.suppliers[idx] = sup;
        } else {
          db.suppliers.push(sup);
        }
      }
      for (let i = incoming.length - 1; i >= 0; i -= 1) {
        const record = incoming[i];
        if (!db.commitments.some((c) => c.id === record.id)) {
          db.commitments.unshift(record);
        }
      }
      return db;
    });

    return sendJson(res, 201, updated);
  }

  const settleMatch = pathname.match(/^\/api\/commitments\/([^/]+)\/settle$/);
  if (req.method === 'PATCH' && settleMatch) {
    const id = decodeURIComponent(settleMatch[1]);
    const body = await readBody(req);
    const amountRecovered = Number(body.amountRecovered ?? 0);
    const settledAt = body.settledAt || new Date().toISOString();

    const updated = await withDbLock(async (db) => {
      db.commitments = db.commitments.map((c) =>
        c.id === id
          ? {
              ...c,
              status: 'settled',
              settledAt,
              amountRecovered: Number.isFinite(amountRecovered) ? amountRecovered : 0,
            }
          : c
      );
      return db;
    });
    return sendJson(res, 200, updated);
  }

  const waMatch = pathname.match(/^\/api\/commitments\/([^/]+)\/whatsapp$/);
  if (req.method === 'PATCH' && waMatch) {
    const id = decodeURIComponent(waMatch[1]);
    const now = new Date().toISOString();
    const updated = await withDbLock(async (db) => {
      db.commitments = db.commitments.map((c) =>
        c.id === id ? { ...c, whatsappSentAt: now } : c
      );
      return db;
    });
    return sendJson(res, 200, updated);
  }

  if (req.method === 'POST' && pathname === '/api/suppliers') {
    const supplier = await readBody(req);
    const updated = await withDbLock(async (db) => {
      if (supplier?.id && !db.suppliers.some((s) => s.id === supplier.id)) {
        db.suppliers.unshift(supplier);
      }
      return db;
    });
    return sendJson(res, 201, updated);
  }

  const supMatch = pathname.match(/^\/api\/suppliers\/([^/]+)$/);
  if (req.method === 'PATCH' && supMatch) {
    const id = decodeURIComponent(supMatch[1]);
    const body = await readBody(req);
    const updated = await withDbLock(async (db) => {
      db.suppliers = db.suppliers.map((s) =>
        s.id === id ? { ...s, phone: String(body.phone ?? '').trim() } : s
      );
      return db;
    });
    return sendJson(res, 200, updated);
  }

  return sendJson(res, 404, { error: 'Not found' });
}

async function serveStatic(res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const candidate = resolve(DIST_DIR, `.${safePath}`);
  if (!candidate.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  try {
    const content = await readFile(candidate);
    const ext = extname(candidate).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  } catch {
    try {
      const indexHtml = await readFile(join(DIST_DIR, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(indexHtml);
    } catch {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Build not found. Run npm run build first.');
    }
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url.pathname);
      return;
    }
    await serveStatic(res, url.pathname);
  } catch (err) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : 'Server error' });
  }
});

ensureDb().then(() => {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Saathi Parchee server listening on http://localhost:${PORT}`);
  });
});
