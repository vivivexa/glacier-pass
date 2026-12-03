// scenery.js — everything that is not road surface or cars: the sky, parallax peaks and
// lake backdrop, the roadside sprites (pines, banks, rocks, chevrons, signs, flags) and
// the start / checkpoint gantries. All vector-drawn; the game ships no image files.

// ---- backdrop: sky gradient, sun, two parallax peak layers and the lake band ----
export function drawBackdrop(ctx, width, height, palette, skyOffset, hillOffset, timeMs) {
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.62);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(0.55, palette.skyMid);
  sky.addColorStop(1, palette.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  // Sun with a soft halo.
  const sunX = width * 0.78;
  const sunY = height * 0.16;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  halo.addColorStop(0, palette.sun);
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = palette.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
  drawPeakLayer(ctx, width, height, palette.farPeak, palette.snowCap, skyOffset * 0.35, height * 0.46, 130, 11);
  drawPeakLayer(ctx, width, height, palette.nearPeak, palette.snowCap, hillOffset * 0.6, height * 0.52, 95, 7);
  // The glacier lake / sea band shimmering at the horizon.
  const lakeY = height * 0.505;
  const lakeGrad = ctx.createLinearGradient(0, lakeY, 0, lakeY + 26);
  lakeGrad.addColorStop(0, palette.lake);
  lakeGrad.addColorStop(1, palette.lakeDeep);
  ctx.fillStyle = lakeGrad;
  ctx.fillRect(0, lakeY, width, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const sx = ((i * 173 + Math.floor(timeMs / 90) * 3) % width + width) % width;
    ctx.fillRect(sx, lakeY + 3 + ((i * 7) % 14), 14 + (i % 4) * 6, 2);
  }
}

function drawPeakLayer(ctx, width, height, color, capColor, offset, baseY, peakH, count) {
  const span = width / count;
  const shift = ((offset % span) + span) % span;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-span, baseY);
  for (let i = -1; i <= count + 1; i++) {
    const px = i * span - shift;
    const peakY = baseY - peakH * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.39)));
    ctx.lineTo(px + span * 0.5, peakY);
    ctx.lineTo(px + span, baseY);
  }
  ctx.lineTo(width + span, height * 0.6);
  ctx.lineTo(-span, height * 0.6);
  ctx.closePath();
  ctx.fill();
  // Snow caps on the tallest tips.
  ctx.fillStyle = capColor;
  for (let i = -1; i <= count + 1; i++) {
    const px = i * span - shift + span * 0.5;
    const peakY = baseY - peakH * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.39)));
    if (peakY < baseY - peakH * 0.72) {
      ctx.beginPath();
      ctx.moveTo(px - 14, peakY + 22);
      ctx.lineTo(px, peakY);
      ctx.lineTo(px + 14, peakY + 22);
      ctx.lineTo(px + 5, peakY + 15);
      ctx.lineTo(px, peakY + 20);
      ctx.lineTo(px - 5, peakY + 15);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// ---- roadside sprites, drawn as vector shapes so the game ships no image files ----
export function drawSprite(ctx, palette, sprite, x, y, scale, width) {
  // scale is CAMERA_DEPTH / distance; a sprite's pixel size is its world size projected:
  // worldSize * scale * (width / 2). Per-kind factors keep signs smaller than pines.
  const kindFactor = { pine: 1, bank: 0.85, rock: 0.6, chevron: 0.5, sign: 0.55, flag: 0.6 }[sprite.kind] || 1;
  const s = scale * width * 0.5 * 520 * (sprite.scale || 1) * kindFactor;
  if (s < 2) return;
  if (sprite.kind === 'pine') drawPine(ctx, palette, x, y, s);
  else if (sprite.kind === 'bank') drawBank(ctx, palette, x, y, s);
  else if (sprite.kind === 'rock') drawRock(ctx, palette, x, y, s);
  else if (sprite.kind === 'chevron') drawChevron(ctx, x, y, s, sprite.dir);
  else if (sprite.kind === 'sign') drawSign(ctx, palette, x, y, s);
  else if (sprite.kind === 'flag') drawFlag(ctx, x, y, s);
}

function drawPine(ctx, palette, x, y, s) {
  const h = s * 2.6;
  const w = s * 1.15;
  ctx.fillStyle = palette.trunk;
  ctx.fillRect(x - s * 0.09, y - h * 0.18, s * 0.18, h * 0.18);
  ctx.fillStyle = palette.treeDark;
  ctx.beginPath();
  ctx.moveTo(x - w, y - h * 0.12);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + w, y - h * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = palette.tree;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.78, y - h * 0.3);
  ctx.lineTo(x, y - h * 0.98);
  ctx.lineTo(x + w * 0.78, y - h * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = palette.snowCap;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.2, y - h * 0.82);
  ctx.lineTo(x, y - h * 0.99);
  ctx.lineTo(x + w * 0.2, y - h * 0.82);
  ctx.lineTo(x, y - h * 0.74);
  ctx.closePath();
  ctx.fill();
}

// A ploughed snowbank (or grassy verge mound) hugging the rumble strip.
function drawBank(ctx, palette, x, y, s) {
  ctx.fillStyle = palette.groundDark;
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.85, s * 0.3, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.snowCap;
  ctx.beginPath();
  ctx.ellipse(x - s * 0.12, y - s * 0.1, s * 0.55, s * 0.2, 0, Math.PI, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, palette, x, y, s) {
  ctx.fillStyle = palette.rock;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.8, y);
  ctx.lineTo(x - s * 0.5, y - s * 0.55);
  ctx.lineTo(x + s * 0.1, y - s * 0.8);
  ctx.lineTo(x + s * 0.7, y - s * 0.4);
  ctx.lineTo(x + s * 0.85, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.3, y - s * 0.5);
  ctx.lineTo(x + s * 0.1, y - s * 0.8);
  ctx.lineTo(x + s * 0.4, y - s * 0.48);
  ctx.closePath();
  ctx.fill();
}

function drawChevron(ctx, x, y, s, dir) {
  const w = s * 1.1;
  const h = s * 0.75;
  ctx.fillStyle = '#39424f';
  ctx.fillRect(x - s * 0.06, y - h, s * 0.12, h);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(x - w / 2, y - h - s * 0.42, w, s * 0.42);
  ctx.strokeStyle = '#101318';
  ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.beginPath();
  const cy = y - h - s * 0.21;
  ctx.moveTo(x - dir * w * 0.22, cy - s * 0.13);
  ctx.lineTo(x + dir * w * 0.2, cy);
  ctx.lineTo(x - dir * w * 0.22, cy + s * 0.13);
  ctx.stroke();
}

function drawSign(ctx, palette, x, y, s) {
  ctx.fillStyle = '#39424f';
  ctx.fillRect(x - s * 0.05, y - s * 1.1, s * 0.1, s * 1.1);
  ctx.fillStyle = palette.rumbleA;
  ctx.fillRect(x - s * 0.42, y - s * 1.5, s * 0.84, s * 0.42);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.max(6, s * 0.3)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GP', x, y - s * 1.28);
}

function drawFlag(ctx, x, y, s) {
  ctx.fillStyle = '#39424f';
  ctx.fillRect(x - s * 0.05, y - s * 1.7, s * 0.1, s * 1.7);
  const cells = 4;
  const fw = s * 0.72;
  const fh = s * 0.44;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cells; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#101318' : '#f8fbff';
      ctx.fillRect(x + (c * fw) / cells, y - s * 1.7 + (r * fh) / 2, fw / cells, fh / 2);
    }
  }
}

// The start gantry and checkpoint arches span the road; drawn from the segment's projection.
export function drawGantry(ctx, palette, seg, x, y, w, scale, label, accent) {
  const postW = Math.max(2, w * 0.045);
  const topY = y - w * 0.62;
  ctx.fillStyle = '#2b3442';
  ctx.fillRect(x - w - postW, topY, postW, y - topY);
  ctx.fillRect(x + w, topY, postW, y - topY);
  ctx.fillStyle = accent;
  ctx.fillRect(x - w - postW, topY, (w + postW) * 2, Math.max(3, w * 0.16));
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.max(7, w * 0.11)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, topY + Math.max(3, w * 0.16) / 2);
  if (label === 'FINISH') {
    const cells = 12;
    const bw = ((w + postW) * 2) / cells;
    for (let c = 0; c < cells; c++) {
      ctx.fillStyle = c % 2 === 0 ? '#101318' : '#f8fbff';
      ctx.fillRect(x - w - postW + c * bw, topY + Math.max(3, w * 0.16), bw, Math.max(2, w * 0.05));
    }
  }
  void palette; void seg; void scale;
}
