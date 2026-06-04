import React from 'react';

const MAS_VALUES = [1, 2, 3, 5, 8, 10, 16, 20, 25, 32, 40, 50, 80, 100];
const SID_VALUES = [100, 115, 150, 180];

function getKvpStatus(kvp, optimalKvp) {
  if (!optimalKvp) return 'unknown';
  if (kvp >= optimalKvp.min && kvp <= optimalKvp.max) return 'good';
  const tolerance = (optimalKvp.max - optimalKvp.min) * 0.3 + 8;
  if (kvp >= optimalKvp.min - tolerance && kvp <= optimalKvp.max + tolerance) return 'ok';
  return 'bad';
}

function getMasStatus(mas, optimalMas) {
  if (!optimalMas) return 'unknown';
  if (mas >= optimalMas.min && mas <= optimalMas.max) return 'good';
  const tol = (optimalMas.max - optimalMas.min) * 0.4 + 3;
  if (mas >= optimalMas.min - tol && mas <= optimalMas.max + tol) return 'ok';
  return 'bad';
}

function StatusDot({ status }) {
  const cls = status === 'good' ? '' : status === 'ok' ? 'yellow' : 'red';
  const label = status === 'good' ? 'Tốt' : status === 'ok' ? 'Chấp nhận được' : 'Cần điều chỉnh';
  return (
    <span className="optimal-indicator">
      <span className={`optimal-dot ${cls}`} />
      <span>{label}</span>
    </span>
  );
}

export default function ParameterPanel({ params, projection, onChange }) {
  const { kvp, mas, sid, grid } = params;
  const opt = projection;

  const kvpStatus = opt ? getKvpStatus(kvp, opt.optimalKvp) : 'unknown';
  const masStatus = opt ? getMasStatus(mas, opt.optimalMas) : 'unknown';

  return (
    <div className="param-panel">
      <div style={{ marginBottom: 16 }}>
        <div className="param-label" style={{ marginBottom: 4 }}>Thông số kỹ thuật</div>
        {opt && (
          <div style={{ fontSize: 11, color: '#7899b4', lineHeight: 1.5 }}>
            Tối ưu: {opt.optimalKvp.min}–{opt.optimalKvp.max} kVp, {' '}
            {opt.optimalMas.min}–{opt.optimalMas.max} mAs, {' '}
            {opt.optimalSid} cm SID
          </div>
        )}
      </div>

      {/* kVp */}
      <div className="param-section">
        <div className="param-label">kVp</div>
        <div className="param-value-display">
          {kvp}<span className="unit">kVp</span>
        </div>
        <input
          type="range"
          className="range-slider"
          min={40}
          max={150}
          step={1}
          value={kvp}
          onChange={e => onChange({ ...params, kvp: Number(e.target.value) })}
        />
        <div className="range-labels">
          <span>40</span>
          {opt && (
            <span style={{ color: '#2196f3' }}>
              lý tưởng: {opt.optimalKvp.ideal}
            </span>
          )}
          <span>150</span>
        </div>
        {opt && <StatusDot status={kvpStatus} />}
      </div>

      <hr className="param-divider" />

      {/* mAs */}
      <div className="param-section">
        <div className="param-label">
          mAs{' '}
          <span style={{ fontWeight: 400, textTransform: 'none', fontSize: 11 }}>
            (chọn giá trị)
          </span>
        </div>
        <div className="param-value-display">
          {mas}<span className="unit">mAs</span>
        </div>
        <div className="mas-grid">
          {MAS_VALUES.map(v => (
            <button
              key={v}
              className={`mas-btn ${mas === v ? 'active' : ''}`}
              onClick={() => onChange({ ...params, mas: v })}
            >
              {v}
            </button>
          ))}
        </div>
        {opt && <StatusDot status={masStatus} />}
      </div>

      <hr className="param-divider" />

      {/* SID */}
      <div className="param-section">
        <div className="param-label">SID (khoảng cách ống – phim)</div>
        <div className="sid-group">
          {SID_VALUES.map(v => (
            <button
              key={v}
              className={`sid-btn ${sid === v ? 'active' : ''}`}
              onClick={() => onChange({ ...params, sid: v })}
            >
              {v} cm
            </button>
          ))}
        </div>
        {opt && sid !== opt.optimalSid && (
          <div style={{ fontSize: 11, color: '#c62828', marginTop: 5 }}>
            Nên dùng {opt.optimalSid} cm
          </div>
        )}
        {opt && sid === opt.optimalSid && (
          <div style={{ fontSize: 11, color: '#2e7d32', marginTop: 5 }}>
            Đúng SID
          </div>
        )}
      </div>

      <hr className="param-divider" />

      {/* Grid */}
      <div className="param-section">
        <div className="param-label">Grid (lưới chống tán xạ)</div>
        <div className="grid-toggle">
          <button
            className={`toggle-btn ${grid ? 'active-yes' : ''}`}
            onClick={() => onChange({ ...params, grid: true })}
          >
            ✓ Có Grid
          </button>
          <button
            className={`toggle-btn ${!grid ? 'active-no' : ''}`}
            onClick={() => onChange({ ...params, grid: false })}
          >
            ✗ Không Grid
          </button>
        </div>
        {opt && grid !== opt.gridRequired && (
          <div style={{ fontSize: 11, color: '#c62828', marginTop: 6 }}>
            {opt.gridRequired ? '⚠ Tư thế này cần dùng grid' : '⚠ Tư thế này không cần grid'}
          </div>
        )}
      </div>
    </div>
  );
}
