import React, { useEffect, useRef, useState } from 'react';
import { renderXray } from '../utils/xrayRenderer.js';

export default function Screen4_ImageView({ projection, patient, params, xrayImageUrl, setXrayImageUrl, onBack, onNext }) {
  const canvasRef = useRef(null);
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [showAdjust, setShowAdjust] = useState(false);
  const [zoom, setZoom] = useState(1);

  // Generate the X-ray image
  useEffect(() => {
    const url = renderXray(projection, { ...params, brightness, contrast });
    setXrayImageUrl(url);
  }, [projection, params]);

  // Re-render on brightness/contrast change
  useEffect(() => {
    if (!canvasRef.current) return;
    const url = renderXray(projection, { ...params, brightness, contrast });
    const img = new Image();
    img.onload = () => {
      const ctx = canvasRef.current?.getContext('2d');
      if (!ctx) return;
      canvasRef.current.width = img.width;
      canvasRef.current.height = img.height;
      ctx.drawImage(img, 0, 0);
    };
    img.src = url;
  }, [brightness, contrast]);

  // Initial render on canvas
  useEffect(() => {
    if (!canvasRef.current || !xrayImageUrl) return;
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
    };
    img.src = xrayImageUrl;
  }, [xrayImageUrl]);

  const now = new Date();
  const dateStr = now.toLocaleDateString('vi-VN') + ' ' + now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="screen s4-bg">
      {/* Top bar */}
      <div className="s4-topbar">
        <div className="s4-topbar-info">
          <h3>{patient.name} — {projection.nameVN}</h3>
          <p>{patient.dob} · {patient.gender} · {new Date().toLocaleDateString('vi-VN')}</p>
        </div>
        <div className="s4-params-badge">
          {params.kvp} kVp · {params.mas} mAs · SID {params.sid} cm · Lưới: {params.grid ? 'Có' : 'Không'}
        </div>
      </div>

      {/* X-ray display */}
      <div className="s4-main">
        <canvas
          ref={canvasRef}
          className="s4-xray-canvas"
          style={{ transform: `scale(${zoom})`, transition: 'transform 0.2s' }}
        />
      </div>

      {/* Right toolbar */}
      <div className="s4-toolbar">
        <button
          className={`s4-tool-btn ${showAdjust ? 'active' : ''}`}
          title="Điều chỉnh sáng/tối"
          onClick={() => setShowAdjust(v => !v)}
        >☀</button>
        <button
          className="s4-tool-btn"
          title="Phóng to"
          onClick={() => setZoom(z => Math.min(z + 0.2, 3))}
        >+</button>
        <button
          className="s4-tool-btn"
          title="Thu nhỏ"
          onClick={() => setZoom(z => Math.max(z - 0.2, 0.4))}
        >−</button>
        <button
          className="s4-tool-btn"
          title="Kích thước gốc"
          onClick={() => setZoom(1)}
        >⊡</button>
        <div style={{ flex: 1 }} />
        <button
          className="s4-tool-btn"
          title="Đảo màu (Invert)"
          style={{ fontSize: 12 }}
          onClick={() => {
            if (!canvasRef.current) return;
            const ctx = canvasRef.current.getContext('2d');
            const w = canvasRef.current.width, h = canvasRef.current.height;
            const id = ctx.getImageData(0, 0, w, h);
            const d = id.data;
            for (let i = 0; i < d.length; i += 4) {
              d[i]   = 255 - d[i];
              d[i+1] = 255 - d[i+1];
              d[i+2] = 255 - d[i+2];
            }
            ctx.putImageData(id, 0, 0);
          }}
        >⊘</button>
      </div>

      {/* Brightness/Contrast panel */}
      {showAdjust && (
        <div className="s4-brightness-panel">
          <label>Độ sáng (Brightness)</label>
          <input type="range" min="-80" max="80" value={brightness}
            onChange={e => setBrightness(+e.target.value)} />
          <label style={{ marginTop: 12 }}>Tương phản (Contrast)</label>
          <input type="range" min="-80" max="80" value={contrast}
            onChange={e => setContrast(+e.target.value)} />
          <button
            style={{ marginTop: 10, width: '100%', padding: '5px', background: '#2D3F55', color: '#90CAF9', border: 'none', borderRadius: 5, cursor: 'pointer', fontSize: 11 }}
            onClick={() => { setBrightness(0); setContrast(0); }}
          >
            Đặt lại
          </button>
        </div>
      )}

      {/* Bottom bar */}
      <div className="s4-bottombar">
        <button className="btn-secondary" style={{ color: '#78909C', borderColor: '#2D3F55', background: 'transparent' }} onClick={onBack}>
          ← Chụp lại
        </button>
        <div style={{ fontSize: 12, color: '#546E7A' }}>
          Xoay thiết bị nếu cần để xem tốt hơn
        </div>
        <button className="btn-primary" onClick={onNext}>
          ĐÁNH GIÁ KỸ THUẬT →
        </button>
      </div>
    </div>
  );
}
