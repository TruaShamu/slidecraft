/**
 * _helpers.js — Reusable slide builder functions for PptxGenJS
 *
 * Usage in _render.js:
 *   const h = require('./_helpers.js');
 *   const pres = h.createPres('My Deck', 'Author');
 *   h.addTitleSlide(pres, { title: 'Hello', subtitle: 'World', theme });
 *   h.addBulletsSlide(pres, { heading: 'Key Points', bullets: [...], theme });
 *   await pres.writeFile({ fileName: 'output.pptx' });
 *
 * Theme object shape:
 *   { dark, primary, accent, bg, text, muted, mutedOnDark, white, headFont, bodyFont }
 *   All colors are 6-digit hex WITHOUT '#'
 *
 * mutedOnDark: optional, for muted text on dark slides (default: '999999')
 * mutedOnLight: optional, for captions on light slides (default: muted or '666666')
 */

const pptxgen = require("pptxgenjs");
const imageSize = require("image-size");

// ─── Presentation factory ──────────────────────────────────

function createPres(title, author) {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9"; // 10" × 5.625"
  pres.title = title || "";
  pres.author = author || "motiondesigner";
  return pres;
}

// ─── Image utilities ───────────────────────────────────────

/**
 * Read image dimensions and compute proper placement within a box.
 * PptxGenJS's sizing:contain is broken — use this instead.
 *
 * @param {string} imagePath - path to image file
 * @param {number} boxW - available width (inches)
 * @param {number} boxH - available height (inches)
 * @param {number} boxX - box left edge (inches)
 * @param {number} boxY - box top edge (inches)
 * @returns {{ x, y, w, h }} — position and size preserving aspect ratio, centered in box
 */
function fitImage(imagePath, boxW, boxH, boxX = 0, boxY = 0) {
  const dims = imageSize(imagePath);
  const imgAR = dims.width / dims.height;
  const boxAR = boxW / boxH;

  let w, h;
  if (imgAR > boxAR) {
    // wider than box — constrained by width
    w = boxW;
    h = boxW / imgAR;
  } else {
    // taller than box — constrained by height
    h = boxH;
    w = boxH * imgAR;
  }

  return {
    x: boxX + (boxW - w) / 2,
    y: boxY + (boxH - h) / 2,
    w,
    h,
  };
}

/**
 * Get image aspect ratio.
 * @param {string} imagePath
 * @returns {number} width/height ratio
 */
function getImageAR(imagePath) {
  const dims = imageSize(imagePath);
  return dims.width / dims.height;
}

// Slide AR for reference (16:9)
const SLIDE_AR = 10 / 5.625; // ~1.78

/**
 * Check if an image is suitable for a slide layout.
 * Returns a recommendation based on how far the image AR diverges from the slide AR.
 *
 * @param {string} imagePath
 * @returns {{ ar: number, fit: 'good'|'tight'|'poor', reason: string }}
 *   - good:  AR within 0.5–3.0× of slide AR. Standard helpers work fine.
 *   - tight: AR diverges enough that standard helpers waste >40% of the box.
 *            Consider full-width or full-bleed layouts.
 *   - poor:  AR is extreme (very tall portrait or ultra-wide panoramic).
 *            Replace with different content, crop to a detail, or HTML-only.
 */
function checkImageFit(imagePath) {
  const ar = getImageAR(imagePath);
  const ratio = ar / SLIDE_AR; // >1 = wider than slide, <1 = taller

  if (ratio >= 0.45 && ratio <= 2.5) {
    return { ar, fit: 'good', reason: `AR ${ar.toFixed(2)} — standard layout works` };
  }
  if (ratio >= 0.25 && ratio < 0.45) {
    return { ar, fit: 'tight', reason: `AR ${ar.toFixed(2)} — tall portrait, consider full-bleed or crop` };
  }
  if (ratio > 2.5 && ratio <= 4.0) {
    return { ar, fit: 'tight', reason: `AR ${ar.toFixed(2)} — very wide, use full-width layout` };
  }
  // Extreme cases
  if (ratio < 0.25) {
    return { ar, fit: 'poor', reason: `AR ${ar.toFixed(2)} — too tall for slides. Replace content, crop detail, or skip for PPTX` };
  }
  return { ar, fit: 'poor', reason: `AR ${ar.toFixed(2)} — too wide for any layout. Crop or replace.` };
}

// ─── Presentation factory ──────────────────────────────────

function createPres(title, author) {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9"; // 10" × 5.625"
  pres.title = title || "";
  pres.author = author || "motiondesigner";
  return pres;
}

// ─── Shadow factory (never reuse objects) ──────────────────

const shadow = () => ({
  type: "outer", color: "000000", blur: 6, offset: 2, angle: 135, opacity: 0.1,
});

// ─── Slide: Title ──────────────────────────────────────────

function addTitleSlide(pres, { title, subtitle, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.dark };
  const mutedOnDark = theme.mutedOnDark || '999999';

  slide.addText(title, {
    x: 0.8, y: 1.0, w: 8.4, h: 2.0,
    fontSize: 36, fontFace: theme.headFont, color: theme.white,
    bold: true, align: "left", valign: "middle", shrinkText: true,
  });

  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.8, y: 3.2, w: 8.4, h: 1.4,
      fontSize: 18, fontFace: theme.bodyFont, color: mutedOnDark,
      align: "left", valign: "top",
    });
  }

  return slide;
}

// ─── Slide: Section divider ────────────────────────────────

function addSectionSlide(pres, { title, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.dark };

  slide.addText(title, {
    x: 0.8, y: 2.0, w: 8.4, h: 1.2,
    fontSize: 36, fontFace: theme.headFont, color: theme.white,
    bold: true, align: "left", valign: "middle", shrinkText: true,
  });

  return slide;
}

// ─── Slide: Bullets ────────────────────────────────────────

function addBulletsSlide(pres, { heading, bullets, notes, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.bg };

  slide.addText(heading, {
    x: 0.8, y: 0.4, w: 8.4, h: 0.8,
    fontSize: 28, fontFace: theme.headFont, color: theme.text,
    bold: true, align: "left", valign: "middle",
  });

  const bulletItems = bullets.map((b, i) => ({
    text: b,
    options: {
      bullet: true, breakLine: i < bullets.length - 1,
      fontSize: 16, fontFace: theme.bodyFont, color: theme.text,
      paraSpaceAfter: 8,
    },
  }));

  slide.addText(bulletItems, {
    x: 0.8, y: 1.4, w: 8.4, h: 3.6, valign: "top",
  });

  if (notes) slide.addNotes(notes);
  return slide;
}

// ─── Slide: Stat cards ─────────────────────────────────────

function addStatCardsSlide(pres, { heading, stats, notes, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.bg };

  if (heading) {
    slide.addText(heading, {
      x: 0.8, y: 0.4, w: 8.4, h: 0.8,
      fontSize: 28, fontFace: theme.headFont, color: theme.text,
      bold: true, align: "left",
    });
  }

  const count = Math.min(stats.length, 4);
  const gap = 0.2;
  const cardW = (8.4 - (count - 1) * gap) / count;
  const startY = heading ? 1.5 : 1.0;

  stats.slice(0, 4).forEach((stat, i) => {
    const x = 0.8 + i * (cardW + gap);

    // Card background
    slide.addShape(pres.shapes.RECTANGLE, {
      x, y: startY, w: cardW, h: 2.8,
      fill: { color: theme.white }, shadow: shadow(),
    });

    // Accent bar top
    slide.addShape(pres.shapes.RECTANGLE, {
      x, y: startY, w: cardW, h: 0.06, fill: { color: theme.accent },
    });

    // Value — sized to fit card width
    slide.addText(String(stat.value), {
      x, y: startY + 0.3, w: cardW, h: 1.2,
      fontSize: 36, fontFace: theme.headFont, color: theme.accent,
      bold: true, align: "center", valign: "middle",
    });

    // Unit (optional)
    if (stat.unit) {
      slide.addText(stat.unit, {
        x, y: startY + 1.3, w: cardW, h: 0.5,
        fontSize: 14, fontFace: theme.bodyFont, color: theme.muted,
        align: "center", valign: "top",
      });
    }

    // Label
    slide.addText(stat.label, {
      x, y: startY + 1.8, w: cardW, h: 0.8,
      fontSize: 13, fontFace: theme.bodyFont, color: theme.text,
      align: "center", valign: "top",
    });
  });

  if (notes) slide.addNotes(notes);
  return slide;
}

// ─── Slide: Two-column ─────────────────────────────────────

function addTwoColumnSlide(pres, { heading, left, right, notes, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.bg };

  if (heading) {
    slide.addText(heading, {
      x: 0.8, y: 0.4, w: 8.4, h: 0.8,
      fontSize: 28, fontFace: theme.headFont, color: theme.text,
      bold: true, align: "left",
    });
  }

  const startY = heading ? 1.4 : 0.6;
  const colW = 4.0;
  const colH = heading ? 3.6 : 4.4;

  // Left column
  _addColumnContent(slide, { x: 0.8, y: startY, w: colW, h: colH, content: left, theme });

  // Right column
  _addColumnContent(slide, { x: 5.2, y: startY, w: colW, h: colH, content: right, theme });

  if (notes) slide.addNotes(notes);
  return slide;
}

function _addColumnContent(slide, { x, y, w, h, content, theme }) {
  const contentH = h || 3.0;
  if (content.heading) {
    slide.addText(content.heading, {
      x, y, w, h: 0.6,
      fontSize: 20, fontFace: theme.headFont, color: theme.primary || theme.text,
      bold: true, align: "left",
    });
  }

  const bodyH = contentH - (content.heading ? 0.7 : 0);
  if (content.bullets) {
    const items = content.bullets.map((b, i) => ({
      text: b,
      options: {
        bullet: true, breakLine: i < content.bullets.length - 1,
        fontSize: 14, fontFace: theme.bodyFont, color: theme.text,
        paraSpaceAfter: 6,
      },
    }));
    slide.addText(items, {
      x, y: y + (content.heading ? 0.7 : 0), w, h: bodyH, valign: "top",
    });
  }

  if (content.text) {
    slide.addText(content.text, {
      x, y: y + (content.heading ? 0.7 : 0), w, h: bodyH,
      fontSize: 14, fontFace: theme.bodyFont, color: theme.text,
      valign: "top",
    });
  }

  if (content.image) {
    slide.addImage({
      path: content.image, x, y: y + (content.heading ? 0.7 : 0),
      w, h: bodyH, sizing: { type: "contain", w, h: bodyH },
    });
  }
}

// ─── Slide: Quote ──────────────────────────────────────────

function addQuoteSlide(pres, { quote, attribution, notes, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.dark };
  const mutedOnDark = theme.mutedOnDark || '999999';

  // Large quotation mark
  slide.addText("\u201C", {
    x: 0.6, y: 0.8, w: 1.5, h: 1.5,
    fontSize: 120, fontFace: theme.headFont, color: theme.accent,
    bold: true, align: "left", valign: "top", transparency: 50,
  });

  slide.addText(quote, {
    x: 1.2, y: 1.5, w: 7.6, h: 2.5,
    fontSize: 24, fontFace: theme.headFont, color: theme.white,
    italic: true, align: "left", valign: "middle", shrinkText: true,
  });

  if (attribution) {
    slide.addText("\u2014 " + attribution, {
      x: 1.2, y: 4.0, w: 7.6, h: 0.6,
      fontSize: 16, fontFace: theme.bodyFont, color: mutedOnDark,
      align: "right", valign: "top",
    });
  }

  if (notes) slide.addNotes(notes);
  return slide;
}

// ─── Slide: Comparison ─────────────────────────────────────

function addComparisonSlide(pres, { heading, left, right, notes, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.bg };

  if (heading) {
    slide.addText(heading, {
      x: 0.8, y: 0.4, w: 8.4, h: 0.8,
      fontSize: 28, fontFace: theme.headFont, color: theme.text,
      bold: true, align: "left",
    });
  }

  const startY = heading ? 1.4 : 0.6;
  const cardH = heading ? 3.6 : 4.4;

  // Left card
  slide.addShape(pres.shapes.RECTANGLE, {
    x: 0.8, y: startY, w: 4.0, h: cardH,
    fill: { color: theme.white }, shadow: shadow(),
  });
  _addColumnContent(slide, {
    x: 1.0, y: startY + 0.2, w: 3.6, h: cardH - 0.4, content: left, theme,
  });

  // VS divider
  slide.addText("VS", {
    x: 4.5, y: startY + cardH / 2 - 0.4, w: 1.0, h: 0.8,
    fontSize: 16, fontFace: theme.headFont, color: theme.accent,
    bold: true, align: "center", valign: "middle",
  });

  // Right card
  slide.addShape(pres.shapes.RECTANGLE, {
    x: 5.2, y: startY, w: 4.0, h: cardH,
    fill: { color: theme.white }, shadow: shadow(),
  });
  _addColumnContent(slide, {
    x: 5.4, y: startY + 0.2, w: 3.6, h: cardH - 0.4, content: right, theme,
  });

  if (notes) slide.addNotes(notes);
  return slide;
}

// ─── Slide: Image + Text ───────────────────────────────────

function addImageTextSlide(pres, { heading, imagePath, imageData, text, bullets, imageLeft, notes, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.bg };

  const imgBoxX = imageLeft ? 0.5 : 5.0;
  const txtX = imageLeft ? 5.3 : 0.8;
  const imgBoxW = 4.3;

  if (heading) {
    slide.addText(heading, {
      x: 0.8, y: 0.4, w: 8.4, h: 0.8,
      fontSize: 28, fontFace: theme.headFont, color: theme.text,
      bold: true, align: "left",
    });
  }

  const startY = heading ? 1.4 : 0.6;
  const contentH = heading ? 3.6 : 4.4;

  // Image — use fitImage for proper aspect ratio
  if (imagePath) {
    const fit = fitImage(imagePath, imgBoxW, contentH, imgBoxX, startY);
    slide.addImage({ path: imagePath, ...fit });
  } else if (imageData) {
    slide.addImage({ data: imageData, x: imgBoxX, y: startY, w: imgBoxW, h: contentH });
  }

  // Text content
  if (text) {
    slide.addText(text, {
      x: txtX, y: startY, w: 4.0, h: contentH,
      fontSize: 15, fontFace: theme.bodyFont, color: theme.text,
      valign: "top",
    });
  }

  if (bullets) {
    const items = bullets.map((b, i) => ({
      text: b,
      options: {
        bullet: true, breakLine: i < bullets.length - 1,
        fontSize: 15, fontFace: theme.bodyFont, color: theme.text,
        paraSpaceAfter: 6,
      },
    }));
    slide.addText(items, {
      x: txtX, y: startY, w: 4.0, h: contentH, valign: "top",
    });
  }

  if (notes) slide.addNotes(notes);
  return slide;
}

// ─── Slide: Big statement ──────────────────────────────────

function addBigStatementSlide(pres, { statement, subtext, notes, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.dark };
  const mutedOnDark = theme.mutedOnDark || '999999';

  slide.addText(statement, {
    x: 0.8, y: 0.8, w: 8.4, h: 2.2,
    fontSize: 40, fontFace: theme.headFont, color: theme.white,
    bold: true, align: "center", valign: "middle", shrinkText: true,
  });

  if (subtext) {
    slide.addText(subtext, {
      x: 1.2, y: 3.2, w: 7.6, h: 1.6,
      fontSize: 18, fontFace: theme.bodyFont, color: mutedOnDark,
      align: "center", valign: "top",
    });
  }

  if (notes) slide.addNotes(notes);
  return slide;
}

// ─── Slide: Diagram (image-based) ──────────────────────────

function addDiagramSlide(pres, { heading, imagePath, imageData, caption, notes, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.bg };

  if (heading) {
    slide.addText(heading, {
      x: 0.8, y: 0.3, w: 8.4, h: 0.7,
      fontSize: 28, fontFace: theme.headFont, color: theme.text,
      bold: true, align: "left",
    });
  }

  const boxX = 0.8, boxW = 8.4;
  const boxY = heading ? 1.1 : 0.4;
  const boxH = heading ? (caption ? 3.4 : 3.8) : (caption ? 4.2 : 4.6);

  if (imagePath) {
    const fit = fitImage(imagePath, boxW, boxH, boxX, boxY);
    slide.addImage({ path: imagePath, ...fit });
  } else if (imageData) {
    // No fitImage for raw data — fall back to box dimensions
    slide.addImage({ data: imageData, x: boxX, y: boxY, w: boxW, h: boxH });
  }

  if (caption) {
    const mutedOnLight = theme.mutedOnLight || theme.muted || '666666';
    slide.addText(caption, {
      x: 0.8, y: boxY + boxH + 0.1, w: 8.4, h: 0.4,
      fontSize: 11, fontFace: theme.bodyFont, color: mutedOnLight,
      align: "center", italic: true,
    });
  }

  if (notes) slide.addNotes(notes);
  return slide;
}

// ─── Slide: Chart ──────────────────────────────────────────

function addChartSlide(pres, { heading, chartType, data, notes, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.bg };

  if (heading) {
    slide.addText(heading, {
      x: 0.8, y: 0.3, w: 8.4, h: 0.7,
      fontSize: 28, fontFace: theme.headFont, color: theme.text,
      bold: true, align: "left",
    });
  }

  const chartMap = {
    bar: pres.charts.BAR,
    line: pres.charts.LINE,
    pie: pres.charts.PIE,
    doughnut: pres.charts.DOUGHNUT,
  };

  slide.addChart(chartMap[chartType] || pres.charts.BAR, data, {
    x: 0.8, y: 1.2, w: 8.4, h: 3.8,
    barDir: "col",
    chartColors: [theme.accent, theme.primary, theme.muted],
    catAxisLabelColor: theme.muted,
    valAxisLabelColor: theme.muted,
    valGridLine: { color: "E2E8F0", size: 0.5 },
    catGridLine: { style: "none" },
    showLegend: data.length > 1,
    legendPos: "b",
    legendColor: theme.text,
  });

  if (notes) slide.addNotes(notes);
  return slide;
}

// ─── Slide: Code / Pseudocode ──────────────────────────────

function addCodeSlide(pres, { heading, code, language, notes, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.bg };

  if (heading) {
    slide.addText(heading, {
      x: 0.8, y: 0.3, w: 8.4, h: 0.7,
      fontSize: 28, fontFace: theme.headFont, color: theme.text,
      bold: true, align: "left",
    });
  }

  const codeY = heading ? 1.1 : 0.4;
  const codeH = heading ? 4.0 : 4.8;

  // Dark code block background
  slide.addShape(pres.shapes.RECTANGLE, {
    x: 0.6, y: codeY, w: 8.8, h: codeH,
    fill: { color: theme.dark },
  });

  // Optional language label
  if (language) {
    slide.addText(language, {
      x: 8.0, y: codeY + 0.1, w: 1.2, h: 0.35,
      fontSize: 9, fontFace: theme.bodyFont, color: theme.muted,
      align: "right", valign: "top",
    });
  }

  // Code text — monospace, line-by-line
  const lines = Array.isArray(code) ? code : code.split("\n");
  const codeItems = lines.slice(0, 12).map((line, i) => ({
    text: line,
    options: {
      breakLine: i < lines.length - 1,
      fontFace: "Consolas",
      fontSize: 13,
      color: theme.accent,
      paraSpaceAfter: 2,
    },
  }));

  slide.addText(codeItems, {
    x: 0.9, y: codeY + 0.3, w: 8.2, h: codeH - 0.5, valign: "top",
  });

  if (notes) slide.addNotes(notes);
  return slide;
}

// ─── Slide: Closing ────────────────────────────────────────

function addClosingSlide(pres, { title, subtitle, cta, notes, theme }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.dark };
  const mutedOnDark = theme.mutedOnDark || '999999';

  slide.addText(title || "Thank You", {
    x: 0.8, y: 1.5, w: 8.4, h: 1.5,
    fontSize: 42, fontFace: theme.headFont, color: theme.white,
    bold: true, align: "center", valign: "middle", shrinkText: true,
  });

  if (subtitle) {
    slide.addText(subtitle, {
      x: 1.5, y: 3.2, w: 7.0, h: 1.0,
      fontSize: 18, fontFace: theme.bodyFont, color: mutedOnDark,
      align: "center", valign: "top",
    });
  }

  if (cta) {
    slide.addText(cta, {
      x: 2.5, y: 4.2, w: 5.0, h: 0.6,
      fontSize: 16, fontFace: theme.bodyFont, color: theme.accent,
      align: "center", valign: "middle",
    });
  }

  if (notes) slide.addNotes(notes);
  return slide;
}

// ─── Exports ───────────────────────────────────────────────

module.exports = {
  createPres,
  fitImage,
  getImageAR,
  checkImageFit,
  addTitleSlide,
  addSectionSlide,
  addBulletsSlide,
  addStatCardsSlide,
  addTwoColumnSlide,
  addQuoteSlide,
  addComparisonSlide,
  addImageTextSlide,
  addBigStatementSlide,
  addDiagramSlide,
  addChartSlide,
  addCodeSlide,
  addClosingSlide,
};
