import React, { useRef, useEffect } from 'react';
import { getGradeColor } from '../utils/scoring.js';

function getBadgeClass(earned, max) {
  const r = earned / max;
  if (r >= 0.85) return 'ok';
  if (r >= 0.5) return 'partial';
  return 'fail';
}

function getFeedbackText(scores, projection, params) {
  const lines = [];
  scores.feedback.filter(f => !f.ok).forEach(f => lines.push(`• ${f.text}`));
  if (lines.length === 0) {
    lines.push(`Kỹ thuật chụp ${projection.nameVN} đạt chuẩn. Các thông số kVp, mAs, SID và sử dụng lưới đều phù hợp.`);
  }
  return lines.join('\n');
}

export default function Screen6_Report({ projection, patient, params, xrayImageUrl, scores, onRestart, onRestartSame }) {
  const thumbRef = useRef(null);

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

  if (!scores) return null;

  const gradeColor = getGradeColor(scores.grade);
  const dateStr = new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const feedbackText = getFeedbackText(scores, projection, params);

  return (
    <div className="screen s6-bg">
      {/* Header */}
      <div className="s6-topbar">
        <div className="s6-logo">
          <div className="s6-logo-icon">☢</div>
          <div className="s6-logo-text">
            <h2>PHÒNG MÔ PHỎNG X-QUANG</h2>
            <p>BÁO CÁO KẾT QUẢ THỰC HÀNH</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="s6-print-btn" onClick={() => window.print()}>🖨 In báo cáo</button>
        </div>
      </div>

      <div className="s6-bg" style={{ overflowY: 'auto', flex: 1 }}>
        <div className="s6-content">
          {/* Patient info */}
          <div className="report-card">
            <div className="report-section-header">Thông tin bệnh nhân & ca chụp</div>
            <div className="report-body">
              <div className="report-grid">
                <div className="report-row">
                  <span className="report-label">Họ tên</span>
                  <span className="report-value">{patient.name}</span>
                </div>
                <div className="report-row">
                  <span className="report-label">Năm sinh</span>
                  <span className="report-value">{patient.dob}</span>
                </div>
                <div className="report-row">
                  <span className="report-label">Giới tính</span>
                  <span className="report-value">{patient.gender}</span>
                </div>
                <div className="report-row">
                  <span className="report-label">Mã BN</span>
                  <span className="report-value">{patient.id || '—'}</span>
                </div>
                <div className="report-row">
                  <span className="report-label">Kỹ thuật chụp</span>
                  <span className="report-value">{projection.nameVN}</span>
                </div>
                <div className="report-row">
                  <span className="report-label">Ngày thực hành</span>
                  <span className="report-value">{dateStr}</span>
                </div>
                <div className="report-row">
                  <span className="report-label">Bác sĩ chỉ định</span>
                  <span className="report-value">{patient.doctorName || '—'}</span>
                </div>
                <div className="report-row">
                  <span className="report-label">Lý do chụp</span>
                  <span className="report-value" style={{ maxWidth: 240, textAlign: 'right' }}>{patient.indication || '—'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Technical parameters */}
          <div className="report-card">
            <div className="report-section-header">Thông số kỹ thuật đã sử dụng</div>
            <div className="report-body">
              <div className="report-grid">
                <div className="report-row">
                  <span className="report-label">kVp</span>
                  <span className="report-value">{params.kvp} kVp</span>
                </div>
                <div className="report-row">
                  <span className="report-label">mAs</span>
                  <span className="report-value">{params.mas} mAs</span>
                </div>
                <div className="report-row">
                  <span className="report-label">SID</span>
                  <span className="report-value">{params.sid} cm</span>
                </div>
                <div className="report-row">
                  <span className="report-label">Lưới chắn tán xạ</span>
                  <span className="report-value">{params.grid ? 'Có (12:1)' : 'Không'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="report-card">
            <div className="report-section-header">Kết quả đánh giá</div>
            <div className="report-body">
              <div style={{ display: 'flex', gap: 20, marginBottom: 16, alignItems: 'flex-start' }}>
                {/* Mini X-ray */}
                <div style={{ width: 120, flexShrink: 0, background: '#0A0A0A', borderRadius: 6, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', height: 120 }}>
                  <canvas ref={thumbRef} style={{ maxWidth: '100%', maxHeight: '100%', display: 'block' }} />
                </div>
                {/* Score box */}
                <div className="report-total-box" style={{ flex: 1 }}>
                  <div>
                    <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 4 }}>Tổng điểm</div>
                    <div className="report-total-score">{scores.total}/100</div>
                  </div>
                  <div className="report-total-grade">{scores.grade}</div>
                </div>
              </div>

              {/* Criteria breakdown */}
              {scores.criteria.map((c, i) => {
                const bc = getBadgeClass(c.earned, c.maxPts);
                return (
                  <div key={i} className="report-score-row">
                    <span className="report-score-name">{i+1}. {c.name}</span>
                    <span className="report-score-pts">{c.earned}/{c.maxPts} điểm</span>
                    <span className={`report-score-badge ${bc}`}>
                      {bc === 'ok' ? '✓ Đạt' : bc === 'partial' ? '~ Gần đạt' : '✗ Chưa đạt'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Technical comments */}
          <div className="report-card">
            <div className="report-section-header">Nhận xét kỹ thuật</div>
            <div className="report-body">
              <p className="report-feedback-text" style={{ whiteSpace: 'pre-line' }}>
                {feedbackText}
              </p>
            </div>
          </div>

          {/* Reference parameters */}
          <div className="report-card">
            <div className="report-section-header">Thông số chuẩn tham khảo — {projection.nameVN}</div>
            <div className="report-body">
              <div className="report-grid">
                <div className="report-row">
                  <span className="report-label">kVp tối ưu</span>
                  <span className="report-value">{projection.optimalKvp.min}–{projection.optimalKvp.max} (lý tưởng: {projection.optimalKvp.ideal})</span>
                </div>
                <div className="report-row">
                  <span className="report-label">mAs tối ưu</span>
                  <span className="report-value">{projection.optimalMas.min}–{projection.optimalMas.max} (lý tưởng: {projection.optimalMas.ideal})</span>
                </div>
                <div className="report-row">
                  <span className="report-label">SID chuẩn</span>
                  <span className="report-value">{projection.optimalSid} cm</span>
                </div>
                <div className="report-row">
                  <span className="report-label">Lưới</span>
                  <span className="report-value">{projection.gridRequired ? 'Cần lưới' : 'Không cần lưới'}</span>
                </div>
                <div className="report-row" style={{ gridColumn: '1/-1' }}>
                  <span className="report-label">Tư thế BN</span>
                  <span className="report-value" style={{ textAlign: 'right', maxWidth: 400 }}>{projection.patientPosition}</span>
                </div>
                <div className="report-row" style={{ gridColumn: '1/-1' }}>
                  <span className="report-label">Trung tâm tia</span>
                  <span className="report-value" style={{ textAlign: 'right', maxWidth: 400 }}>{projection.centralRay}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="s6-footer">
          <button className="btn-primary" onClick={onRestartSame}>
            Thực hành lại kỹ thuật này
          </button>
          <button className="btn-secondary" onClick={onRestart}>
            Thực hành kỹ thuật khác
          </button>
        </div>
      </div>
    </div>
  );
}
