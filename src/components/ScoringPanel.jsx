import React from 'react';

function getGrade(score) {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 65) return 'C';
  if (score >= 50) return 'D';
  return 'F';
}

function getGradeLabel(grade) {
  const labels = { A: 'Xuất sắc', B: 'Tốt', C: 'Trung bình', D: 'Yếu', F: 'Không đạt' };
  return labels[grade] || '';
}

function itemClass(pts, max) {
  const ratio = pts / max;
  if (ratio >= 0.9) return 'good';
  if (ratio >= 0.5) return 'ok';
  return 'bad';
}

const PARAM_LABELS = {
  kvp: 'kVp',
  mas: 'mAs',
  sid: 'SID',
  grid: 'Grid',
};

const MAX_SCORES = { kvp: 30, mas: 30, sid: 20, grid: 20 };

export default function ScoringPanel({ scoreResult }) {
  if (!scoreResult) {
    return (
      <div className="scoring-panel">
        <div className="scoring-header">
          <span className="scoring-title">📊 Đánh giá kỹ thuật</span>
          <span style={{ fontSize: 12, color: '#90a4ae' }}>Điều chỉnh thông số để xem điểm số</span>
        </div>
      </div>
    );
  }

  const { total, breakdown, errors } = scoreResult;
  const grade = getGrade(total);

  return (
    <div className="scoring-panel">
      <div className="scoring-header">
        <span className="scoring-title">📊 Đánh giá kỹ thuật</span>
        <div className="score-badge">
          <span className="score-number">{total}</span>
          <span className="score-max">/ 100</span>
          <span className={`score-grade ${grade}`}>
            {grade} — {getGradeLabel(grade)}
          </span>
        </div>
      </div>

      <div className="score-breakdown">
        {Object.entries(breakdown).map(([param, pts]) => {
          const max = MAX_SCORES[param];
          const cls = itemClass(pts, max);
          const pct = Math.round((pts / max) * 100);
          return (
            <div key={param} className={`score-item ${cls}`}>
              <div className="score-item-label">{PARAM_LABELS[param]}</div>
              <div className="score-item-val">
                {pts}
                <span className="score-item-max">/{max}</span>
              </div>
              <div className="score-bar">
                <div className="score-bar-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {errors.length === 0 ? (
        <div className="all-good-msg">
          ✅ Thông số tốt — kỹ thuật X-quang đúng cho tư thế này!
        </div>
      ) : (
        <div className="error-list">
          {errors.map((msg, i) => (
            <span key={i} className="error-chip">⚠ {msg}</span>
          ))}
        </div>
      )}
    </div>
  );
}
