import React from 'react';
import './styles.css';

const VehicleCard = ({ 
  vehicle, 
  imei, 
  isSelected, 
  onSelect 
}) => {
  return (
    <div
      className={`vehicle-card ${isSelected ? 'vehicle-card--selected' : ''}`}
      onClick={() => onSelect(imei)}
      onMouseEnter={(e) => {
        if (!isSelected) {
          e.currentTarget.classList.add('vehicle-card--hover');
        }
      }}
      onMouseLeave={(e) => {
        if (!isSelected) {
          e.currentTarget.classList.remove('vehicle-card--hover');
        }
      }}
    >
      <div className="vehicle-card__header">
        <div className="vehicle-card__name-group">
          <div className="vehicle-card__icon">
            {vehicle.name.charAt(0).toUpperCase()}
          </div>
          <span>{vehicle.name}</span>
        </div>
        <div 
          className={`vehicle-card__status ${
            vehicle.speed > 0 ? 'vehicle-card__status--active' : ''
          }`}
        />
      </div>

      <div className="vehicle-card__stats">
        <div className={`stat-row ${isSelected ? 'stat-row--selected' : ''}`}>
          <span className="stat-row__label">⚡ Speed</span>
          <span className="stat-row__value">{vehicle.speed} km/h</span>
        </div>

        <div className={`stat-row ${isSelected ? 'stat-row--selected' : ''}`}>
          <span className="stat-row__label">🧭 Bearing</span>
          <span className="stat-row__value">{vehicle.angle}°</span>
        </div>

        <div className={`coordinates ${isSelected ? 'coordinates--selected' : ''}`}>
          📍 {vehicle.lat.toFixed(4)}° N<br/>
          📍 {vehicle.lng.toFixed(4)}° E
        </div>
      </div>
    </div>
  );
};

export default VehicleCard;