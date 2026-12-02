import { StoredFile, UserRole } from '../types';

/**
 * Generates crisp offline sample PNG images (using HTMLCanvasElement with SVG fallback)
 * and minimal valid PDF files so all demo records have real previews and downloadable blobs.
 */
export async function createDemoImageBlob(
  title: string,
  subtitle: string,
  lines: string[],
  accentColor = '#1E40AF',
  paperStyle: 'notebook' | 'textbook' | 'circular' = 'textbook'
): Promise<Blob> {
  const width = 820;
  const height = 1060;

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Background
      ctx.fillStyle = paperStyle === 'notebook' ? '#FFFDF7' : '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      // Subtle border
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, width - 36, height - 36);

      // Notebook ruled lines
      if (paperStyle === 'notebook') {
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.5;
        for (let y = 170; y < height - 60; y += 44) {
          ctx.beginPath();
          ctx.moveTo(96, y);
          ctx.lineTo(width - 44, y);
          ctx.stroke();
        }
        // Margin line
        ctx.strokeStyle = '#FCA5A5';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(92, 40);
        ctx.lineTo(92, height - 40);
        ctx.stroke();
      }

      // Header bar
      ctx.fillStyle = accentColor;
      ctx.fillRect(36, 36, width - 72, 92);

      // Demo watermark tag
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(width - 170, 52, 114, 28);
      ctx.fillStyle = '#92400E';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText('DEMO SAMPLE', width - 158, 71);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText(title.slice(0, 44), 56, 76);
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillStyle = '#DBEAFE';
      ctx.fillText(subtitle.slice(0, 64), 56, 108);

      // Content lines
      ctx.fillStyle = '#1E293B';
      const startX = paperStyle === 'notebook' ? 114 : 60;
      let y = 196;
      for (const line of lines) {
        if (line.startsWith('## ')) {
          ctx.font = 'bold 22px system-ui, sans-serif';
          ctx.fillStyle = accentColor;
          ctx.fillText(line.slice(3), startX, y);
          y += 44;
          ctx.fillStyle = '#1E293B';
        } else {
          ctx.font = paperStyle === 'notebook' ? 'italic 20px Georgia, serif' : '19px system-ui, sans-serif';
          ctx.fillText(line, startX, y);
          y += 44;
        }
      }

      // Footer
      ctx.fillStyle = '#64748B';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText('EduBridge Offline Demo Asset • Stored in IndexedDB', 56, height - 42);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob) return blob;
    }
  }

  // Fallback SVG blob
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><rect width="800" height="1000" fill="#fff"/><rect x="20" y="20" width="760" height="90" fill="${accentColor}"/><text x="40" y="75" fill="#fff" font-size="24" font-family="sans-serif">${title}</text></svg>`;
  return new Blob([svg], { type: 'image/svg+xml' });
}

/**
 * Creates a valid, readable single-page PDF blob offline without external dependencies.
 */
export function createDemoPdfBlob(title: string, bodyLines: string[]): Blob {
  const escapePdf = (s: string) =>
    s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[^\x20-\x7E]/g, ' ');

  const commands: string[] = [
    'BT',
    '/F1 18 Tf',
    '50 760 Td',
    `(${escapePdf(title)}) Tj`,
    '/F1 11 Tf',
    '0 -28 Td',
    '(EduBridge Offline Demo Document - India <-> IHS Dubai) Tj',
    '0 -24 Td',
  ];

  for (const line of bodyLines.slice(0, 28)) {
    commands.push(`(${escapePdf(line)}) Tj`);
    commands.push('0 -18 Td');
  }
  commands.push('ET');

  const streamContent = commands.join('\n');
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n',
    `4 0 obj << /Length ${streamContent.length} >> stream\n${streamContent}\nendstream endobj\n`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function createDemoHtmlPresentationBlob(title: string, subject: string): Blob {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 0; background: #0F172A; color: #F8FAFC; padding: 32px; }
  .slide { max-width: 760px; margin: 0 auto 24px; background: #1E293B; border: 1px solid #334155; border-radius: 16px; padding: 28px; }
  .badge { display: inline-block; background: #2563EB; color: #fff; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 99px; }
  h1 { margin: 12px 0 8px; font-size: 26px; }
  h2 { color: #93C5FD; font-size: 18px; margin-top: 0; }
  ul { line-height: 1.7; color: #CBD5E1; }
  .formula { background: #0F172A; border-left: 4px solid #F59E0B; padding: 12px 16px; border-radius: 8px; font-family: monospace; font-size: 16px; margin-top: 12px; }
</style>
</head>
<body>
  <div class="slide">
    <span class="badge">DEMO PRESENTATION • ${subject.toUpperCase()}</span>
    <h1>${title}</h1>
    <p>Prepared for IHS Dubai Tuition Session • Interactive Safe Preview</p>
  </div>
  <div class="slide">
    <h2>Key Concepts Covered</h2>
    <ul>
      <li>Standard form of a quadratic equation: ax² + bx + c = 0 (a ≠ 0)</li>
      <li>Discriminant D = b² - 4ac determines the nature of roots</li>
      <li>D &gt; 0: Two distinct real roots • D = 0: Equal roots • D &lt; 0: No real roots</li>
    </ul>
    <div class="formula">x = (-b ± √(b² - 4ac)) / (2a)</div>
  </div>
</body>
</html>`;
  return new Blob([html], { type: 'text/html' });
}

export function buildStoredFileRecord(
  id: string,
  name: string,
  blob: Blob,
  category: string,
  uploadedBy: UserRole
): StoredFile {
  return {
    id,
    name,
    mimeType: blob.type || 'application/octet-stream',
    size: blob.size,
    blob,
    category,
    uploadedBy,
    createdAt: new Date().toISOString(),
    isDemo: true,
  };
}
