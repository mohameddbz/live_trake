import React from 'react';
import './styles.css';

const DetailsPanel = ({ vehicle }) => {
  if (!vehicle) return null;

  return (
    <div className="details-panel">
      <div className="details-panel__title">
        🔴 {vehicle.name}
      </div>
      <div className="details-panel__content">
        <div className="detail-row">
          <span className="detail-row__label">Speed</span>
          <span className="detail-row__value">{vehicle.speed} km/h</span>
        </div>
        <div className="detail-row">
          <span className="detail-row__label">Bearing</span>
          <span className="detail-row__value">{vehicle.angle}°</span>
        </div>
        <div className="detail-row">
          <span className="detail-row__label">Latitude</span>
          <span className="detail-row__value">{vehicle.lat.toFixed(6)}</span>
        </div>
        <div className="detail-row">
          <span className="detail-row__label">Longitude</span>
          <span className="detail-row__value">{vehicle.lng.toFixed(6)}</span>
        </div>
      </div>
    </div>
  );
};

export default DetailsPanel;