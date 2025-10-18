import React, { useRef, useState, useEffect } from 'react';
import Sidebar from './Sidebar/Sidebar';
import Map from './Map/Map';
import { useLeaflet } from '../hooks/useLeaflet';
import { useVehicles } from '../hooks/useVehicles';
import { useVehicleMarkers } from '../hooks/useVehicleMarkers';
import { useMapAnimation } from '../hooks/useMapAnimation';
import { COLORS } from '../utils/constants';
import { createMarkerHTML } from '../utils/mapUtils';
import '../styles/global.css';

const VehicleTrackingMap = () => {
  const mapRef = useRef(null);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  
  const { leafletRef, leafletLoaded } = useLeaflet();
  const { vehicles, vehiclePositions } = useVehicles();
  const { 
    vehicleMarkers,
    vehicleLines,
    createVehicleMarker,
    createPolyline,
  } = useVehicleMarkers(leafletRef);
  
  const { animateVehicle, animatingVehicles } = useMapAnimation(
    leafletRef,
    selectedVehicle
  );

  const handleSelectVehicle = (imei) => {
    setSelectedVehicle(imei);
    const vehicle = vehicles[imei];
    if (mapRef.current && vehicle) {
      mapRef.current.flyTo([vehicle.lat, vehicle.lng], 14, { duration: 1 });
    }
  };

  // Update markers on map when vehicles change
  useEffect(() => {
    if (!mapRef.current || !leafletLoaded) return;

    const L = leafletRef.current;

    Object.entries(vehicles).forEach(([imei, vehicle]) => {
      const isSelected = selectedVehicle === imei;

      // Create marker if not exist
      if (!vehicleMarkers.current[imei]) {
        vehicleMarkers.current[imei] = createVehicleMarker(
          imei,
          vehicle,
          isSelected
        ).addTo(mapRef.current);
      }

      // Create polyline if not exist
      if (!vehicleLines.current[imei]) {
        vehicleLines.current[imei] = createPolyline(
          L,
          COLORS.primaryDark
        ).addTo(mapRef.current);
      }

      // Initialize vehicle position tracking
      if (!vehiclePositions.current[imei]?.initial) {
        vehiclePositions.current[imei] = {
          ...vehiclePositions.current[imei],
          initial: [vehicle.lat, vehicle.lng],
        };
      }

      // Update marker style
      const bgColor = isSelected ? COLORS.accent : COLORS.primary;
      const isDarkBg = isSelected;
      const html = createMarkerHTML(bgColor, vehicle.angle, isDarkBg);

      vehicleMarkers.current[imei].setIcon(
        L.divIcon({
          html,
          iconSize: [50, 50],
          className: 'vehicle-icon',
        })
      );

      // Show polyline for selected vehicle
      if (isSelected) {
        vehicleLines.current[imei].setStyle({ opacity: 0.6 });
        //vehicleLines.current[imei].addLatLng([vehicle.lat, ]);
      } else {
        vehicleLines.current[imei].setStyle({ opacity: 0 });
      }

      // Animate marker smoothly if moving
      const posData = vehiclePositions.current[imei];
      if (posData?.previous && !animatingVehicles.has(imei)) {
        animateVehicle(imei, vehicleMarkers, vehiclePositions, vehicleLines);
      } else if (!posData?.previous) {
        vehicleMarkers.current[imei].setLatLng([vehicle.lat, vehicle.lng]);
      }
    });
  }, [vehicles, animatingVehicles, selectedVehicle, leafletLoaded]);

  const containerStyle = {
    display: 'flex',
    height: '100vh',
    fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
    backgroundColor: '#f5f7fa',
  };

  return (
    <div style={containerStyle}>
      <Sidebar
        vehicles={vehicles}
        selectedVehicle={selectedVehicle}
        onSelectVehicle={handleSelectVehicle}
        leafletLoaded={leafletLoaded}
      />
      <Map
        leafletRef={leafletRef}
        leafletLoaded={leafletLoaded}
        mapRef={mapRef}
      />
    </div>
  );
};

export default VehicleTrackingMap;
