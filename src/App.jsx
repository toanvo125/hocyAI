import React, { useState, useCallback, useMemo } from 'react';
import BodySelector from './components/BodySelector.jsx';
import ParameterPanel from './components/ParameterPanel.jsx';
import ImageViewer from './components/ImageViewer.jsx';
import ScoringPanel from './components/ScoringPanel.jsx';
import RoomDiagram from './components/RoomDiagram.jsx';
import { scoreTechnique, PROJECTIONS } from './data/projections.js';

const DEFAULT_PARAMS = { kvp: 80, mas: 10, sid: 100, grid: false };

function getDefaultParamsForProjection(projection) {
  if (!projection) return DEFAULT_PARAMS;
  return {
    kvp: projection.optimalKvp.ideal,
    mas: closestMas(projection.optimalMas.ideal),
    sid: projection.optimalSid,
    grid: projection.gridRequired,
  };
}

const MAS_VALUES = [1, 2, 3, 5, 8, 10, 16, 20, 25, 32, 40, 50, 80, 100];

function closestMas(ideal) {
  return MAS_VALUES.reduce((prev, curr) =>
    Math.abs(curr - ideal) < Math.abs(prev - ideal) ? curr : prev
  );
}

export default function App() {
  const [selectedProjection, setSelectedProjection] = useState(PROJECTIONS[0]);
  const [params, setParams] = useState(getDefaultParamsForProjection(PROJECTIONS[0]));
  const [imageDataUrl, setImageDataUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [renderError, setRenderError] = useState(null);

  // Real-time scoring updates as params change
  const scoreResult = useMemo(() => {
    if (!selectedProjection) return null;
    return scoreTechnique(selectedProjection, params);
  }, [selectedProjection, params]);

  function handleSelectProjection(proj) {
    setSelectedProjection(proj);
    setParams(getDefaultParamsForProjection(proj));
    setImageDataUrl(null);
    setRenderError(null);
  }

  async function handleShoot() {
    if (!selectedProjection) return;
    setLoading(true);
    setRenderError(null);
    setImageDataUrl(null);

    try {
      // Check if electronAPI is available (running inside Electron)
      if (window.electronAPI) {
        const result = await window.electronAPI.renderXray({
          projection: selectedProjection.id,
          kvp: params.kvp,
          mas: params.mas,
          sid: params.sid,
          grid: params.grid,
        });

        if (result.success) {
          setImageDataUrl(result.dataUrl);
        } else {
          setRenderError(result.error || 'Lỗi không xác định từ Python');
        }
      } else {
        // Running in browser without Electron — show a demo fallback
        await new Promise(r => setTimeout(r, 1200));
        setRenderError('Chạy trong trình duyệt — cần Electron để gọi Python render. Chạy: npm start');
      }
    } catch (err) {
      setRenderError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-icon">🏥</span>
          <h1>HocyAI X-Quang</h1>
          <p>Mô phỏng kỹ thuật X-quang</p>
        </div>
        <BodySelector
          selectedProjection={selectedProjection}
          onSelectProjection={handleSelectProjection}
        />
      </aside>

      {/* ── Main ────────────────────────────────────────────────────── */}
      <div className="main">
        {/* Header bar */}
        <header className="main-header">
          <div>
            <h2>
              {selectedProjection
                ? selectedProjection.nameVN
                : 'Chọn tư thế chụp'}
            </h2>
            {selectedProjection && (
              <div className="projection-meta">
                {selectedProjection.patientPosition}
              </div>
            )}
          </div>

          <button
            className="shoot-btn"
            onClick={handleShoot}
            disabled={loading || !selectedProjection}
          >
            {loading ? (
              <>
                <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                Đang xử lý...
              </>
            ) : (
              <>📸 Chụp X-quang</>
            )}
          </button>
        </header>

        {/* Content grid */}
        {selectedProjection ? (
          <div className="main-content">
            {/* Left column */}
            <div className="left-col">
              {/* Top row: diagram + projection info */}
              <div className="top-row">
                {/* Room Diagram */}
                <div className="panel">
                  <div className="panel-title">🏗 Sơ đồ phòng chụp</div>
                  <div className="room-diagram-wrap">
                    <RoomDiagram projection={selectedProjection} />
                  </div>
                </div>

                {/* Projection Info */}
                <div className="panel proj-info-panel">
                  <div className="panel-title">📋 Thông tin tư thế</div>
                  <div className="proj-info-row">
                    <span className="proj-info-label">Tư thế bệnh nhân</span>
                    <span className="proj-info-val">{selectedProjection.patientPosition}</span>
                  </div>
                  <div className="proj-info-row">
                    <span className="proj-info-label">Tia trung tâm</span>
                    <span className="proj-info-val">{selectedProjection.centralRay}</span>
                  </div>
                  <div className="proj-info-row">
                    <span className="proj-info-label">Giới hạn trường chiếu</span>
                    <span className="proj-info-val">{selectedProjection.collimation}</span>
                  </div>
                  <div className="proj-info-row">
                    <span className="proj-info-label">Cấu trúc giải phẫu</span>
                    <div className="anatomy-chips">
                      {selectedProjection.anatomy.map(a => (
                        <span key={a} className="anatomy-chip">{a}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* X-ray image */}
              <ImageViewer
                imageDataUrl={imageDataUrl}
                loading={loading}
                error={renderError}
              />
            </div>

            {/* Right column: Parameters */}
            <ParameterPanel
              params={params}
              projection={selectedProjection}
              onChange={setParams}
            />

            {/* Bottom row: Scoring (spans both columns) */}
            <ScoringPanel scoreResult={scoreResult} />
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-icon">🩻</span>
            <h3>Chọn tư thế chụp X-quang</h3>
            <p>
              Chọn phần cơ thể và tư thế từ menu bên trái để bắt đầu luyện tập
              kỹ thuật X-quang.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
