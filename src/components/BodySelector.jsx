import React, { useState } from 'react';
import { BODY_PARTS, getProjectionsForBodyPart } from '../data/projections.js';

const BODY_PART_ICONS = {
  'Chest': '🫁',
  'Lumbar Spine': '🦴',
  'Cervical Spine': '🔬',
  'Knee': '🦵',
  'Hand': '✋',
  'Foot': '🦶',
  'Pelvis': '⬜',
  'Abdomen': '🫃',
};

export default function BodySelector({ selectedProjection, onSelectProjection }) {
  const [expandedPart, setExpandedPart] = useState(
    selectedProjection ? selectedProjection.bodyPart : 'Chest'
  );

  function handleBodyPartClick(bodyPart) {
    if (expandedPart === bodyPart.id) {
      setExpandedPart(null);
    } else {
      setExpandedPart(bodyPart.id);
    }
  }

  return (
    <div className="sidebar-scroll">
      <div className="sidebar-section-label">Phần cơ thể</div>
      {BODY_PARTS.map(bp => {
        const projs = getProjectionsForBodyPart(bp.id);
        const isExpanded = expandedPart === bp.id;
        const isActive = selectedProjection && selectedProjection.bodyPart === bp.id;

        return (
          <div key={bp.id}>
            <button
              className={`body-part-btn ${isActive ? 'active' : ''}`}
              onClick={() => handleBodyPartClick(bp)}
            >
              <span className="body-part-icon">
                {BODY_PART_ICONS[bp.id] || '📋'}
              </span>
              <span>{bp.nameVN}</span>
              <span style={{ marginLeft: 'auto', fontSize: 11, opacity: 0.6 }}>
                {isExpanded ? '▲' : '▼'}
              </span>
            </button>

            {isExpanded && (
              <div className="projection-list">
                {projs.map(proj => (
                  <button
                    key={proj.id}
                    className={`projection-btn ${selectedProjection?.id === proj.id ? 'active' : ''}`}
                    onClick={() => onSelectProjection(proj)}
                  >
                    {proj.view} — {proj.nameVN}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
