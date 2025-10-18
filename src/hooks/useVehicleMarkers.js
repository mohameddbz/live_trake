import { useRef } from 'react';
import { COLORS } from '../utils/constants';
import { createMarkerHTML } from '../utils/mapUtils';

export const useVehicleMarkers = (leafletRef) => {
  const vehicleMarkers = useRef({});
  const vehicleLines = useRef({});

  const createVehicleMarker = (imei, vehicle, isSelected = false) => {
    const L = leafletRef.current;
    const bearing = vehicle.angle || 0;
    const bgColor = isSelected ? COLORS.accent : COLORS.primary;
    const isDarkBg = isSelected;

    const html = createMarkerHTML(bgColor, bearing, isDarkBg);
    const icon = L.divIcon({
      html,
      iconSize: [50, 50],
      className: 'vehicle-icon',
    });

    return L.marker([vehicle.lat, vehicle.lng], { icon });
  };

  const createPolyline = (L, color) => {
    return L.polyline([], {
      color,
      weight: 6,
      opacity: 1,
      smoothFactor: 1,
    });
  };

  return {
    vehicleMarkers,
    vehicleLines,
    createVehicleMarker,
    createPolyline,
  };
};