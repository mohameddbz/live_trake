import React, { useState, useEffect, useRef } from 'react';

const VehicleTrackingMap = () => {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const leafletRef = useRef(null);
  const vehicleMarkers = useRef({});
  const vehicleLines = useRef({});
  const vehiclePositions = useRef({});
  const animationFrames = useRef({});
  const [vehicles, setVehicles] = useState({});
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [animatingVehicles, setAnimatingVehicles] = useState(new Set());
  const [leafletLoaded, setLeafletLoaded] = useState(false);

  // Load Leaflet library
  useEffect(() => {
    const loadLeaflet = async () => {
      if (window.L) {
        leafletRef.current = window.L;
        setLeafletLoaded(true);
        return;
      }

      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
      document.head.appendChild(link);

      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
      script.async = true;
      script.onload = () => {
        leafletRef.current = window.L;
        setLeafletLoaded(true);
      };
      document.head.appendChild(script);
    };

    loadLeaflet();
  }, []);

  // Initialize map
  useEffect(() => {
    if (!leafletLoaded || !mapContainer.current || map.current) return;

    const L = leafletRef.current;
    map.current = L.map(mapContainer.current).setView([20, 0], 4);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map.current);
  }, [leafletLoaded]);

  // Fetch vehicle data
  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        const response = await fetch(
          'http://server.allomapi.com/api/api.php?api=user&ver=1.0&key=AD3DC9A0997E10DD5DC4D3BB1E1A11FD&cmd=USER_GET_OBJECTS'
        );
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
            vehiclePositions.current[imei].previous = vehiclePositions.current[imei].current;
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
      const interval = setInterval(fetchVehicles, 5000);
      return () => clearInterval(interval);
  }, []);

  // Interpolate between positions
  const interpolatePositions = (pos1, pos2, steps = 10) => {
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      points.push({
        lat: pos1.lat + (pos2.lat - pos1.lat) * t,
        lng: pos1.lng + (pos2.lng - pos1.lng) * t,
      });
    }
    return points;
  };

  // Calculate bearing between two points
  const calculateBearing = (lat1, lng1, lat2, lng2) => {
    const rad = Math.PI / 180;
    const dLng = (lng2 - lng1) * rad;
    const lat1Rad = lat1 * rad;
    const lat2Rad = lat2 * rad;
    const y = Math.sin(dLng) * Math.cos(lat2Rad);
    const x =
      Math.cos(lat1Rad) * Math.sin(lat2Rad) -
      Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLng);
    const bearing = Math.atan2(y, x) * 180 / Math.PI;
    return (bearing + 360) % 360;
  };

  // Create vehicle marker
  const createVehicleMarker = (imei, vehicle, isSelected = false) => {
    const L = leafletRef.current;
    const bearing = vehicle.angle || 0;
    const bgColor = isSelected ? '#c05a15ff' : '#3b82f6';
    
    const html = `
      <div style="
        width: 40px;
        height: 40px;
        background-color: ${bgColor};
        border: 3px solid white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: rotate(${bearing}deg);
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        transition: all 0.2s;
      ">
        <div style="
          width: 0;
          height: 0;
          border-left: 8px solid transparent;
          border-right: 8px solid transparent;
          border-bottom: 16px solid white;
        "></div>
      </div>
    `;

    const icon = L.divIcon({
      html,
      iconSize: [40, 40],
      className: 'vehicle-icon',
    });

    return L.marker([vehicle.lat, vehicle.lng], { icon });
  };

  // Animate vehicle
  const animateVehicle = (imei) => {
    const L = leafletRef.current;
    const posData = vehiclePositions.current[imei];
    if (!posData || !posData.previous) return;

    const oldPos = posData.previous;
    const newPos = posData.current;
    const interpolatedPoints = interpolatePositions(oldPos, newPos, 20);

    let startTime = null;
    const duration = 8000;

    const animate = (currentTime) => {
      if (!startTime) startTime = currentTime;
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const stepIndex = Math.floor(progress * (interpolatedPoints.length - 1));

      if (stepIndex < interpolatedPoints.length && vehicleMarkers.current[imei]) {
        const point = interpolatedPoints[stepIndex];
        const bearing = stepIndex < interpolatedPoints.length - 1
          ? calculateBearing(
              point.lat,
              point.lng,
              interpolatedPoints[stepIndex + 1].lat,
              interpolatedPoints[stepIndex + 1].lng
            )
          : newPos.angle;

        vehicleMarkers.current[imei].setLatLng([point.lat, point.lng]);

        const bgColor = selectedVehicle === imei ? '#08e21aff' : '#3b82f6';
        const html = `
          <div style="
            width: 40px;
            height: 40px;
            background-color: ${bgColor};
            border: 3px solid white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            transform: rotate(${bearing}deg);
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          ">
            <div style="
              width: 0;
              height: 0;
              border-left: 8px solid transparent;
              border-right: 8px solid transparent;
              border-bottom: 16px solid white;
            "></div>
          </div>
        `;

        vehicleMarkers.current[imei].setIcon(
          L.divIcon({
            html,
            iconSize: [40, 40],
            className: 'vehicle-icon',
          })
        );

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
  };

  // Handle vehicle selection
  const handleSelectVehicle = (imei) => {
    setSelectedVehicle(imei);
    const vehicle = vehicles[imei];
    if (map.current && vehicle) {
      map.current.flyTo([vehicle.lat, vehicle.lng], 14, { duration: 1 });
    }
  };

  // Update vehicles on map
  useEffect(() => {
    if (!map.current || !leafletLoaded) return;

    const L = leafletRef.current;

    Object.entries(vehicles).forEach(([imei, vehicle]) => {
      const isSelected = selectedVehicle === imei;

      // Create marker if not exist
      if (!vehicleMarkers.current[imei]) {
        vehicleMarkers.current[imei] = createVehicleMarker(imei, vehicle, isSelected).addTo(map.current);
      }

      // Create polyline if not exist (but keep it hidden)
      if (!vehicleLines.current[imei]) {
        vehicleLines.current[imei] = L.polyline([], {
          color: '#0b0ebeff',
          weight: 3,
          opacity: 0,
          smoothFactor: 1,
        }).addTo(map.current);
      }

      // Initialize vehicle position tracking
      if (!vehiclePositions.current[imei]?.initial) {
        vehiclePositions.current[imei] = {
          ...vehiclePositions.current[imei],
          initial: [vehicle.lat, vehicle.lng],
        };
      }

      // Update marker style (color, rotation)
      const bgColor = isSelected ? '#ef4444' : '#3b82f6';
      const html = `
        <div style="
          width: 40px;
          height: 40px;
          background-color: ${bgColor};
          border: 3px solid white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          transform: rotate(${vehicle.angle}deg);
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        ">
          <div style="
            width: 0;
            height: 0;
            border-left: 8px solid transparent;
            border-right: 8px solid transparent;
            border-bottom: 16px solid white;
          "></div>
        </div>
      `;

      vehicleMarkers.current[imei].setIcon(
        L.divIcon({
          html,
          iconSize: [40, 40],
          className: 'vehicle-icon',
        })
      );

      // Show polyline for selected vehicle to trace the route
      if (isSelected) {
        vehicleLines.current[imei].setStyle({ opacity: 0.7 });
        vehicleLines.current[imei].addLatLng([vehicle.lat, vehicle.lng]);
      } else {
        vehicleLines.current[imei].setStyle({ opacity: 0 });
      }

      // Animate marker smoothly if moving
      const posData = vehiclePositions.current[imei];
      if (posData?.previous && !animatingVehicles.has(imei)) {
        animateVehicle(imei);
      } else if (!posData?.previous) {
        vehicleMarkers.current[imei].setLatLng([vehicle.lat, vehicle.lng]);
      }
    });
  }, [vehicles, animatingVehicles, selectedVehicle, leafletLoaded]);

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'Arial, sans-serif' }}>
      {/* Left Sidebar */}
      <div style={{
        width: '320px',
        backgroundColor: '#1f2937',
        color: '#fff',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '2px 0 10px rgba(0,0,0,0.2)',
      }}>
        <div style={{ padding: '20px', borderBottom: '1px solid #374151' }}>
          <h1 style={{ margin: 0, fontSize: '20px' }}>GPS Tracking</h1>
          <p style={{ margin: '5px 0 0 0', fontSize: '12px', opacity: 0.7 }}>
            Select a vehicle to track
          </p>
        </div>

        {/* Vehicle List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
          {Object.entries(vehicles).length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', opacity: 0.6 }}>
              {leafletLoaded ? 'Loading vehicles...' : 'Initializing...'}
            </div>
          ) : (
            Object.entries(vehicles).map(([imei, vehicle]) => (
              <div
                key={imei}
                onClick={() => handleSelectVehicle(imei)}
                style={{
                  backgroundColor: selectedVehicle === imei ? '#ef4444' : '#374151',
                  padding: '12px',
                  marginBottom: '8px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  border: selectedVehicle === imei ? '2px solid #fca5a5' : '2px solid transparent',
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = selectedVehicle === imei ? '#ef4444' : '#4b5563';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = selectedVehicle === imei ? '#ef4444' : '#374151';
                }}
              >
                <div style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '6px' }}>
                  {vehicle.name}
                </div>
                <div style={{ fontSize: '12px', opacity: 0.8 }}>
                  Speed: <strong>{vehicle.speed}</strong> km/h
                </div>
                <div style={{ fontSize: '12px', opacity: 0.8 }}>
                  Bearing: <strong>{vehicle.angle}°</strong>
                </div>
                <div style={{ fontSize: '11px', opacity: 0.6, marginTop: '6px' }}>
                  {vehicle.lat.toFixed(4)}, {vehicle.lng.toFixed(4)}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Selected Vehicle Details */}
        {selectedVehicle && vehicles[selectedVehicle] && (
          <div style={{
            padding: '15px',
            backgroundColor: '#111827',
            borderTop: '1px solid #374151',
            fontSize: '12px',
          }}>
            <h3 style={{ margin: '0 0 10px 0', color: '#ef4444' }}>
              🔴 {vehicles[selectedVehicle].name}
            </h3>
            <div style={{ lineHeight: '1.8' }}>
              <div>Speed: <strong>{vehicles[selectedVehicle].speed} km/h</strong></div>
              <div>Bearing: <strong>{vehicles[selectedVehicle].angle}°</strong></div>
              <div>Lat: <strong>{vehicles[selectedVehicle].lat.toFixed(6)}</strong></div>
              <div>Lng: <strong>{vehicles[selectedVehicle].lng.toFixed(6)}</strong></div>
            </div>
          </div>
        )}
      </div>

      {/* Map Container */}
      <div style={{ flex: 1, position: 'relative' }}>
        <div ref={mapContainer} style={{ width: '100%', height: '100%' }} />
        {!leafletLoaded && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            backgroundColor: '#1f2937',
            color: '#fff',
            padding: '20px 40px',
            borderRadius: '8px',
            zIndex: 1000,
          }}>
            Loading map...
          </div>
        )}
      </div>
    </div>
  );
};

export default VehicleTrackingMap;