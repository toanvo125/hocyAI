/**
 * 4-criterion scoring for the evaluation screen.
 * Returns { total, criteria, feedback, grade }
 */
export function scoreParams(projection, { kvp, mas, sid, grid }) {
  const p = projection;
  const feedback = [];

  // ── Criterion 1: Exposure (kVp + mAs) — 30 pts ────────────────────────────
  let kvpPts = 0, masPts = 0;
  let kvpOk = false, masOk = false;

  if (kvp >= p.optimalKvp.min && kvp <= p.optimalKvp.max) {
    kvpPts = 15;
    kvpOk = true;
    feedback.push({ ok: true, text: `kVp ${kvp} — Đạt chuẩn (${p.optimalKvp.min}–${p.optimalKvp.max} kVp)` });
  } else {
    const dir = kvp < p.optimalKvp.min ? 'thấp' : 'cao';
    const diff = kvp < p.optimalKvp.min ? p.optimalKvp.min - kvp : kvp - p.optimalKvp.max;
    const range = p.optimalKvp.max - p.optimalKvp.min + 20;
    kvpPts = Math.max(0, Math.round(15 * (1 - diff / range)));
    const err = p.commonErrors.find(e =>
      e.param === 'kvp' &&
      ((e.condition === 'too_low' && kvp < p.optimalKvp.min) ||
       (e.condition === 'too_high' && kvp > p.optimalKvp.max))
    );
    feedback.push({ ok: false, text: err ? err.message : `kVp ${kvp} — quá ${dir}, chuẩn: ${p.optimalKvp.min}–${p.optimalKvp.max} kVp` });
  }

  if (mas >= p.optimalMas.min && mas <= p.optimalMas.max) {
    masPts = 15;
    masOk = true;
    feedback.push({ ok: true, text: `mAs ${mas} — Đạt chuẩn (${p.optimalMas.min}–${p.optimalMas.max} mAs)` });
  } else {
    const dir = mas < p.optimalMas.min ? 'thấp' : 'cao';
    const diff = mas < p.optimalMas.min ? p.optimalMas.min - mas : mas - p.optimalMas.max;
    const range = p.optimalMas.max - p.optimalMas.min + 10;
    masPts = Math.max(0, Math.round(15 * (1 - diff / range)));
    const err = p.commonErrors.find(e =>
      e.param === 'mas' &&
      ((e.condition === 'too_low' && mas < p.optimalMas.min) ||
       (e.condition === 'too_high' && mas > p.optimalMas.max))
    );
    feedback.push({ ok: false, text: err ? err.message : `mAs ${mas} — quá ${dir}, chuẩn: ${p.optimalMas.min}–${p.optimalMas.max} mAs` });
  }

  const exposurePts = kvpPts + masPts;

  // ── Criterion 2: SID — 20 pts ─────────────────────────────────────────────
  let sidPts = 0;
  if (sid === p.optimalSid) {
    sidPts = 20;
    feedback.push({ ok: true, text: `SID ${sid} cm — Đúng chuẩn` });
  } else if (Math.abs(sid - p.optimalSid) / p.optimalSid <= 0.1) {
    sidPts = 10;
    feedback.push({ ok: false, text: `SID ${sid} cm — Sai ±10%, chuẩn: ${p.optimalSid} cm` });
  } else {
    sidPts = 0;
    const err = p.commonErrors.find(e => e.param === 'sid');
    feedback.push({ ok: false, text: err ? err.message : `SID ${sid} cm — Sai, chuẩn: ${p.optimalSid} cm` });
  }

  // ── Criterion 3: Grid — 20 pts ────────────────────────────────────────────
  let gridPts = 0;
  if (grid === p.gridRequired) {
    gridPts = 20;
    feedback.push({ ok: true, text: grid ? 'Sử dụng lưới — Đúng (cần lưới cho tư thế này)' : 'Không dùng lưới — Đúng (không cần lưới)' });
  } else {
    gridPts = 0;
    const err = p.commonErrors.find(e =>
      e.param === 'grid' &&
      ((e.condition === 'missing' && !grid) ||
       (e.condition === 'using_unnecessarily' && grid))
    );
    feedback.push({ ok: false, text: err ? err.message : (grid ? 'Không cần lưới cho tư thế này' : 'Cần dùng lưới cho tư thế này') });
  }

  // ── Criterion 4: Image Quality — 30 pts ──────────────────────────────────
  // Derived from accuracy of all parameters combined
  const paramScore = (exposurePts / 30 + sidPts / 20 + gridPts / 20) / 3;
  const qualityPts = Math.round(30 * paramScore);
  if (qualityPts >= 25) {
    feedback.push({ ok: true, text: 'Chất lượng ảnh tốt — độ tương phản và độ sắc nét đạt yêu cầu' });
  } else if (qualityPts >= 15) {
    feedback.push({ ok: false, text: 'Chất lượng ảnh trung bình — một số thông số chưa tối ưu, ảnh có thể thiếu chi tiết' });
  } else {
    feedback.push({ ok: false, text: 'Chất lượng ảnh kém — sai nhiều thông số, không đủ tiêu chuẩn chẩn đoán' });
  }

  const total = exposurePts + sidPts + gridPts + qualityPts;

  let grade = 'F';
  if (total >= 90) grade = 'A';
  else if (total >= 80) grade = 'B';
  else if (total >= 70) grade = 'C';
  else if (total >= 60) grade = 'D';

  return {
    total,
    grade,
    criteria: [
      {
        name: 'Độ phơi sáng (Exposure)',
        maxPts: 30,
        earned: exposurePts,
        sub: [
          { label: `kVp (${p.optimalKvp.min}–${p.optimalKvp.max} kVp)`, earned: kvpPts, max: 15, ok: kvpOk },
          { label: `mAs (${p.optimalMas.min}–${p.optimalMas.max} mAs)`, earned: masPts, max: 15, ok: masOk },
        ],
      },
      {
        name: `SID — Khoảng cách nguồn phim`,
        maxPts: 20,
        earned: sidPts,
        sub: [{ label: `SID chuẩn: ${p.optimalSid} cm`, earned: sidPts, max: 20, ok: sid === p.optimalSid }],
      },
      {
        name: 'Lưới chắn tán xạ (Grid)',
        maxPts: 20,
        earned: gridPts,
        sub: [{ label: p.gridRequired ? 'Cần dùng lưới' : 'Không cần lưới', earned: gridPts, max: 20, ok: grid === p.gridRequired }],
      },
      {
        name: 'Chất lượng hình ảnh tổng thể',
        maxPts: 30,
        earned: qualityPts,
        sub: [{ label: 'Đánh giá tổng hợp', earned: qualityPts, max: 30, ok: qualityPts >= 24 }],
      },
    ],
    feedback,
  };
}

export function getGradeColor(grade) {
  switch (grade) {
    case 'A': return '#2E7D32';
    case 'B': return '#1565C0';
    case 'C': return '#E65100';
    case 'D': return '#B71C1C';
    default:  return '#B71C1C';
  }
}

export function getCriterionBarColor(ratio) {
  if (ratio >= 0.85) return '#4CAF50';
  if (ratio >= 0.6)  return '#FF9800';
  return '#F44336';
}
