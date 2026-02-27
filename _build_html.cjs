#!/usr/bin/env node
/**
 * _build_html.cjs — Assembles slide partials into a single HTML presentation.
 *
 * Usage:
 *   node _build_html.cjs [options]
 *
 * Options:
 *   -s, --slides <dir>     Slides directory (default: ./_slides)
 *   -t, --theme  <file>    Theme JSON file  (default: ./_html_theme.json)
 *   -o, --output <file>    Output HTML file (default: ./output.html)
 *   --shell      <file>    Shell template   (default: ./_html_shell.html)
 */

const fs = require('fs');
const path = require('path');

// ── CLI args ────────────────────────────────────────────────────────
function parseArgs(argv) {
    const args = {
        slides: './_slides',
        theme: './_html_theme.json',
        output: './output.html',
        shell: './_html_shell.html',
    };
    for (let i = 2; i < argv.length; i++) {
        switch (argv[i]) {
            case '-s': case '--slides': args.slides = argv[++i]; break;
            case '-t': case '--theme':  args.theme  = argv[++i]; break;
            case '-o': case '--output': args.output = argv[++i]; break;
            case '--shell':             args.shell  = argv[++i]; break;
        }
    }
    return args;
}

// ── Read & sort slide partials ──────────────────────────────────────
function readSlides(dir) {
    if (!fs.existsSync(dir)) {
        console.error(`❌ Slides directory not found: ${dir}`);
        process.exit(1);
    }
    const files = fs.readdirSync(dir)
        .filter(f => f.endsWith('.html'))
        .sort(); // lexicographic — 01-, 02-, etc.

    if (files.length === 0) {
        console.error(`❌ No .html files found in ${dir}`);
        process.exit(1);
    }

    console.log(`📂 Found ${files.length} slide partials:`);
    const parts = files.map(f => {
        console.log(`   ${f}`);
        return fs.readFileSync(path.join(dir, f), 'utf-8').trim();
    });
    return parts;
}

// ── Read theme ──────────────────────────────────────────────────────
function readTheme(file) {
    if (!fs.existsSync(file)) {
        console.warn(`⚠️  Theme file not found: ${file} — using empty theme`);
        return { title: 'Presentation', fonts: '', css: '', extraHead: '' };
    }
    const raw = JSON.parse(fs.readFileSync(file, 'utf-8'));
    return {
        title:     raw.title     || 'Presentation',
        fonts:     raw.fonts     || '',
        css:       raw.css       || '',
        extraHead: raw.extraHead || '',
    };
}

// ── Build ───────────────────────────────────────────────────────────
function build() {
    const args = parseArgs(process.argv);

    // Read shell template
    const shellPath = path.resolve(args.shell);
    if (!fs.existsSync(shellPath)) {
        console.error(`❌ Shell template not found: ${shellPath}`);
        process.exit(1);
    }
    let html = fs.readFileSync(shellPath, 'utf-8');

    // Read theme
    const theme = readTheme(path.resolve(args.theme));

    // Read slides
    const slides = readSlides(path.resolve(args.slides));

    // Build font links
    let fontHtml = '';
    if (theme.fonts) {
        // Support both a URL string and a full <link> tag
        if (theme.fonts.startsWith('<')) {
            fontHtml = theme.fonts;
        } else {
            fontHtml = `<link href="${theme.fonts}" rel="stylesheet">`;
        }
    }

    // Assemble
    html = html.replace('{{TITLE}}',     theme.title);
    html = html.replace('{{FONTS}}',     fontHtml);
    html = html.replace('{{EXTRA_HEAD}}', theme.extraHead || '');
    html = html.replace('{{THEME_CSS}}', theme.css);
    html = html.replace('{{SLIDES}}',   slides.join('\n\n'));

    // Write output
    const outPath = path.resolve(args.output);
    fs.writeFileSync(outPath, html, 'utf-8');

    const sizeKB = (Buffer.byteLength(html, 'utf-8') / 1024).toFixed(1);
    console.log(`\n✅ Built → ${path.basename(outPath)} (${slides.length} slides, ${sizeKB} KB)`);
}

build();
