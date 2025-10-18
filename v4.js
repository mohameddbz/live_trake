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

  useEffect(() => {
    if (!leafletLoaded || !mapContainer.current || map.current) return;

    const L = leafletRef.current;
    map.current = L.map(mapContainer.current).setView([20, 0], 4);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map.current);
  }, [leafletLoaded]);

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

  const createVehicleMarker = (imei, vehicle, isSelected = false) => {
    const L = leafletRef.current;
    const bearing = vehicle.angle || 0;
    const bgColor = isSelected ? '#ff6b35' : '#1e88e5';
    
    const html = `
      <div style="
        width: 50px;
        height: 50px;
        background: linear-gradient(135deg, ${bgColor} 0%, ${isSelected ? '#ff5722' : '#1565c0'} 100%);
        border: 3px solid white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: rotate(${bearing}deg);
        box-shadow: 0 4px 15px rgba(0,0,0,0.25);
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
      iconSize: [50, 50],
      className: 'vehicle-icon',
    });

    return L.marker([vehicle.lat, vehicle.lng], { icon });
  };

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

        const bgColor = selectedVehicle === imei ? '#ff6b35' : '#1e88e5';
        const html = `
          <div style="
            width: 50px;
            height: 50px;
            background: linear-gradient(135deg, ${bgColor} 0%, ${selectedVehicle === imei ? '#ff5722' : '#1565c0'} 100%);
            border: 3px solid white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            transform: rotate(${bearing}deg);
            box-shadow: 0 4px 15px rgba(0,0,0,0.25);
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
            iconSize: [50, 50],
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

  const handleSelectVehicle = (imei) => {
    setSelectedVehicle(imei);
    const vehicle = vehicles[imei];
    if (map.current && vehicle) {
      map.current.flyTo([vehicle.lat, vehicle.lng], 14, { duration: 1 });
    }
  };

  useEffect(() => {
    if (!map.current || !leafletLoaded) return;

    const L = leafletRef.current;

    Object.entries(vehicles).forEach(([imei, vehicle]) => {
      const isSelected = selectedVehicle === imei;

      if (!vehicleMarkers.current[imei]) {
        vehicleMarkers.current[imei] = createVehicleMarker(imei, vehicle, isSelected).addTo(map.current);
      }

      if (!vehicleLines.current[imei]) {
        vehicleLines.current[imei] = L.polyline([], {
          color: '#290ad6ff',
          weight: 2.5,
          opacity: 0,
          smoothFactor: 1,
        }).addTo(map.current);
      }

      if (!vehiclePositions.current[imei]?.initial) {
        vehiclePositions.current[imei] = {
          ...vehiclePositions.current[imei],
          initial: [vehicle.lat, vehicle.lng],
        };
      }

      const bgColor = isSelected ? '#ff6b35' : '#1e88e5';
      const html = `
        <div style="
          width: 50px;
          height: 50px;
          background: linear-gradient(135deg, ${bgColor} 0%, ${isSelected ? '#ff5722' : '#1565c0'} 100%);
          border: 3px solid white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          transform: rotate(${vehicle.angle}deg);
          box-shadow: 0 4px 15px rgba(0,0,0,0.25);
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
          iconSize: [50, 50],
          className: 'vehicle-icon',
        })
      );

      if (isSelected) {
        vehicleLines.current[imei].setStyle({ opacity: 0.6 });
        vehicleLines.current[imei].addLatLng([vehicle.lat, vehicle.lng]);
      } else {
        vehicleLines.current[imei].setStyle({ opacity: 0 });
      }

      const posData = vehiclePositions.current[imei];
      if (posData?.previous && !animatingVehicles.has(imei)) {
        animateVehicle(imei);
      } else if (!posData?.previous) {
        vehicleMarkers.current[imei].setLatLng([vehicle.lat, vehicle.lng]);
      }
    });
  }, [vehicles, animatingVehicles, selectedVehicle, leafletLoaded]);

  const styles = {
    container: {
      display: 'flex',
      height: '100vh',
      fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
      backgroundColor: '#f5f7fa',
    },
    sidebar: {
      width: '380px',
      backgroundColor: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
      zIndex: 100,
    },
    header: {
      padding: '24px 20px',
      background: 'linear-gradient(135deg, #1e88e5 0%, #1565c0 100%)',
      color: 'white',
      borderBottom: '3px solid #1565c0',
    },
    headerTitle: {
      margin: '0 0 8px 0',
      fontSize: '26px',
      fontWeight: '700',
      letterSpacing: '-0.5px',
    },
    headerSubtitle: {
      margin: '0',
      fontSize: '13px',
      opacity: 0.9,
      fontWeight: '500',
    },
    vehicleList: {
      flex: 1,
      overflowY: 'auto',
      padding: '12px',
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
    },
    vehicleItem: {
      padding: '16px',
      borderRadius: '12px',
      cursor: 'pointer',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      border: '2px solid #e0e7ff',
      backgroundColor: '#f8f9ff',
      position: 'relative',
      overflow: 'hidden',
    },
    vehicleItemSelected: {
      backgroundColor: 'linear-gradient(135deg, #ff6b35 0%, #ff5722 100%)',
      borderColor: '#ff5722',
      color: 'white',
      boxShadow: '0 6px 16px rgba(255, 107, 53, 0.3)',
    },
    vehicleItemHover: {
      backgroundColor: '#eef2ff',
      borderColor: '#1e88e5',
      boxShadow: '0 4px 12px rgba(30, 136, 229, 0.15)',
    },
    vehicleName: {
      fontSize: '16px',
      fontWeight: '700',
      marginBottom: '12px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    vehicleIcon: {
      width: '40px',
      height: '40px',
      borderRadius: '50%',
      background: 'linear-gradient(135deg, #1e88e5 0%, #1565c0 100%)',
      color: 'white',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: '700',
      fontSize: '18px',
      marginRight: '12px',
      flexShrink: 0,
    },
    vehicleStats: {
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
    },
    statRow: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '8px 12px',
      backgroundColor: 'rgba(255, 255, 255, 0.8)',
      borderRadius: '8px',
      fontSize: '13px',
      fontWeight: '600',
    },
    statLabel: {
      color: '#64748b',
      fontSize: '12px',
      fontWeight: '600',
    },
    statValue: {
      color: '#1e88e5',
      fontSize: '14px',
      fontWeight: '700',
    },
    coordinates: {
      padding: '10px 12px',
      backgroundColor: 'rgba(229, 231, 235, 0.5)',
      borderRadius: '8px',
      fontSize: '11px',
      fontFamily: 'Courier New, monospace',
      color: '#475569',
      lineHeight: '1.6',
    },
    detailsPanel: {
      padding: '20px',
      backgroundColor: '#f8f9ff',
      borderTop: '2px solid #e0e7ff',
      boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.02)',
    },
    detailsTitle: {
      fontSize: '15px',
      fontWeight: '700',
      color: '#ff6b35',
      marginBottom: '16px',
      paddingBottom: '12px',
      borderBottom: '2px solid #ff6b35',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    },
    detailsContent: {
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
    },
    detailRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '10px 12px',
      backgroundColor: 'white',
      borderRadius: '8px',
      fontSize: '13px',
      border: '1px solid #e0e7ff',
    },
    detailLabel: {
      color: '#64748b',
      fontWeight: '600',
    },
    detailValue: {
      color: '#ff6b35',
      fontWeight: '700',
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
    },
    mapContainer: {
      flex: 1,
      position: 'relative',
      backgroundColor: '#e8eef5',
    },
    mapContent: {
      width: '100%',
      height: '100%',
    },
    loadingOverlay: {
      position: 'absolute',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      backgroundColor: 'white',
      padding: '40px 60px',
      borderRadius: '12px',
      boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15)',
      zIndex: 1000,
      textAlign: 'center',
    },
    loadingText: {
      fontSize: '16px',
      fontWeight: '600',
      color: '#1e88e5',
      marginTop: '16px',
    },
    emptyState: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '200px',
      color: '#94a3b8',
      textAlign: 'center',
    },
    emptyIcon: {
      width: '48px',
      height: '48px',
      borderRadius: '50%',
      backgroundColor: '#e2e8f0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: '12px',
      fontSize: '24px',
    },
  };

  return (
    <div style={styles.container}>
      {/* Sidebar */}
      <div style={styles.sidebar}>
        {/* Header */}
        <div style={styles.header}>
          <h1 style={styles.headerTitle}>🚗 Fleet Tracker</h1>
          <p style={styles.headerSubtitle}>Real-time Vehicle Monitoring System</p>
        </div>

        {/* Vehicle List */}
        <div style={styles.vehicleList}>
          {Object.entries(vehicles).length === 0 ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>📍</div>
              <p>{leafletLoaded ? 'Loading vehicles...' : 'Initializing...'}</p>
            </div>
          ) : (
            Object.entries(vehicles).map(([imei, vehicle]) => (
              <div
                key={imei}
                onClick={() => handleSelectVehicle(imei)}
                style={{
                  ...styles.vehicleItem,
                  ...(selectedVehicle === imei ? {
                    background: 'linear-gradient(135deg, #ff6b35 0%, #ff5722 100%)',
                    borderColor: '#ff5722',
                    color: 'white',
                    boxShadow: '0 6px 16px rgba(255, 107, 53, 0.3)',
                  } : {}),
                }}
                onMouseEnter={(e) => {
                  if (selectedVehicle !== imei) {
                    e.currentTarget.style.backgroundColor = '#eef2ff';
                    e.currentTarget.style.borderColor = '#1e88e5';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(30, 136, 229, 0.15)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedVehicle !== imei) {
                    e.currentTarget.style.backgroundColor = '#f8f9ff';
                    e.currentTarget.style.borderColor = '#e0e7ff';
                    e.currentTarget.style.boxShadow = 'none';
                  }
                }}
              >
                <div style={styles.vehicleName}>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <div style={{
                      ...styles.vehicleIcon,
                      background: selectedVehicle === imei ? 'rgba(255, 255, 255, 0.3)' : 'linear-gradient(135deg, #1e88e5 0%, #1565c0 100%)',
                      color: selectedVehicle === imei ? 'white' : 'white',
                    }}>
                      {vehicle.name.charAt(0).toUpperCase()}
                    </div>
                    <span>{vehicle.name}</span>
                  </div>
                  <div style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: vehicle.speed > 0 ? '#10b981' : '#cbd5e1',
                    boxShadow: vehicle.speed > 0 ? '0 0 8px rgba(16, 185, 129, 0.6)' : 'none',
                    animation: vehicle.speed > 0 ? 'pulse 2s infinite' : 'none',
                  }} />
                </div>

                <div style={styles.vehicleStats}>
                  <div style={{
                    ...styles.statRow,
                    backgroundColor: selectedVehicle === imei ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.8)',
                    color: selectedVehicle === imei ? 'white' : '#1e88e5',
                  }}>
                    <span style={{ ...styles.statLabel, color: selectedVehicle === imei ? 'rgba(255, 255, 255, 0.8)' : '#64748b' }}>⚡ Speed</span>
                    <span style={{ ...styles.statValue, color: selectedVehicle === imei ? 'white' : '#1e88e5' }}>{vehicle.speed} km/h</span>
                  </div>

                  <div style={{
                    ...styles.statRow,
                    backgroundColor: selectedVehicle === imei ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.8)',
                    color: selectedVehicle === imei ? 'white' : '#ff6b35',
                  }}>
                    <span style={{ ...styles.statLabel, color: selectedVehicle === imei ? 'rgba(255, 255, 255, 0.8)' : '#64748b' }}>🧭 Bearing</span>
                    <span style={{ ...styles.statValue, color: selectedVehicle === imei ? 'white' : '#ff6b35' }}>{vehicle.angle}°</span>
                  </div>

                  <div style={{
                    ...styles.coordinates,
                    backgroundColor: selectedVehicle === imei ? 'rgba(255, 255, 255, 0.15)' : 'rgba(229, 231, 235, 0.5)',
                    color: selectedVehicle === imei ? 'white' : '#475569',
                  }}>
                    📍 {vehicle.lat.toFixed(4)}° N<br/>
                    📍 {vehicle.lng.toFixed(4)}° E
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Details Panel */}
        {selectedVehicle && vehicles[selectedVehicle] && (
          <div style={styles.detailsPanel}>
            <div style={styles.detailsTitle}>
              🔴 {vehicles[selectedVehicle].name}
            </div>
            <div style={styles.detailsContent}>
              <div style={styles.detailRow}>
                <span style={styles.detailLabel}>Speed</span>
                <span style={styles.detailValue}>{vehicles[selectedVehicle].speed} km/h</span>
              </div>
              <div style={styles.detailRow}>
                <span style={styles.detailLabel}>Bearing</span>
                <span style={styles.detailValue}>{vehicles[selectedVehicle].angle}°</span>
              </div>
              <div style={styles.detailRow}>
                <span style={styles.detailLabel}>Latitude</span>
                <span style={styles.detailValue}>{vehicles[selectedVehicle].lat.toFixed(6)}</span>
              </div>
              <div style={styles.detailRow}>
                <span style={styles.detailLabel}>Longitude</span>
                <span style={styles.detailValue}>{vehicles[selectedVehicle].lng.toFixed(6)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Map Container */}
      <div style={styles.mapContainer}>
        <div ref={mapContainer} style={styles.mapContent} />
        {!leafletLoaded && (
          <div style={styles.loadingOverlay}>
            <div style={{
              width: '50px',
              height: '50px',
              border: '4px solid #e8eef5',
              borderTop: '4px solid #1e88e5',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto',
            }} />
            <p style={styles.loadingText}>Loading map...</p>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        #root { margin: 0; padding: 0; }
        body { margin: 0; padding: 0; }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
};

export default VehicleTrackingMap;