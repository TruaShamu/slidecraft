#!/usr/bin/env node
/**
 * check-contrast.js — WCAG contrast ratio checker
 *
 * Usage:
 *   node check-contrast.js <fg> <bg>
 *   node check-contrast.js <fg1> <bg1> <fg2> <bg2> ...
 *
 * Examples:
 *   node check-contrast.js 1a1a1a FFFFFF
 *   node check-contrast.js 1a1a1a FFFFFF  0066ff 1e1e1e  00ffff 1e1e1e
 */

const args = process.argv.slice(2).map(c => c.replace(/^#/, ''));

if (args.length < 2 || args.length % 2 !== 0) {
  console.error('Usage: node check-contrast.js <fg> <bg> [<fg> <bg> ...]');
  console.error('  e.g. node check-contrast.js 1a1a1a FFFFFF 0066ff 1e1e1e');
  process.exit(1);
}

function luminance(hex) {
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const sRGB = [r, g, b].map(c =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2];
}

let allPass = true;

for (let i = 0; i < args.length; i += 2) {
  const fg = args[i], bg = args[i + 1];
  if (fg.length !== 6 || bg.length !== 6) {
    console.error(`Invalid pair: ${fg} / ${bg} — need 6-digit hex`);
    allPass = false;
    continue;
  }
  const L1 = luminance(fg), L2 = luminance(bg);
  const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
  const aa = ratio >= 4.5, aaLarge = ratio >= 3.0, aaa = ratio >= 7.0;
  const level = aaa ? 'AAA' : aa ? 'AA' : aaLarge ? 'AA-large' : 'FAIL';
  const icon = aa ? '✅' : aaLarge ? '⚠️' : '❌';
  if (!aa) allPass = false;
  console.log(`${icon} #${fg} on #${bg} → ${ratio.toFixed(2)}:1 [${level}]`);
}

process.exit(allPass ? 0 : 1);
