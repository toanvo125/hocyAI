import React from 'react';

/**
 * RoomDiagram
 * SVG side-view of the X-ray room. Animates tube position based on
 * tubePosition prop: 'front' | 'behind' | 'side'
 */
export default function RoomDiagram({ projection }) {
  const pos = projection?.tubePosition || 'front';
  const view = projection?.view || '';

  // Layout constants
  const W = 260, H = 150;
  const cx = W / 2;        // horizontal center
  const patientY = H / 2 + 10;
  const detectorX = cx;

  // Tube position based on projection type
  let tubeX, tubeY, rayAngle, label;

  if (pos === 'behind') {
    // PA: tube behind patient, detector in front
    tubeX = cx + 55;
    tubeY = patientY - 5;
    rayAngle = 180; // left
    label = 'PA';
  } else if (pos === 'side') {
    // Lateral: tube to one side
    tubeX = cx - 55;
    tubeY = patientY - 30;
    rayAngle = 90; // pointing down-right
    label = 'Lateral';
  } else {
    // AP: tube in front of patient
    tubeX = cx - 55;
    tubeY = patientY - 5;
    rayAngle = 0; // right
    label = 'AP';
  }

  // Detector rectangle
  const detW = 10, detH = 50;

  // Animate tube with CSS transition via key
  const key = `${pos}-${view}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="room-svg"
      style={{ overflow: 'visible' }}
    >
      {/* Room outline */}
      <rect x="10" y="10" width={W - 20} height={H - 16}
        fill="#f0f4f8" stroke="#c8d8e8" strokeWidth="1.5" rx="6" />

      {/* Patient (center) — simple figure */}
      <g transform={`translate(${cx}, ${patientY})`} key={key}>
        {/* Body outline (oval) */}
        <ellipse cx="0" cy="0" rx="16" ry="28"
          fill="#fde8d0" stroke="#c8905a" strokeWidth="1.5" />
        {/* Head */}
        <circle cx="0" cy="-35" r="9"
          fill="#fde8d0" stroke="#c8905a" strokeWidth="1.5" />
        {/* Arms */}
        <line x1="-16" y1="-10" x2="-26" y2="10"
          stroke="#c8905a" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="16" y1="-10" x2="26" y2="10"
          stroke="#c8905a" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      {/* Detector */}
      {pos === 'behind' ? (
        // Detector is left of patient (patient standing, detector in front)
        <g>
          <rect
            x={cx - 70 - detW}
            y={patientY - detH / 2}
            width={detW}
            height={detH}
            fill="#1565c0"
            stroke="#0d47a1"
            strokeWidth="1"
            rx="2"
          />
          <text x={cx - 70 - detW / 2} y={patientY + detH / 2 + 12}
            textAnchor="middle" fontSize="9" fill="#555">Detector</text>
        </g>
      ) : pos === 'side' ? (
        // Lateral: detector is to the right
        <g>
          <rect
            x={cx + 50}
            y={patientY - detH / 2}
            width={detW}
            height={detH}
            fill="#1565c0"
            stroke="#0d47a1"
            strokeWidth="1"
            rx="2"
          />
          <text x={cx + 55 + detW / 2} y={patientY + detH / 2 + 12}
            textAnchor="middle" fontSize="9" fill="#555">Detector</text>
        </g>
      ) : (
        // AP: detector behind patient (right side)
        <g>
          <rect
            x={cx + 60}
            y={patientY - detH / 2}
            width={detW}
            height={detH}
            fill="#1565c0"
            stroke="#0d47a1"
            strokeWidth="1"
            rx="2"
          />
          <text x={cx + 65 + detW / 2} y={patientY + detH / 2 + 12}
            textAnchor="middle" fontSize="9" fill="#555">Detector</text>
        </g>
      )}

      {/* X-ray tube */}
      <g>
        <circle cx={tubeX} cy={tubeY} r="13"
          fill="#fff3e0" stroke="#e65100" strokeWidth="2" />
        {/* X symbol */}
        <line x1={tubeX - 7} y1={tubeY - 7} x2={tubeX + 7} y2={tubeY + 7}
          stroke="#e65100" strokeWidth="2.5" strokeLinecap="round" />
        <line x1={tubeX + 7} y1={tubeY - 7} x2={tubeX - 7} y2={tubeY + 7}
          stroke="#e65100" strokeWidth="2.5" strokeLinecap="round" />

        {/* Beam rays */}
        {renderBeam(tubeX, tubeY, pos, cx, patientY)}

        <text x={tubeX} y={tubeY - 20}
          textAnchor="middle" fontSize="9" fill="#e65100" fontWeight="600">
          Ống tia X
        </text>
      </g>

      {/* SID arrow */}
      {renderSidArrow(pos, cx, patientY, tubeX, tubeY)}

      {/* Label */}
      <text x={W - 14} y={H - 8}
        textAnchor="end" fontSize="9" fill="#90a4ae" fontStyle="italic">
        {projection?.nameVN || ''}
      </text>
    </svg>
  );
}

function renderBeam(tubeX, tubeY, pos, cx, patientY) {
  // Draw 3 beam lines from tube toward patient
  const beamColor = 'rgba(255, 200, 50, 0.55)';
  const beamWidth = 1.5;

  let targets;
  if (pos === 'behind') {
    targets = [[cx + 16, patientY - 10], [cx + 16, patientY], [cx + 16, patientY + 10]];
  } else if (pos === 'side') {
    targets = [[cx - 16, patientY - 10], [cx - 16, patientY], [cx - 16, patientY + 10]];
  } else {
    targets = [[cx - 16, patientY - 10], [cx - 16, patientY], [cx - 16, patientY + 10]];
  }

  return targets.map(([tx, ty], i) => (
    <line
      key={i}
      x1={tubeX} y1={tubeY}
      x2={tx} y2={ty}
      stroke={beamColor}
      strokeWidth={beamWidth}
      strokeDasharray="4,3"
    />
  ));
}

function renderSidArrow(pos, cx, patientY, tubeX, tubeY) {
  // Just a small label near the beam
  const midX = (tubeX + cx) / 2;
  const midY = (tubeY + patientY) / 2 - 8;
  return (
    <text x={midX} y={midY} textAnchor="middle" fontSize="8.5" fill="#78909c">
      SID ↔
    </text>
  );
}
