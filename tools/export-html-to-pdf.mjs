import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.error('Missing dependency: playwright');
  console.error('Install with: npm install playwright');
  process.exit(1);
}

const inputArg = process.argv[2];
const outputArg = process.argv[3];

if (!inputArg || !outputArg) {
  console.error('Usage: node tools/export-html-to-pdf.mjs <input.html> <output.pdf>');
  process.exit(1);
}

const inputPath = path.resolve(inputArg);
const outputPath = path.resolve(outputArg);

await mkdir(path.dirname(outputPath), { recursive: true });

const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(pathToFileURL(inputPath).href, { waitUntil: 'networkidle' });
  await page.emulateMedia({ media: 'print' });

  await page.pdf({
    path: outputPath,
    printBackground: true,
    preferCSSPageSize: true,
    width: '13.333in',
    height: '7.5in',
    margin: { top: '0in', right: '0in', bottom: '0in', left: '0in' },
  });

  console.log(`PDF written to: ${outputPath}`);
} finally {
  await browser.close();
}
