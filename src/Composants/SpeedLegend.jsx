// Create a new file: components/SpeedLegend.jsx

import React from 'react';
import '../styles/speedLegend.css';

const SpeedLegend = ({ maxSpeed = 120 }) => {
  const speedRanges = [
    {
      color: '#00ff00',
      label: 'Slow',
      range: `0 - ${Math.floor(maxSpeed * 0.3)} km/h`,
    },
    {
      color: '#ffff00',
      label: 'Medium',
      range: `${Math.floor(maxSpeed * 0.3)} - ${Math.floor(maxSpeed * 0.6)} km/h`,
    },
    {
      color: '#ff8800',
      label: 'Fast',
      range: `${Math.floor(maxSpeed * 0.6)} - ${Math.floor(maxSpeed * 0.85)} km/h`,
    },
    {
      color: '#ff0000',
      label: 'Very Fast',
      range: `${Math.floor(maxSpeed * 0.85)} - ${maxSpeed}+ km/h`,
    },
  ];

  return (
    <div className="speed-legend">
      <div className="legend-title">Speed Legend</div>
      <div className="legend-items">
        {speedRanges.map((item, idx) => (
          <div key={idx} className="legend-item">
            <div
              className="legend-color"
              style={{ backgroundColor: item.color }}
            ></div>
            <div className="legend-info">
              <div className="legend-label">{item.label}</div>
              <div className="legend-range">{item.range}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SpeedLegend;