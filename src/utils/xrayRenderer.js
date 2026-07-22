/**
 * Synthetic X-ray image renderer using HTML5 Canvas.
 * Generates a realistic-looking X-ray based on projection type and technique params.
 */

const W = 600;
const H = 750;

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

function computeExposureFactor(projection, kvp, mas) {
  const idealKvp = projection.optimalKvp.ideal;
  const idealMas = projection.optimalMas.ideal;
  const kvpRatio = kvp / idealKvp;
  const masRatio = mas / idealMas;
  // Combined exposure factor — 1.0 = perfect
  return kvpRatio * Math.sqrt(masRatio);
}

/**
 * Draw a Gaussian noise layer for quantum mottle.
 */
function addNoise(ctx, amount, w, h) {
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    d[i]   = clamp(d[i]   + n, 0, 255);
    d[i+1] = clamp(d[i+1] + n, 0, 255);
    d[i+2] = clamp(d[i+2] + n, 0, 255);
  }
  ctx.putImageData(imgData, 0, 0);
}

/**
 * Chest X-ray phantom.
 * ef = exposure factor (1.0 ideal)
 */
function drawChest(ctx, ef, view) {
  const cx = W/2, cy = H/2;

  // Background: grey (film base) → darker = more penetration
  const bgL = clamp(Math.round(30 + 20/ef), 10, 90);
  ctx.fillStyle = `rgb(${bgL},${bgL},${bgL})`;
  ctx.fillRect(0, 0, W, H);

  // Lung fields — brighter (more X-rays pass through air)
  const lungL = clamp(Math.round(160 * ef), 80, 220);
  ctx.fillStyle = `rgb(${lungL},${lungL},${lungL})`;

  if (view === 'Lateral') {
    // Single lung oval for lateral
    ctx.beginPath();
    ctx.ellipse(cx, cy - 30, 160, 200, 0, 0, Math.PI*2);
    ctx.fill();
  } else {
    // PA/AP: two lung ovals
    ctx.beginPath();
    ctx.ellipse(cx - 110, cy - 40, 95, 185, -0.08, 0, Math.PI*2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 110, cy - 40, 95, 185, 0.08, 0, Math.PI*2);
    ctx.fill();
  }

  // Mediastinum / heart — intermediate density
  const heartL = clamp(Math.round(80 * ef), 40, 140);
  ctx.fillStyle = `rgb(${heartL},${heartL},${heartL})`;
  if (view === 'Lateral') {
    ctx.beginPath();
    ctx.ellipse(cx - 20, cy + 40, 70, 90, 0.3, 0, Math.PI*2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(cx - 30, cy + 10, 80, 95, 0, 0, Math.PI*2);
    ctx.fill();
  }

  // Diaphragm domes
  const diagL = clamp(Math.round(90 * ef), 50, 150);
  ctx.fillStyle = `rgb(${diagL},${diagL},${diagL})`;
  ctx.beginPath();
  ctx.ellipse(cx - 90, cy + 155, 100, 30, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 90, cy + 145, 100, 30, 0, 0, Math.PI*2);
  ctx.fill();

  // Ribs — bright white arcs
  const ribL = clamp(Math.round(220 * Math.min(ef, 1.2)), 120, 255);
  ctx.strokeStyle = `rgb(${ribL},${ribL},${ribL})`;
  ctx.lineWidth = 3;
  for (let i = 0; i < 10; i++) {
    const y = cy - 155 + i * 32;
    // Left ribs
    ctx.beginPath();
    ctx.ellipse(cx - 90, y, 120 + i*3, 22, -0.05, Math.PI*0.95, Math.PI*1.9);
    ctx.stroke();
    // Right ribs
    ctx.beginPath();
    ctx.ellipse(cx + 90, y, 120 + i*3, 22, 0.05, -Math.PI*0.9, -Math.PI*0.05);
    ctx.stroke();
  }

  // Trachea / carina
  ctx.strokeStyle = `rgb(${ribL},${ribL},${ribL})`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 230);
  ctx.lineTo(cx, cy - 80);
  ctx.stroke();
  // Carina branches
  ctx.beginPath();
  ctx.moveTo(cx, cy - 80);
  ctx.lineTo(cx - 60, cy - 40);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 80);
  ctx.lineTo(cx + 60, cy - 40);
  ctx.stroke();

  // Spine — dense white
  const spineL = clamp(Math.round(230 / ef), 170, 255);
  ctx.fillStyle = `rgb(${spineL},${spineL},${spineL})`;
  for (let i = 0; i < 10; i++) {
    const y = cy - 210 + i * 40;
    ctx.beginPath();
    ctx.rect(cx - 14, y, 28, 28);
    ctx.fill();
  }

  // Soft tissue outline (body border)
  const stL = clamp(Math.round(60 * ef), 30, 120);
  ctx.strokeStyle = `rgb(${stL},${stL},${stL})`;
  ctx.lineWidth = 20;
  ctx.strokeRect(60, 40, W-120, H-80);
}

function drawBone(ctx, ef, bodyPart) {
  const cx = W/2, cy = H/2;

  // Background
  const bgL = clamp(Math.round(20 + 15/ef), 8, 70);
  ctx.fillStyle = `rgb(${bgL},${bgL},${bgL})`;
  ctx.fillRect(0, 0, W, H);

  // Soft tissue background
  const stL = clamp(Math.round(55 * ef), 25, 110);
  ctx.fillStyle = `rgb(${stL},${stL},${stL})`;

  if (bodyPart === 'Knee' || bodyPart === 'Foot') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120, 200, 0, 0, Math.PI*2);
    ctx.fill();
  } else if (bodyPart === 'Hand') {
    // Hand silhouette
    ctx.fillRect(cx-100, cy-220, 200, 440);
  } else if (bodyPart === 'Lumbar Spine' || bodyPart === 'Cervical Spine') {
    ctx.fillRect(cx-80, 60, 160, H-120);
  } else {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 150, 220, 0, 0, Math.PI*2);
    ctx.fill();
  }

  const boneL = clamp(Math.round(220 / ef), 150, 255);
  ctx.fillStyle = `rgb(${boneL},${boneL},${boneL})`;
  ctx.strokeStyle = `rgb(${boneL},${boneL},${boneL})`;

  if (bodyPart === 'Knee') {
    // Femur
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 230);
    ctx.lineTo(cx - 10, cy - 80);
    ctx.stroke();
    // Femoral condyles
    ctx.beginPath();
    ctx.ellipse(cx - 30, cy - 60, 40, 30, -0.3, 0, Math.PI*2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 30, cy - 60, 40, 30, 0.3, 0, Math.PI*2);
    ctx.fill();
    // Patella
    ctx.beginPath();
    ctx.ellipse(cx, cy - 50, 28, 22, 0, 0, Math.PI*2);
    ctx.fill();
    // Tibia
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy + 20);
    ctx.lineTo(cx, cy + 240);
    ctx.stroke();
    // Fibula
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx + 40, cy + 40);
    ctx.lineTo(cx + 38, cy + 240);
    ctx.stroke();
    // Joint space (dark line)
    ctx.strokeStyle = `rgb(${bgL},${bgL},${bgL})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx-70, cy);
    ctx.lineTo(cx+70, cy);
    ctx.stroke();

  } else if (bodyPart === 'Hand') {
    // Metacarpals
    const mc = [-60, -30, 0, 30, 58];
    for (let i=0; i<5; i++) {
      ctx.lineWidth = i===0 ? 14 : 12;
      ctx.strokeStyle = `rgb(${boneL},${boneL},${boneL})`;
      ctx.beginPath();
      ctx.moveTo(cx + mc[i], cy + 60);
      ctx.lineTo(cx + mc[i] + (i-2)*4, cy - 50);
      ctx.stroke();
      // Proximal phalanx
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(cx + mc[i] + (i-2)*4, cy - 60);
      ctx.lineTo(cx + mc[i] + (i-2)*6, cy - 140);
      ctx.stroke();
      // Middle/distal
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx + mc[i] + (i-2)*6, cy - 150);
      ctx.lineTo(cx + mc[i] + (i-2)*8, cy - 210);
      ctx.stroke();
    }
    // Carpal bones
    ctx.fillStyle = `rgb(${boneL},${boneL},${boneL})`;
    const carpals = [[-50,90],[-20,100],[20,100],[50,90],[-60,130],[-25,140],[20,140],[55,130]];
    for (const [dx,dy] of carpals) {
      ctx.beginPath();
      ctx.ellipse(cx+dx, cy+dy, 16, 14, dx*0.02, 0, Math.PI*2);
      ctx.fill();
    }
  } else if (bodyPart === 'Lumbar Spine') {
    // Vertebral bodies L1-L5
    for (let i = 0; i < 5; i++) {
      const vy = cy - 180 + i * 75;
      // Vertebral body
      ctx.fillStyle = `rgb(${boneL},${boneL},${boneL})`;
      ctx.beginPath();
      ctx.rect(cx - 50, vy, 100, 58);
      ctx.fill();
      // Disc space (dark)
      ctx.fillStyle = `rgb(${Math.round(bgL*1.5)},${Math.round(bgL*1.5)},${Math.round(bgL*1.5)})`;
      ctx.fillRect(cx - 45, vy + 58, 90, 12);
      // Pedicles
      ctx.fillStyle = `rgb(${boneL},${boneL},${boneL})`;
      ctx.beginPath();
      ctx.ellipse(cx - 70, vy + 25, 22, 16, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + 70, vy + 25, 22, 16, 0, 0, Math.PI*2);
      ctx.fill();
    }
    // Sacrum
    ctx.fillStyle = `rgb(${boneL},${boneL},${boneL})`;
    ctx.beginPath();
    ctx.moveTo(cx-55, cy+210);
    ctx.lineTo(cx+55, cy+210);
    ctx.lineTo(cx+35, cy+300);
    ctx.lineTo(cx-35, cy+300);
    ctx.closePath();
    ctx.fill();
  } else if (bodyPart === 'Cervical Spine') {
    for (let i = 0; i < 7; i++) {
      const vy = cy - 230 + i * 62;
      ctx.fillStyle = `rgb(${boneL},${boneL},${boneL})`;
      ctx.beginPath();
      ctx.rect(cx - 30, vy, 60, 46);
      ctx.fill();
      ctx.fillStyle = `rgb(${Math.round(bgL*1.5)},${Math.round(bgL*1.5)},${Math.round(bgL*1.5)})`;
      ctx.fillRect(cx - 27, vy + 46, 54, 10);
      // Transverse processes
      ctx.fillStyle = `rgb(${boneL},${boneL},${boneL})`;
      ctx.beginPath();
      ctx.ellipse(cx - 50, vy + 22, 22, 10, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + 50, vy + 22, 22, 10, 0, 0, Math.PI*2);
      ctx.fill();
    }
  } else {
    // Generic pelvis/abdomen bone rendering
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 130, 180, 0, 0, Math.PI*2);
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cx, cy-180);
    ctx.lineTo(cx, cy+180);
    ctx.stroke();
  }
}

function drawPelvis(ctx, ef) {
  const cx = W/2, cy = H/2;
  const bgL = clamp(Math.round(20 + 15/ef), 8, 70);
  ctx.fillStyle = `rgb(${bgL},${bgL},${bgL})`;
  ctx.fillRect(0, 0, W, H);

  const stL = clamp(Math.round(55 * ef), 25, 110);
  ctx.fillStyle = `rgb(${stL},${stL},${stL})`;
  ctx.fillRect(60, 80, W-120, H-160);

  const boneL = clamp(Math.round(220 / ef), 150, 255);
  ctx.strokeStyle = `rgb(${boneL},${boneL},${boneL})`;
  ctx.fillStyle = `rgb(${boneL},${boneL},${boneL})`;

  // Iliac wings
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.ellipse(cx - 140, cy - 60, 110, 140, 0.2, 0, Math.PI*2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + 140, cy - 60, 110, 140, -0.2, 0, Math.PI*2);
  ctx.stroke();

  // Sacrum
  ctx.fillRect(cx - 50, cy - 180, 100, 200);
  // Pubic symphysis
  ctx.fillRect(cx - 40, cy + 80, 80, 30);
  // Hip joints
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(cx - 155, cy + 50, 55, 0, Math.PI*2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 155, cy + 50, 55, 0, Math.PI*2);
  ctx.stroke();
  // Femoral heads
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx - 140, cy + 50, 38, 0, Math.PI*2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 140, cy + 50, 38, 0, Math.PI*2);
  ctx.stroke();
}

function drawAbdomen(ctx, ef) {
  const cx = W/2, cy = H/2;
  const bgL = clamp(Math.round(25 + 15/ef), 10, 80);
  ctx.fillStyle = `rgb(${bgL},${bgL},${bgL})`;
  ctx.fillRect(0, 0, W, H);

  // Soft tissue / organs (intermediate grey)
  const orgL = clamp(Math.round(70 * ef), 35, 130);
  ctx.fillStyle = `rgb(${orgL},${orgL},${orgL})`;
  ctx.fillRect(80, 60, W-160, H-120);

  // Liver (right, bright)
  const liverL = clamp(Math.round(90 * ef), 45, 155);
  ctx.fillStyle = `rgb(${liverL},${liverL},${liverL})`;
  ctx.beginPath();
  ctx.ellipse(cx + 80, cy - 80, 130, 110, 0.1, 0, Math.PI*2);
  ctx.fill();

  // Spleen (left)
  ctx.beginPath();
  ctx.ellipse(cx - 130, cy - 90, 55, 70, -0.2, 0, Math.PI*2);
  ctx.fill();

  // Kidneys
  ctx.beginPath();
  ctx.ellipse(cx - 90, cy - 20, 30, 50, 0.1, 0, Math.PI*2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 90, cy - 20, 30, 50, -0.1, 0, Math.PI*2);
  ctx.fill();

  // Gas in bowel (dark patches)
  const gasL = clamp(Math.round(30 * ef), 8, 60);
  ctx.fillStyle = `rgb(${gasL},${gasL},${gasL})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 60, 80, 60, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx - 60, cy + 120, 50, 35, 0.3, 0, Math.PI*2);
  ctx.fill();

  // Lumbar spine
  const boneL = clamp(Math.round(220 / ef), 150, 255);
  ctx.fillStyle = `rgb(${boneL},${boneL},${boneL})`;
  for (let i=0; i<5; i++) {
    ctx.beginPath();
    ctx.rect(cx-22, cy-160+i*58, 44, 42);
    ctx.fill();
  }

  // Psoas muscle lines (subtle)
  ctx.strokeStyle = `rgba(${orgL+20},${orgL+20},${orgL+20},0.6)`;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(cx - 25, cy - 200);
  ctx.lineTo(cx - 70, cy + 180);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 25, cy - 200);
  ctx.lineTo(cx + 70, cy + 180);
  ctx.stroke();
}

/**
 * Main render function.
 * Returns a data URL string.
 */
export function renderXray(projection, params) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const ef = computeExposureFactor(projection, params.kvp, params.mas);

  // Noise amount — high mAs = less noise
  const noiseAmt = clamp(40 / Math.sqrt(params.mas / projection.optimalMas.ideal), 5, 80);

  const bp = projection.bodyPart;

  if (bp === 'Chest') {
    drawChest(ctx, ef, projection.view);
  } else if (bp === 'Pelvis') {
    drawPelvis(ctx, ef);
  } else if (bp === 'Abdomen') {
    drawAbdomen(ctx, ef);
  } else {
    drawBone(ctx, ef, bp);
  }

  addNoise(ctx, noiseAmt, W, H);

  // Apply brightness/contrast from params (if provided)
  if (params.brightness !== undefined && params.brightness !== 0) {
    const imgData = ctx.getImageData(0, 0, W, H);
    const d = imgData.data;
    const adj = params.brightness * 1.5;
    for (let i = 0; i < d.length; i += 4) {
      d[i]   = clamp(d[i]   + adj, 0, 255);
      d[i+1] = clamp(d[i+1] + adj, 0, 255);
      d[i+2] = clamp(d[i+2] + adj, 0, 255);
    }
    ctx.putImageData(imgData, 0, 0);
  }
  if (params.contrast !== undefined && params.contrast !== 0) {
    const imgData = ctx.getImageData(0, 0, W, H);
    const d = imgData.data;
    const factor = (259 * (params.contrast + 255)) / (255 * (259 - params.contrast));
    for (let i = 0; i < d.length; i += 4) {
      d[i]   = clamp(factor * (d[i]   - 128) + 128, 0, 255);
      d[i+1] = clamp(factor * (d[i+1] - 128) + 128, 0, 255);
      d[i+2] = clamp(factor * (d[i+2] - 128) + 128, 0, 255);
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return canvas.toDataURL('image/png');
}

export { W as XRAY_WIDTH, H as XRAY_HEIGHT };
