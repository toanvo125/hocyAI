import React, { useState } from 'react';

const MA_OPTIONS = [100, 200, 300, 400];
const TIME_OPTIONS = [0.01, 0.02, 0.04, 0.05, 0.08, 0.1, 0.12, 0.16, 0.2, 0.25, 0.32, 0.4, 0.5, 0.63, 0.8, 1.0, 1.25, 1.6, 2.0];
const SID_OPTIONS = [100, 115, 150, 180];

function getKvpColor(kvp, proj) {
  if (kvp >= proj.optimalKvp.min && kvp <= proj.optimalKvp.max) return 'color-green';
  const margin = (proj.optimalKvp.max - proj.optimalKvp.min) * 0.5 + 10;
  if (kvp >= proj.optimalKvp.min - margin && kvp <= proj.optimalKvp.max + margin) return 'color-yellow';
  return 'color-red';
}

function getKvpLabel(kvp, proj) {
  if (kvp >= proj.optimalKvp.min && kvp <= proj.optimalKvp.max) return '✓ Đạt';
  if (kvp < proj.optimalKvp.min) return '▼ Thấp';
  return '▲ Cao';
}

function computeMas(ma, time) {
  return +(ma * time).toFixed(2);
}

function checkParam(value, proj, key) {
  if (key === 'kvp') return value >= proj.optimalKvp.min && value <= proj.optimalKvp.max;
  if (key === 'mas') return value >= proj.optimalMas.min && value <= proj.optimalMas.max;
  if (key === 'sid') return value === proj.optimalSid;
  return true;
}

export default function Screen3_Parameters({ projection, patient, params, setParams, onBack, onExpose, exposing }) {
  const [mA, setMA] = useState(200);
  const [time, setTime] = useState(0.025);

  const mas = computeMas(mA, time);

  // Find nearest time option
  const nearestTime = TIME_OPTIONS.reduce((a, b) => Math.abs(b - time) < Math.abs(a - time) ? b : a);

  function handleTimeToggle(t) {
    setTime(t);
    setParams(p => ({ ...p, mas: computeMas(mA, t) }));
  }
  function handleMAToggle(ma) {
    setMA(ma);
    setParams(p => ({ ...p, mas: computeMas(ma, time) }));
  }
  function handleKvp(e) {
    setParams(p => ({ ...p, kvp: +e.target.value }));
  }
  function handleSid(sid) {
    setParams(p => ({ ...p, sid }));
  }
  function handleGrid(val) {
    setParams(p => ({ ...p, grid: val }));
  }

  const kvpColor = getKvpColor(params.kvp, projection);
  const kvpLabel = getKvpLabel(params.kvp, projection);
  const masOk = params.mas >= projection.optimalMas.min && params.mas <= projection.optimalMas.max;
  const sidOk = params.sid === projection.optimalSid;
  const gridOk = params.grid === projection.gridRequired;

  return (
    <div className="screen s3-bg">
      {/* Top bar */}
      <div className="s3-topbar">
        <div className="s3-topbar-left">
          <span className="s3-proj-badge">{projection.nameVN}</span>
          <span className="s3-patient-info">
            BN: {patient.name} · {patient.dob} · {patient.gender}
          </span>
        </div>
        <span style={{ fontSize: 12, color: '#546E7A' }}>Bảng điều khiển kỹ thuật chụp</span>
      </div>

      <div className="s3-body">
        {/* LEFT: Controls */}
        <div className="s3-main">
          {/* kVp Control */}
          <div className="console-panel">
            <div className="console-panel-title">⚡ Điện áp ống — kVp</div>
            <div className="kvp-display">
              <span className={`kvp-value ${kvpColor}`}>{params.kvp}</span>
              <span className="kvp-unit">kVp</span>
              <span className={`kvp-status-label ${kvpColor}`}>{kvpLabel}</span>
            </div>
            <div className="kvp-slider-wrap">
              <input
                type="range" className="kvp-slider"
                min="40" max="150" step="1"
                value={params.kvp}
                onChange={handleKvp}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="kvp-range-hint">40 kVp</span>
                <span className="kvp-range-hint" style={{ color: '#42A5F5' }}>
                  Chuẩn: {projection.optimalKvp.min}–{projection.optimalKvp.max} kVp (lý tưởng: {projection.optimalKvp.ideal})
                </span>
                <span className="kvp-range-hint">150 kVp</span>
              </div>
            </div>
          </div>

          {/* mAs Control */}
          <div className="console-panel">
            <div className="console-panel-title">⚙️ Tích số mAs</div>
            <div className="mas-formula">
              mA × s = {mA} × {nearestTime.toFixed(2)} = <strong>{mas} mAs</strong>
              &nbsp;·&nbsp;Chuẩn: {projection.optimalMas.min}–{projection.optimalMas.max} mAs
            </div>
            <div className="param-sublabel" style={{ marginBottom: 8 }}>Chọn mA</div>
            <div className="toggle-group" style={{ marginBottom: 14 }}>
              {MA_OPTIONS.map(m => (
                <button
                  key={m}
                  className={`toggle-btn ${mA === m ? 'active' : ''}`}
                  onClick={() => handleMAToggle(m)}
                >
                  {m} mA
                </button>
              ))}
            </div>
            <div className="param-sublabel">Chọn thời gian (s)</div>
            <div className="toggle-group">
              {TIME_OPTIONS.map(t => (
                <button
                  key={t}
                  className={`toggle-btn ${nearestTime === t ? 'active' : ''}`}
                  onClick={() => handleTimeToggle(t)}
                >
                  {t}s
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {/* SID */}
            <div className="console-panel">
              <div className="console-panel-title">📏 Khoảng cách nguồn phim (SID)</div>
              <div className="sid-options">
                {SID_OPTIONS.map(s => (
                  <button
                    key={s}
                    className={`sid-btn ${params.sid === s ? 'active' : ''}`}
                    onClick={() => handleSid(s)}
                  >
                    {s} cm
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 11, color: '#546E7A', marginTop: 8 }}>
                Chuẩn: {projection.optimalSid} cm
              </div>
            </div>

            {/* Grid */}
            <div className="console-panel">
              <div className="console-panel-title">▦ Lưới chắn tán xạ</div>
              <div className="grid-toggle">
                <button
                  className={`grid-opt ${params.grid ? 'active' : ''}`}
                  onClick={() => handleGrid(true)}
                >
                  CÓ LƯỚI
                </button>
                <button
                  className={`grid-opt ${!params.grid ? 'active' : ''}`}
                  onClick={() => handleGrid(false)}
                >
                  KHÔNG LƯỚI
                </button>
              </div>
              {params.grid && (
                <div style={{ fontSize: 11, color: '#42A5F5', marginTop: 8 }}>
                  Lưới 12:1 · 40 lp/cm
                </div>
              )}
              <div style={{ fontSize: 11, color: '#546E7A', marginTop: 8 }}>
                Chuẩn: {projection.gridRequired ? 'Cần lưới' : 'Không cần lưới'}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Live indicators */}
        <div className="s3-right">
          <div className="s3-right-title">Kiểm tra thông số</div>

          <div className="live-indicator">
            <div className="li-row">
              <span className="li-label">kVp ({params.kvp})</span>
              <span className={`li-status ${checkParam(params.kvp, projection, 'kvp') ? 'li-ok' : 'li-fail'}`}>
                {checkParam(params.kvp, projection, 'kvp') ? '✓ Đạt' : '✗ Chưa đạt'}
              </span>
            </div>
            <div className="li-row">
              <span className="li-label">mAs ({mas})</span>
              <span className={`li-status ${masOk ? 'li-ok' : 'li-fail'}`}>
                {masOk ? '✓ Đạt' : '✗ Chưa đạt'}
              </span>
            </div>
            <div className="li-row">
              <span className="li-label">SID ({params.sid} cm)</span>
              <span className={`li-status ${sidOk ? 'li-ok' : 'li-fail'}`}>
                {sidOk ? '✓ Đạt' : '✗ Chưa đạt'}
              </span>
            </div>
            <div className="li-row">
              <span className="li-label">Lưới ({params.grid ? 'Có' : 'Không'})</span>
              <span className={`li-status ${gridOk ? 'li-ok' : 'li-fail'}`}>
                {gridOk ? '✓ Đạt' : '✗ Chưa đạt'}
              </span>
            </div>
          </div>

          <div style={{ marginTop: 16, background: '#1A2332', borderRadius: 8, padding: 12, fontSize: 12, color: '#546E7A' }}>
            <div style={{ fontWeight: 700, color: '#42A5F5', marginBottom: 8, fontSize: 11, textTransform: 'uppercase' }}>
              Thông số chuẩn
            </div>
            <div style={{ marginBottom: 4 }}>kVp: {projection.optimalKvp.min}–{projection.optimalKvp.max}</div>
            <div style={{ marginBottom: 4 }}>mAs: {projection.optimalMas.min}–{projection.optimalMas.max}</div>
            <div style={{ marginBottom: 4 }}>SID: {projection.optimalSid} cm</div>
            <div>Lưới: {projection.gridRequired ? 'Có' : 'Không'}</div>
          </div>

          <div style={{ marginTop: 'auto', paddingTop: 16 }}>
            <div style={{ fontSize: 11, color: '#546E7A', textAlign: 'center', marginBottom: 8 }}>
              Kiểm tra thông số trước khi chụp
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="s3-footer">
        <button className="btn-secondary" style={{ color: '#78909C', borderColor: '#2D3F55', background: 'transparent' }} onClick={onBack}>
          ← Quay lại phòng chụp
        </button>
        <button className="btn-expose" onClick={onExpose}>
          CHỤP X-QUANG ▶
        </button>
      </div>

      {/* Exposing overlay */}
      {exposing && (
        <div className="exposing-overlay">
          <div className="exposing-ring" />
          <div className="exposing-text">ĐANG PHÁT TIA X-QUANG...</div>
          <div style={{ fontSize: 12, color: '#FFD700', marginTop: 8 }}>Vui lòng giữ nguyên tư thế</div>
        </div>
      )}
    </div>
  );
}
