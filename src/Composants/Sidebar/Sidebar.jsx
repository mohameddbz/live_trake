import React from 'react';
import Header from './Header';
import VehicleList from './VehicleList';
import DetailsPanel from './DetailsPanel';
import './styles.css';

const Sidebar = ({ 
  vehicles, 
  selectedVehicle, 
  onSelectVehicle, 
  leafletLoaded 
}) => {
  return (
    <aside className="sidebar">
      <Header />
      <VehicleList
        vehicles={vehicles}
        selectedVehicle={selectedVehicle}
        onSelectVehicle={onSelectVehicle}
        isLoading={leafletLoaded}
      />
      {selectedVehicle && vehicles[selectedVehicle] && (
        <DetailsPanel vehicle={vehicles[selectedVehicle]} />
      )}
    </aside>
  );
};

export default Sidebar;