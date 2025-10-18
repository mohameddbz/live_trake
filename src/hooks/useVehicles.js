import { useEffect, useRef, useState } from 'react';
import { API_CONFIG } from '../utils/constants';

export const useVehicles = () => {
  const [vehicles, setVehicles] = useState({});
  const vehiclePositions = useRef({});

  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        const url = `${API_CONFIG.baseUrl}?${new URLSearchParams(
          API_CONFIG.params
        ).toString()}`;
        const response = await fetch(url);
        const data = await response.json();

        data.forEach((vehicle) => {
          const imei = vehicle.imei;
          const newPos = {
            lat: parseFloat(vehicle.lat),
            lng: parseFloat(vehicle.lng),
            angle: parseFloat(vehicle.angle),
            speed: parseFloat(vehicle.speed),
            name: vehicle.name,
            timestamp: new Date().getTime(),
          };

          if (vehiclePositions.current[imei]) {
            vehiclePositions.current[imei].previous =
              vehiclePositions.current[imei].current;
          }

          if (!vehiclePositions.current[imei]) {
            vehiclePositions.current[imei] = { current: newPos, previous: null };
          } else {
            vehiclePositions.current[imei].current = newPos;
          }

          setVehicles((prev) => ({
            ...prev,
            [imei]: newPos,
          }));
        });
      } catch (error) {
        console.error('Error fetching vehicles:', error);
      }
    };

    fetchVehicles();
    const interval = setInterval(fetchVehicles, API_CONFIG.updateInterval);
    return () => clearInterval(interval);
  }, []);

  return { vehicles, vehiclePositions };
};
