import React, { useState } from 'react';
import { PROJECTIONS } from '../data/projections.js';

// Body parts with SVG region IDs
const BODY_PARTS = [
  { id: 'Chest',          label: 'Ngực',                svgId: 'bp-chest' },
  { id: 'Abdomen',        label: 'Bụng',                svgId: 'bp-abdomen' },
  { id: 'Pelvis',         label: 'Khung chậu',          svgId: 'bp-pelvis' },
  { id: 'Lumbar Spine',   label: 'Cột sống thắt lưng', svgId: 'bp-lumbar' },
  { id: 'Cervical Spine', label: 'Cột sống cổ',        svgId: 'bp-cervical' },
  { id: 'Knee',           label: 'Gối / Chi dưới',     svgId: 'bp-knee' },
  { id: 'Hand',           label: 'Bàn tay / Chi trên', svgId: 'bp-hand' },
  { id: 'Foot',           label: 'Bàn chân',           svgId: 'bp-foot' },
];

function HumanBodySVG({ selectedPart, onSelect }) {
  const fill = (id) => BODY_PARTS.find(b => b.svgId === id)?.id === selectedPart
    ? '#1565C0' : '#90CAF9';
  const hover = { cursor: 'pointer' };

  return (
    <svg width="100" height="260" viewBox="0 0 100 260" style={{ flexShrink: 0 }}>
      {/* Head */}
      <ellipse cx="50" cy="18" rx="18" ry="20"
        fill={fill('bp-cervical')} style={hover}
        onClick={() => onSelect('Cervical Spine')} />
      {/* Neck */}
      <rect x="43" y="36" width="14" height="14"
        fill={fill('bp-cervical')} style={hover}
        onClick={() => onSelect('Cervical Spine')} />
      {/* Chest */}
      <rect x="28" y="50" width="44" height="55" rx="6"
        fill={fill('bp-chest')} style={hover}
        onClick={() => onSelect('Chest')} />
      {/* Arms (hands) */}
      <rect x="5" y="52" width="20" height="52" rx="8"
        fill={fill('bp-hand')} style={hover}
        onClick={() => onSelect('Hand')} />
      <rect x="75" y="52" width="20" height="52" rx="8"
        fill={fill('bp-hand')} style={hover}
        onClick={() => onSelect('Hand')} />
      {/* Abdomen */}
      <rect x="28" y="106" width="44" height="38" rx="4"
        fill={fill('bp-abdomen')} style={hover}
        onClick={() => onSelect('Abdomen')} />
      {/* Lumbar */}
      <rect x="28" y="145" width="44" height="26" rx="4"
        fill={fill('bp-lumbar')} style={hover}
        onClick={() => onSelect('Lumbar Spine')} />
      {/* Pelvis */}
      <rect x="24" y="172" width="52" height="28" rx="6"
        fill={fill('bp-pelvis')} style={hover}
        onClick={() => onSelect('Pelvis')} />
      {/* Legs (knee) */}
      <rect x="24" y="202" width="20" height="58" rx="8"
        fill={fill('bp-knee')} style={hover}
        onClick={() => onSelect('Knee')} />
      <rect x="56" y="202" width="20" height="58" rx="8"
        fill={fill('bp-knee')} style={hover}
        onClick={() => onSelect('Knee')} />
      {/* Feet */}
      <ellipse cx="34" cy="260" rx="16" ry="8"
        fill={fill('bp-foot')} style={hover}
        onClick={() => onSelect('Foot')} />
      <ellipse cx="66" cy="260" rx="16" ry="8"
        fill={fill('bp-foot')} style={hover}
        onClick={() => onSelect('Foot')} />
    </svg>
  );
}

export default function Screen1_PatientForm({ patient, setPatient, projection, setProjection, onNext }) {
  const [selectedBodyPart, setSelectedBodyPart] = useState(
    projection ? PROJECTIONS.find(p => p.id === projection)?.bodyPart || null : null
  );

  const handleBodyPartSelect = (bp) => {
    setSelectedBodyPart(bp);
    setProjection(null);
  };

  const projectionsForPart = selectedBodyPart
    ? PROJECTIONS.filter(p => p.bodyPart === selectedBodyPart)
    : [];

  const canProceed = patient.name.trim() && patient.dob && patient.gender && projection;

  return (
    <div className="screen s1-bg">
      <div className="s1-card">
        {/* LEFT: Patient Info */}
        <div className="s1-left">
          <div className="s1-col-title">Phiếu chỉ định chụp X-quang</div>

          <div className="s1-field">
            <label>Họ tên bệnh nhân *</label>
            <input type="text" value={patient.name}
              placeholder="Nhập họ và tên đầy đủ"
              onChange={e => setPatient(p => ({ ...p, name: e.target.value }))} />
          </div>

          <div className="s1-field">
            <label>Năm sinh *</label>
            <input type="number" value={patient.dob}
              placeholder="VD: 1985"
              min="1900" max="2025"
              onChange={e => setPatient(p => ({ ...p, dob: e.target.value }))} />
          </div>

          <div className="s1-field">
            <label>Giới tính *</label>
            <div className="s1-radio-group">
              {['Nam', 'Nữ'].map(g => (
                <label key={g} className="s1-radio-label">
                  <input type="radio" name="gender" value={g}
                    checked={patient.gender === g}
                    onChange={() => setPatient(p => ({ ...p, gender: g }))} />
                  {g}
                </label>
              ))}
            </div>
          </div>

          <div className="s1-field">
            <label>Mã bệnh nhân</label>
            <input type="text" value={patient.id || ''}
              placeholder="Tùy chọn"
              onChange={e => setPatient(p => ({ ...p, id: e.target.value }))} />
          </div>

          <div className="s1-field">
            <label>Bác sĩ chỉ định</label>
            <input type="text" value={patient.doctorName}
              placeholder="Tên bác sĩ"
              onChange={e => setPatient(p => ({ ...p, doctorName: e.target.value }))} />
          </div>

          <div className="s1-field">
            <label>Chẩn đoán / Lý do chụp</label>
            <textarea value={patient.indication}
              placeholder="Nhập lý do chụp hoặc chẩn đoán lâm sàng..."
              onChange={e => setPatient(p => ({ ...p, indication: e.target.value }))} />
          </div>
        </div>

        {/* RIGHT: Exam Selection */}
        <div className="s1-right">
          <div className="s1-col-title">Chọn kỹ thuật chụp</div>

          <div className="body-diagram-wrap">
            <HumanBodySVG selectedPart={selectedBodyPart} onSelect={handleBodyPartSelect} />
            <div className="body-part-labels">
              <div style={{ fontSize: 11, color: '#90A4AE', marginBottom: 6, fontWeight: 600 }}>
                BỘ PHẬN CƠ THỂ
              </div>
              {BODY_PARTS.map(bp => (
                <button
                  key={bp.id}
                  className={`body-part-btn ${selectedBodyPart === bp.id ? 'selected' : ''}`}
                  onClick={() => handleBodyPartSelect(bp.id)}
                >
                  {bp.label}
                </button>
              ))}
            </div>
          </div>

          {selectedBodyPart && projectionsForPart.length > 0 && (
            <>
              <div className="proj-grid-title">
                Chọn tư thế chụp — {BODY_PARTS.find(b => b.id === selectedBodyPart)?.label}
              </div>
              <div className="projection-grid">
                {projectionsForPart.map(proj => (
                  <div
                    key={proj.id}
                    className={`proj-card ${projection === proj.id ? 'selected' : ''}`}
                    onClick={() => setProjection(proj.id)}
                  >
                    <div className="proj-card-name">{proj.nameVN}</div>
                    <div className="proj-card-pos">{proj.patientPosition.slice(0, 65)}{proj.patientPosition.length > 65 ? '...' : ''}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {!selectedBodyPart && (
            <div style={{ textAlign: 'center', color: '#90A4AE', fontSize: 13, marginTop: 20, padding: 20, background: '#F0F4F8', borderRadius: 10 }}>
              Nhấn vào sơ đồ cơ thể hoặc chọn bộ phận bên trái để xem các tư thế chụp
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="s1-footer">
          {!canProceed && (
            <span style={{ fontSize: 12, color: '#90A4AE', marginRight: 'auto' }}>
              {!patient.name.trim() ? '* Vui lòng nhập họ tên bệnh nhân' :
               !patient.dob ? '* Vui lòng nhập năm sinh' :
               !projection ? '* Vui lòng chọn tư thế chụp' : ''}
            </span>
          )}
          <button
            className="btn-primary"
            disabled={!canProceed}
            onClick={onNext}
          >
            BẮT ĐẦU MÔ PHỎNG →
          </button>
        </div>
      </div>
    </div>
  );
}
