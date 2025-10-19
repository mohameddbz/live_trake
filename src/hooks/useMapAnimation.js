import { useCallback, useRef, useState } from 'react';
import { interpolatePositions, createMarkerHTML, calculateBearing, getColorBySpeed } from '../utils/mapUtils';

export const useMapAnimation = (leafletRef, selectedVehicle) => {
  const animationFrames = useRef({});
  const [animatingVehicles, setAnimatingVehicles] = useState(new Set());

  const animateVehicle = useCallback(
    (imei, vehicleMarkers, vehiclePositions, vehicleLines) => {
      const L = leafletRef.current;
      const posData = vehiclePositions.current[imei];
      
      if (!posData || !posData.previous) return;

      const oldPos = posData.previous;
      const newPos = posData.current;
      const speed = newPos.speed || 0;
      const polylineColor = getColorBySpeed(speed, 120); // Pass speed and max speed

      const interpolatedPoints = interpolatePositions(oldPos, newPos, 30);

      let startTime = null;
      const duration = 8000;

      const animate = (currentTime) => {
        if (!startTime) startTime = currentTime;
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const stepIndex = Math.floor(progress * (interpolatedPoints.length - 1));

        if (
          stepIndex < interpolatedPoints.length &&
          vehicleMarkers.current[imei]
        ) {
          const point = interpolatedPoints[stepIndex];
          const bearing =
            stepIndex < interpolatedPoints.length - 1
              ? calculateBearing(
                  point.lat,
                  point.lng,
                  interpolatedPoints[stepIndex + 1].lat,
                  interpolatedPoints[stepIndex + 1].lng
                )
              : newPos.angle;

          // Update marker position
          vehicleMarkers.current[imei].setLatLng([point.lat, point.lng]);

          // Update marker icon
          const bgColor = selectedVehicle === imei ? '#ff6b35' : '#1e88e5';
          const html = createMarkerHTML(bgColor, bearing, selectedVehicle === imei);

          vehicleMarkers.current[imei].setIcon(
            L.divIcon({
              html,
              iconSize: [50, 50],
              className: 'vehicle-icon',
            })
          );

          // Add point to polyline with speed-based color
          vehicleLines.current[imei].addLatLng([point.lat, point.lng]);
          
          // Update polyline style with speed-based color
          vehicleLines.current[imei].setStyle({
            color: polylineColor,
            weight: 3,
            opacity: 0.7,
          });

          if (progress < 1) {
            animationFrames.current[imei] = requestAnimationFrame(animate);
          } else {
            setAnimatingVehicles((prev) => {
              const newSet = new Set(prev);
              newSet.delete(imei);
              return newSet;
            });
          }
        }
      };

      setAnimatingVehicles((prev) => new Set(prev).add(imei));
      animationFrames.current[imei] = requestAnimationFrame(animate);
    },
    [leafletRef, selectedVehicle]
  );

  return { animateVehicle, animatingVehicles, animationFrames };
};