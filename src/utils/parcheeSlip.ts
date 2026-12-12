import { Commitment } from '../types';
import { formatINR, formatShortDate } from './format';

export interface ParcheeSlipRow {
  label: string;
  value: string;
}

export interface ParcheeSlipData {
  title: string;
  subtitle: string;
  statusLabel: 'SETTLED' | 'PENDING';
  amountHighlight: string;
  rows: ParcheeSlipRow[];
  footerNote: string;
}

export function buildParcheeSlipFilename(commitment: Commitment): string {
  const slug = (commitment.supplierName || 'supplier')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);
  const datePart = commitment.dateRecorded.slice(0, 10) || 'parchee';
  return `saathi-parchee-${slug || 'slip'}-${datePart}.png`;
}

export function getParcheeSlipData(commitment: Commitment): ParcheeSlipData {
  const isSettled = commitment.status === 'settled';
  const amountHighlight =
    commitment.amountPromised !== undefined && commitment.amountPromised > 0
      ? formatINR(commitment.amountPromised)
      : commitment.quantity?.trim() || 'Adjustment';

  const rows: ParcheeSlipRow[] = [
    { label: 'Supplier', value: commitment.supplierName },
    { label: 'Item / Issue', value: commitment.productOrIssue },
    { label: 'Promise', value: commitment.commitmentText },
    { label: 'Expected By', value: commitment.expectedSettlement || 'Next Bill' },
    { label: 'Recorded', value: formatShortDate(commitment.dateRecorded) },
  ];

  if (commitment.salespersonName?.trim()) {
    rows.push({ label: 'Salesperson', value: commitment.salespersonName.trim() });
  }

  return {
    title: 'SAATHI PARCHEE',
    subtitle: 'Digital Counter Commitment Slip',
    statusLabel: isSettled ? 'SETTLED' : 'PENDING',
    amountHighlight,
    rows,
    footerNote: 'Verified via Saathi Parchee · Keep for bill settlement',
  };
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.length > 0) {
    const joined = lines.join(' ');
    if (joined.length < text.trim().length) {
      lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, -1)}…`;
    }
  }
  return lines.length > 0 ? lines : ['—'];
}

export async function renderParcheeSlipDataUrl(commitment: Commitment): Promise<string> {
  const slip = getParcheeSlipData(commitment);

  const width = 760;
  const height = 560;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Outer warm paper background
  ctx.fillStyle = '#F6F2EA';
  ctx.fillRect(0, 0, width, height);

  // Card container
  const pad = 28;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;
  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle = '#DDD5C7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, cardH, 22);
  ctx.fill();
  ctx.stroke();

  // Top header band
  ctx.fillStyle = '#1D1B18';
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, 92, [22, 22, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#FFFDF9';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(slip.title, pad + 28, pad + 44);

  ctx.fillStyle = '#CFC7B8';
  ctx.font = '500 14px system-ui, -apple-system, sans-serif';
  ctx.fillText(slip.subtitle, pad + 28, pad + 68);

  // Status badge on header right
  const isSettled = slip.statusLabel === 'SETTLED';
  ctx.fillStyle = isSettled ? '#059669' : '#D97706';
  ctx.beginPath();
  ctx.roundRect(width - pad - 134, pad + 27, 108, 36, 18);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(slip.statusLabel, width - pad - 80, pad + 50);
  ctx.textAlign = 'left';

  // Highlight amount / quantity box
  const boxY = pad + 114;
  ctx.fillStyle = '#F7F3EB';
  ctx.strokeStyle = '#E5DDD0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(pad + 28, boxY, cardW - 56, 74, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#716A5E';
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.fillText('PROMISED VALUE / ADJUSTMENT', pad + 46, boxY + 26);

  ctx.fillStyle = '#0D9488';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(slip.amountHighlight, pad + 46, boxY + 58);

  // Key-value rows
  let y = boxY + 104;
  const labelX = pad + 28;
  const valueX = pad + 178;
  const maxValueW = cardW - 206;

  for (const row of slip.rows) {
    ctx.fillStyle = '#716A5E';
    ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(row.label.toUpperCase(), labelX, y);

    ctx.fillStyle = '#1D1B18';
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    const wrapped = wrapLines(ctx, row.value, maxValueW, 2);
    wrapped.forEach((line, idx) => {
      ctx.fillText(line, valueX, y + idx * 21);
    });

    y += wrapped.length > 1 ? 52 : 34;

    // Subtle divider
    ctx.strokeStyle = '#EFE9DD';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(labelX, y - 14);
    ctx.lineTo(width - pad - 28, y - 14);
    ctx.stroke();
  }

  // Footer
  ctx.fillStyle = '#716A5E';
  ctx.font = '500 12px system-ui, -apple-system, sans-serif';
  ctx.fillText(slip.footerNote, pad + 28, height - pad - 20);

  return canvas.toDataURL('image/png');
}

export async function dataUrlToPngFile(dataUrl: string, filename: string): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: 'image/png' });
}
