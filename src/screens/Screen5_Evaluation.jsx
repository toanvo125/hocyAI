import React, { useEffect, useRef, useState } from 'react';
import { scoreParams, getGradeColor, getCriterionBarColor } from '../utils/scoring.js';
import { renderXray } from '../utils/xrayRenderer.js';

function ScoreGauge({ total, grade }) {
  const [animated, setAnimated] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setAnimated(total), 100);
    return () => clearTimeout(t);
  }, [total]);

  const r = 70;
  const circ = 2 * Math.PI * r;
  const dash = (animated / 100) * circ;
  const gradeColor = getGradeColor(grade);

  return (
    <div className="score-gauge-wrap">
      <svg width="180" height="180" className="score-gauge-svg">
        {/* Background circle */}
        <circle cx="90" cy="90" r={r} fill="none" stroke="#E3EAF2" strokeWidth="12" />
        {/* Progress arc */}
        <circle
          cx="90" cy="90" r={r}
          fill="none"
          stroke={gradeColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          strokeDashoffset={circ * 0.25}
          style={{ transition: 'stroke-dasharray 1s ease' }}
        />
        {/* Score text */}
        <text x="90" y="82" textAnchor="middle" fontSize="32" fontWeight="800" fill="#1A2332">
          {total}
        </text>
        <text x="90" y="102" textAnchor="middle" fontSize="13" fill="#546E7A">
          / 100 điểm
        </text>
        {/* Grade */}
        <text x="90" y="126" textAnchor="middle" fontSize="20" fontWeight="800" fill={gradeColor}>
          Loại {grade}
        </text>
      </svg>
      <div style={{ fontSize: 12, color: '#546E7A', textAlign: 'center', marginTop: -4 }}>
        {total >= 90 ? 'Xuất sắc — kỹ thuật chụp rất tốt' :
         total >= 80 ? 'Tốt — kỹ thuật đạt chuẩn' :
         total >= 70 ? 'Khá — cần cải thiện một số thông số' :
         total >= 60 ? 'Trung bình — nhiều thông số cần điều chỉnh' :
         'Yếu — cần thực hành lại'}
      </div>
    </div>
  );
}

export default function Screen5_Evaluation({ projection, patient, params, xrayImageUrl, scores, setScores, onBack, onNext, onRestart }) {
  const thumbRef = useRef(null);

  useEffect(() => {
    const s = scoreParams(projection, params);
    setScores(s);
  }, []);

  useEffect(() => {
    if (!thumbRef.current || !xrayImageUrl) return;
    const img = new Image();
    img.onload = () => {
      const canvas = thumbRef.current;
      if (!canvas) return;
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
    };
    img.src = xrayImageUrl;
  }, [xrayImageUrl]);

  if (!scores) return (
    <div className="screen s5-bg" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#1565C0', fontSize: 16 }}>Đang đánh giá...</div>
    </div>
  );

  return (
    <div className="screen s5-bg">
      {/* Top bar */}
      <div className="s5-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn-secondary" onClick={onBack}>← Xem ảnh lại</button>
          <span style={{ fontSize: 14, fontWeight: 700, color: '#1A2332' }}>
            Đánh giá kỹ thuật — {projection.nameVN}
          </span>
        </div>
        <span style={{ fontSize: 12, color: '#546E7A' }}>BN: {patient.name}</span>
      </div>

      <div className="s5-body">
        {/* LEFT: Image + params */}
        <div className="s5-left">
          <div className="s5-image-thumb">
            <canvas ref={thumbRef} style={{ maxWidth: '100%', maxHeight: '100%', display: 'block' }} />
          </div>

          <div style={{ fontSize: 12, fontWeight: 700, color: '#546E7A', textTransform: 'uppercase', marginBottom: 8 }}>
            Thông số đã dùng
          </div>
          <div className="s5-param-summary">
            <div className="s5-param-row">
              <span className="s5-param-label">kVp</span>
              <span className="s5-param-value">{params.kvp} kVp</span>
            </div>
            <div className="s5-param-row">
              <span className="s5-param-label">mAs</span>
              <span className="s5-param-value">{params.mas} mAs</span>
            </div>
            <div className="s5-param-row">
              <span className="s5-param-label">SID</span>
              <span className="s5-param-value">{params.sid} cm</span>
            </div>
            <div className="s5-param-row">
              <span className="s5-param-label">Lưới</span>
              <span className="s5-param-value">{params.grid ? 'Có lưới' : 'Không lưới'}</span>
            </div>
          </div>

          {/* Feedback */}
          <div className="feedback-section">
            <div className="feedback-title">Nhận xét chi tiết</div>
            <div className="feedback-list">
              {scores.feedback.map((fb, i) => (
                <div key={i} className={`fb-chip ${fb.ok ? 'ok' : 'err'}`}>
                  <span className="fb-icon">{fb.ok ? '✓' : '✗'}</span>
                  <span>{fb.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: Score breakdown */}
        <div className="s5-right">
          <ScoreGauge total={scores.total} grade={scores.grade} />

          <div className="criteria-list">
            {scores.criteria.map((c, i) => {
              const ratio = c.earned / c.maxPts;
              const barColor = getCriterionBarColor(ratio);
              return (
                <div key={i} className="criterion">
                  <div className="criterion-header">
                    <span className="criterion-name">
                      {i+1}. {c.name}
                    </span>
                    <span className="criterion-score">{c.earned}/{c.maxPts} đ</span>
                  </div>
                  <div className="criterion-bar-bg">
                    <div
                      className="criterion-bar-fill"
                      style={{ width: `${ratio*100}%`, background: barColor }}
                    />
                  </div>
                  <div className="criterion-sub">
                    {c.sub.map((s, j) => (
                      <div key={j} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>{s.label}</span>
                        <span style={{ fontWeight: 700, color: s.ok ? '#4CAF50' : '#EF5350' }}>
                          {s.earned}/{s.max} đ {s.ok ? '✓' : '✗'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recommended params */}
          <div style={{ background: '#EEF4FF', borderRadius: 10, padding: 14, marginTop: 12, border: '1px solid #D6E4F0' }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#1565C0', textTransform: 'uppercase', marginBottom: 8 }}>
              Thông số chuẩn tham khảo
            </div>
            <div style={{ fontSize: 12, color: '#37474F', lineHeight: 1.7 }}>
              kVp: {projection.optimalKvp.min}–{projection.optimalKvp.max} (lý tưởng: {projection.optimalKvp.ideal}) ·
              mAs: {projection.optimalMas.min}–{projection.optimalMas.max} (lý tưởng: {projection.optimalMas.ideal}) ·
              SID: {projection.optimalSid} cm ·
              Lưới: {projection.gridRequired ? 'Có' : 'Không'}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="s5-footer">
        <button className="btn-primary" onClick={onNext}>
          XEM BÁO CÁO →
        </button>
        <button className="btn-secondary" onClick={onRestart} style={{ marginLeft: 'auto' }}>
          Thực hành lại từ đầu
        </button>
      </div>
    </div>
  );
}
