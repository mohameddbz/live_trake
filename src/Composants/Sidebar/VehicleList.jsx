import React from 'react';
import VehicleCard from './VehicleCard';
import EmptyState from '../shared/EmptyState';
import './styles.css';

const VehicleList = ({ 
  vehicles, 
  selectedVehicle, 
  onSelectVehicle, 
  isLoading 
}) => {
  return (
    <div className="vehicle-list">
      {Object.entries(vehicles).length === 0 ? (
        <EmptyState isLoading={isLoading} />
      ) : (
        Object.entries(vehicles).map(([imei, vehicle]) => (
          <VehicleCard
            key={imei}
            imei={imei}
            vehicle={vehicle}
            isSelected={selectedVehicle === imei}
            onSelect={onSelectVehicle}
          />
        ))
      )}
    </div>
  );
};

export default VehicleList;