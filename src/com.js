// import React, { useState, useEffect, useRef } from 'react';
// import { MapPin, Navigation, Gauge, Clock, Fuel, Route } from 'lucide-react';

// const LiveTrackingDashboard = () => {
//   const [vehicles, setVehicles] = useState({});
//   const [selectedVehicle, setSelectedVehicle] = useState(null);
//   const [isLoading, setIsLoading] = useState(true);
//   const [leafletReady, setLeafletReady] = useState(false);
//   const [showTrajectory, setShowTrajectory] = useState({});
  
//   const mapInstanceRef = useRef(null);
//   const markersRef = useRef({});
//   const trajectoriesRef = useRef({});
//   const vehicleHistoryRef = useRef({});
//   const animationFramesRef = useRef({});

//   // API Configuration
//   const API_CONFIG = {
//     serverDomain: 'http://server.allomapi.com',
//     apiKey: 'AD3DC9A0997E10DD5DC4D3BB1E1A11FD',
//     refreshInterval: 5000
//   };

//   // Load Leaflet from CDN
//   useEffect(() => {
//     if (window.L) {
//       setLeafletReady(true);
//       return;
//     }

//     const link = document.createElement('link');
//     link.rel = 'stylesheet';
//     link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css';
//     document.head.appendChild(link);

//     const script = document.createElement('script');
//     script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js';
//     script.async = true;
//     script.onload = () => setLeafletReady(true);
//     document.head.appendChild(script);

//     return () => {
//       if (link.parentNode) document.head.removeChild(link);
//       if (script.parentNode) document.head.removeChild(script);
//     };
//   }, []);

//   // Initialize map
//   useEffect(() => {
//     if (!leafletReady || mapInstanceRef.current) return;

//     const L = window.L;
//     const map = L.map('map').setView([36.9, 7.7], 6);
    
//     L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
//       attribution: '© OpenStreetMap contributors',
//       maxZoom: 19
//     }).addTo(map);
    
//     mapInstanceRef.current = map;
//   }, [leafletReady]);

//   // Smooth interpolation function with easing
//   const interpolatePosition = (start, end, progress) => {
//     const easeInOutCubic = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
//     const easedProgress = easeInOutCubic(progress);
//     return {
//       lat: start.lat + (end.lat - start.lat) * easedProgress,
//       lng: start.lng + (end.lng - start.lng) * easedProgress,
//       angle: start.angle + (end.angle - start.angle) * easedProgress
//     };
//   };

//   // Moving average filter for GPS noise reduction
//   const applyMovingAverage = (history, windowSize = 3) => {
//     if (history.length < windowSize) return history[history.length - 1];
    
//     const recent = history.slice(-windowSize);
//     const avgLat = recent.reduce((sum, p) => sum + p.lat, 0) / windowSize;
//     const avgLng = recent.reduce((sum, p) => sum + p.lng, 0) / windowSize;
    
//     return { lat: avgLat, lng: avgLng };
//   };

//   // Animate marker to new position
//   const animateMarker = (imei, startPos, endPos, duration, startAngle, endAngle) => {
//     const startTime = performance.now();
    
//     const animate = (currentTime) => {
//       const elapsed = currentTime - startTime;
//       const progress = Math.min(elapsed / duration, 1);
      
//       const interpolated = interpolatePosition(
//         { lat: startPos[0], lng: startPos[1], angle: startAngle },
//         { lat: endPos[0], lng: endPos[1], angle: endAngle },
//         progress
//       );
      
//       const marker = markersRef.current[imei];
//       if (marker) {
//         marker.setLatLng([interpolated.lat, interpolated.lng]);
        
//         // Animate rotation
//         const markerElement = marker.getElement();
//         if (markerElement) {
//           const svgContainer = markerElement.querySelector('div');
//           if (svgContainer) {
//             svgContainer.style.transform = `rotate(${interpolated.angle}deg)`;
//           }
//         }
//       }
      
//       if (progress < 1) {
//         animationFramesRef.current[imei] = requestAnimationFrame(animate);
//       }
//     };
    
//     if (animationFramesRef.current[imei]) {
//       cancelAnimationFrame(animationFramesRef.current[imei]);
//     }
    
//     animationFramesRef.current[imei] = requestAnimationFrame(animate);
//   };

//   // Draw trajectory polyline with gradient effect
//   const drawTrajectory = (imei, history) => {
//     if (!mapInstanceRef.current || !window.L || history.length < 2) return;
    
//     const L = window.L;
    
//     // Remove old trajectory
//     if (trajectoriesRef.current[imei]) {
//       trajectoriesRef.current[imei].forEach(layer => {
//         mapInstanceRef.current.removeLayer(layer);
//       });
//     }
    
//     trajectoriesRef.current[imei] = [];
    
//     // Draw trajectory segments with color gradient
//     for (let i = 0; i < history.length - 1; i++) {
//       const opacity = 0.3 + (i / history.length) * 0.7; // Fade from old to new
//       const speed = history[i].speed || 0;
      
//       // Color based on speed
//       let color = '#ef4444'; // Stopped (red)
//       if (speed > 50) color = '#10b981'; // Fast (green)
//       else if (speed > 0) color = '#f59e0b'; // Slow (orange)
      
//       const polyline = L.polyline(
//         [[history[i].lat, history[i].lng], [history[i + 1].lat, history[i + 1].lng]],
//         {
//           color: color,
//           weight: 4,
//           opacity: opacity,
//           smoothFactor: 2
//         }
//       ).addTo(mapInstanceRef.current);
      
//       trajectoriesRef.current[imei].push(polyline);
      
//       // Add stop markers
//       if (speed === 0 && i > 0 && history[i - 1].speed > 0) {
//         const stopMarker = L.circleMarker([history[i].lat, history[i].lng], {
//           radius: 6,
//           fillColor: '#ef4444',
//           color: '#fff',
//           weight: 2,
//           opacity: 1,
//           fillOpacity: 0.8
//         }).addTo(mapInstanceRef.current);
        
//         stopMarker.bindPopup(`
//           <div style="font-size: 12px;">
//             <strong>Stop Point</strong><br/>
//             Time: ${history[i].timestamp || 'N/A'}<br/>
//             Duration: ${history[i].stopDuration || 'N/A'}
//           </div>
//         `);
        
//         trajectoriesRef.current[imei].push(stopMarker);
//       }
//     }
//   };

//   // Toggle trajectory visibility
//   const toggleTrajectory = (imei) => {
//     setShowTrajectory(prev => {
//       const newState = { ...prev, [imei]: !prev[imei] };
      
//       if (!newState[imei] && trajectoriesRef.current[imei]) {
//         trajectoriesRef.current[imei].forEach(layer => {
//           mapInstanceRef.current.removeLayer(layer);
//         });
//         trajectoriesRef.current[imei] = [];
//       } else if (newState[imei] && vehicleHistoryRef.current[imei]) {
//         drawTrajectory(imei, vehicleHistoryRef.current[imei]);
//       }
      
//       return newState;
//     });
//   };

//   // Fetch vehicle locations
//   const fetchLocations = async () => {
//     try {
//       const url = `${API_CONFIG.serverDomain}/api/api.php?api=user&ver=1.0&key=${API_CONFIG.apiKey}&cmd=OBJECT_GET_LOCATIONS,*`;
//       const response = await fetch(url);
//       const data = await response.json();
      
//       setVehicles(data);
//       updateMapMarkers(data);
//       setIsLoading(false);
//     } catch (error) {
//       console.error('Error fetching locations:', error);
//       setIsLoading(false);
//     }
//   };

//   // Update map markers with smooth transitions
//   const updateMapMarkers = (vehicleData) => {
//     if (!mapInstanceRef.current || !window.L) return;

//     const L = window.L;

//     Object.entries(vehicleData).forEach(([imei, vehicle]) => {
//       const newPos = [parseFloat(vehicle.lat), parseFloat(vehicle.lng)];
//       const timestamp = vehicle.dt_tracker || new Date().toISOString();
      
//       // Initialize history
//       if (!vehicleHistoryRef.current[imei]) {
//         vehicleHistoryRef.current[imei] = [];
//       }
      
//       // Add to history with timestamp
//       vehicleHistoryRef.current[imei].push({
//         lat: newPos[0],
//         lng: newPos[1],
//         speed: vehicle.speed,
//         angle: vehicle.angle,
//         timestamp: timestamp
//       });
      
//       // Keep last 50 points
//       if (vehicleHistoryRef.current[imei].length > 50) {
//         vehicleHistoryRef.current[imei].shift();
//       }
      
//       // Apply moving average filter
//       const filtered = applyMovingAverage(vehicleHistoryRef.current[imei], 3);
//       const filteredPos = [filtered.lat, filtered.lng];
      
//       if (markersRef.current[imei]) {
//         // Smooth animation to new position
//         const oldPos = markersRef.current[imei].getLatLng();
//         const oldAngle = markersRef.current[imei]._customAngle || 0;
        
//         animateMarker(
//           imei,
//           [oldPos.lat, oldPos.lng],
//           filteredPos,
//           API_CONFIG.refreshInterval * 0.8, // Animate over 80% of refresh interval
//           oldAngle,
//           vehicle.angle
//         );
        
//         markersRef.current[imei]._customAngle = vehicle.angle;
        
//         // Update popup
//         markersRef.current[imei].setPopupContent(`
//           <div style="min-width: 200px;">
//             <strong>${vehicle.name}</strong><br/>
//             Speed: ${vehicle.speed} km/h<br/>
//             Address: ${vehicle.Address || 'Loading...'}
//           </div>
//         `);
        
//         // Update trajectory if visible
//         if (showTrajectory[imei]) {
//           drawTrajectory(imei, vehicleHistoryRef.current[imei]);
//         }
//       } else {
//         // Create new marker
//         const icon = L.divIcon({
//           html: `<div style="transform: rotate(${vehicle.angle}deg); transition: transform 0.5s ease;">
//                    <svg width="32" height="32" viewBox="0 0 24 24" fill="#2563eb">
//                      <path d="M12 2L4 20h16L12 2z"/>
//                    </svg>
//                  </div>`,
//           className: 'vehicle-marker',
//           iconSize: [32, 32],
//           iconAnchor: [16, 16]
//         });
        
//         const marker = L.marker(filteredPos, { icon }).addTo(mapInstanceRef.current);
//         marker._customAngle = vehicle.angle;
        
//         marker.bindPopup(`
//           <div style="min-width: 200px;">
//             <strong>${vehicle.name}</strong><br/>
//             Speed: ${vehicle.speed} km/h<br/>
//             Address: ${vehicle.Address || 'Loading...'}
//           </div>
//         `);
        
//         marker.on('click', () => setSelectedVehicle(imei));
//         markersRef.current[imei] = marker;
//       }
//     });
//   };

//   // Auto-refresh locations
//   useEffect(() => {
//     if (!leafletReady) return;
    
//     fetchLocations();
//     const interval = setInterval(fetchLocations, API_CONFIG.refreshInterval);
//     return () => {
//       clearInterval(interval);
//       Object.values(animationFramesRef.current).forEach(frame => {
//         cancelAnimationFrame(frame);
//       });
//     };
//   }, [leafletReady]);

//   // Center map on selected vehicle
//   useEffect(() => {
//     if (selectedVehicle && vehicles[selectedVehicle] && mapInstanceRef.current) {
//       const vehicle = vehicles[selectedVehicle];
//       mapInstanceRef.current.setView(
//         [parseFloat(vehicle.lat), parseFloat(vehicle.lng)],
//         15,
//         { animate: true, duration: 1 }
//       );
//     }
//   }, [selectedVehicle, vehicles]);

//   const getStatusColor = (speed) => {
//     if (speed > 50) return 'moving';
//     if (speed > 0) return 'slow';
//     return 'stopped';
//   };

//   const getStatusText = (speed) => {
//     if (speed > 50) return 'Moving';
//     if (speed > 0) return 'Slow';
//     return 'Stopped';
//   };

//   return (
//     <div className="tracking-container">
//       <style>{`
//         .tracking-container {
//           position: fixed;
//           top: 0;
//           left: 0;
//           right: 0;
//           bottom: 0;
//           display: flex;
//           background: #f3f4f6;
//           font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
//         }

//         .sidebar {
//           width: 380px;
//           background: white;
//           box-shadow: 2px 0 10px rgba(0,0,0,0.1);
//           overflow-y: auto;
//           display: flex;
//           flex-direction: column;
//         }

//         .header {
//           padding: 24px;
//           background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
//           color: white;
//         }

//         .header h1 {
//           font-size: 24px;
//           font-weight: 700;
//           margin-bottom: 4px;
//         }

//         .header-subtitle {
//           font-size: 14px;
//           color: #bfdbfe;
//         }

//         .loading {
//           padding: 32px;
//           text-align: center;
//           color: #6b7280;
//         }

//         .spinner {
//           width: 48px;
//           height: 48px;
//           border: 3px solid #e5e7eb;
//           border-top-color: #2563eb;
//           border-radius: 50%;
//           animation: spin 1s linear infinite;
//           margin: 0 auto 16px;
//         }

//         @keyframes spin {
//           to { transform: rotate(360deg); }
//         }

//         .vehicles-list {
//           padding: 16px;
//           flex: 1;
//         }

//         .vehicle-card {
//           padding: 16px;
//           margin-bottom: 12px;
//           border: 2px solid #e5e7eb;
//           border-radius: 12px;
//           cursor: pointer;
//           transition: all 0.3s ease;
//           background: white;
//         }

//         .vehicle-card:hover {
//           border-color: #93c5fd;
//           box-shadow: 0 4px 12px rgba(37, 99, 235, 0.1);
//         }

//         .vehicle-card.selected {
//           border-color: #2563eb;
//           background: #eff6ff;
//         }

//         .vehicle-header {
//           display: flex;
//           justify-content: space-between;
//           align-items: start;
//           margin-bottom: 12px;
//         }

//         .vehicle-name {
//           flex: 1;
//         }

//         .vehicle-name h3 {
//           font-size: 18px;
//           font-weight: 600;
//           color: #1f2937;
//           margin-bottom: 4px;
//         }

//         .vehicle-imei {
//           font-size: 11px;
//           color: #9ca3af;
//         }

//         .status-badge {
//           display: flex;
//           align-items: center;
//           gap: 6px;
//           font-size: 13px;
//           font-weight: 500;
//           color: #374151;
//         }

//         .status-dot {
//           width: 10px;
//           height: 10px;
//           border-radius: 50%;
//           animation: pulse 2s ease-in-out infinite;
//         }

//         @keyframes pulse {
//           0%, 100% { opacity: 1; }
//           50% { opacity: 0.5; }
//         }

//         .status-dot.moving { background: #10b981; }
//         .status-dot.slow { background: #f59e0b; }
//         .status-dot.stopped { background: #ef4444; }

//         .vehicle-stats {
//           display: grid;
//           grid-template-columns: 1fr 1fr;
//           gap: 12px;
//           margin-bottom: 12px;
//         }

//         .stat-item {
//           display: flex;
//           align-items: center;
//           gap: 8px;
//           color: #6b7280;
//           font-size: 14px;
//         }

//         .stat-icon {
//           width: 16px;
//           height: 16px;
//         }

//         .stat-value {
//           font-weight: 600;
//           color: #374151;
//         }

//         .vehicle-address {
//           padding-top: 12px;
//           border-top: 1px solid #e5e7eb;
//           display: flex;
//           align-items: start;
//           gap: 8px;
//         }

//         .address-icon {
//           width: 16px;
//           height: 16px;
//           color: #ef4444;
//           flex-shrink: 0;
//           margin-top: 2px;
//         }

//         .address-text {
//           font-size: 12px;
//           color: #6b7280;
//           line-height: 1.4;
//           display: -webkit-box;
//           -webkit-line-clamp: 2;
//           -webkit-box-orient: vertical;
//           overflow: hidden;
//         }

//         .trajectory-toggle {
//           margin-top: 12px;
//           padding: 8px 12px;
//           background: #f3f4f6;
//           border: 1px solid #e5e7eb;
//           border-radius: 8px;
//           cursor: pointer;
//           transition: all 0.2s;
//           display: flex;
//           align-items: center;
//           gap: 8px;
//           font-size: 13px;
//           color: #374151;
//         }

//         .trajectory-toggle:hover {
//           background: #e5e7eb;
//           border-color: #d1d5db;
//         }

//         .trajectory-toggle.active {
//           background: #dbeafe;
//           border-color: #93c5fd;
//           color: #1e40af;
//         }

//         .map-container {
//           flex: 1;
//           position: relative;
//         }

//         #map {
//           width: 100%;
//           height: 100%;
//         }

//         .map-legend {
//           position: absolute;
//           top: 16px;
//           right: 16px;
//           background: white;
//           padding: 16px;
//           border-radius: 12px;
//           box-shadow: 0 4px 12px rgba(0,0,0,0.15);
//           z-index: 1000;
//         }

//         .map-legend h4 {
//           font-size: 14px;
//           font-weight: 600;
//           color: #374151;
//           margin-bottom: 12px;
//         }

//         .legend-item {
//           display: flex;
//           align-items: center;
//           gap: 8px;
//           margin-bottom: 8px;
//           font-size: 13px;
//           color: #6b7280;
//         }

//         .legend-item:last-child {
//           margin-bottom: 0;
//         }

//         .legend-dot {
//           width: 10px;
//           height: 10px;
//           border-radius: 50%;
//         }

//         .legend-dot.moving { background: #10b981; }
//         .legend-dot.slow { background: #f59e0b; }
//         .legend-dot.stopped { background: #ef4444; }

//         .refresh-indicator {
//           position: absolute;
//           bottom: 16px;
//           left: 16px;
//           background: white;
//           padding: 10px 16px;
//           border-radius: 8px;
//           box-shadow: 0 4px 12px rgba(0,0,0,0.15);
//           z-index: 1000;
//           display: flex;
//           align-items: center;
//           gap: 8px;
//           font-size: 13px;
//           color: #6b7280;
//         }

//         .refresh-dot {
//           width: 8px;
//           height: 8px;
//           background: #10b981;
//           border-radius: 50%;
//           animation: pulse 2s ease-in-out infinite;
//         }

//         .vehicle-marker {
//           background: transparent !important;
//           border: none !important;
//         }

//         .vehicle-marker svg {
//           filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
//         }

//         .leaflet-popup-content-wrapper {
//           border-radius: 8px;
//           padding: 4px;
//         }

//         .leaflet-popup-content {
//           margin: 12px;
//           font-size: 13px;
//           line-height: 1.6;
//         }

//         .leaflet-popup-content strong {
//           display: block;
//           font-size: 15px;
//           color: #1f2937;
//           margin-bottom: 8px;
//         }
//       `}</style>

//       {/* Sidebar */}
//       <div className="sidebar">
//         <div className="header">
//           <h1>Live Tracking</h1>
//           <p className="header-subtitle">
//             {Object.keys(vehicles).length} vehicles active
//           </p>
//         </div>

//         {isLoading ? (
//           <div className="loading">
//             <div className="spinner"></div>
//             <p>Loading vehicles...</p>
//           </div>
//         ) : (
//           <div className="vehicles-list">
//             {Object.entries(vehicles).map(([imei, vehicle]) => (
//               <div
//                 key={imei}
//                 onClick={() => setSelectedVehicle(imei)}
//                 className={`vehicle-card ${selectedVehicle === imei ? 'selected' : ''}`}
//               >
//                 <div className="vehicle-header">
//                   <div className="vehicle-name">
//                     <h3>{vehicle.name}</h3>
//                     <span className="vehicle-imei">{imei}</span>
//                   </div>
//                   <div className="status-badge">
//                     <div className={`status-dot ${getStatusColor(vehicle.speed)}`}></div>
//                     <span>{getStatusText(vehicle.speed)}</span>
//                   </div>
//                 </div>

//                 <div className="vehicle-stats">
//                   <div className="stat-item">
//                     <Gauge className="stat-icon" style={{color: '#2563eb'}} />
//                     <span className="stat-value">{vehicle.speed} km/h</span>
//                   </div>
//                   <div className="stat-item">
//                     <Navigation className="stat-icon" style={{color: '#10b981'}} />
//                     <span className="stat-value">{vehicle.angle}°</span>
//                   </div>
//                   <div className="stat-item">
//                     <Clock className="stat-icon" style={{color: '#f59e0b'}} />
//                     <span>{vehicle.dt_tracker ? vehicle.dt_tracker.split(' ')[1] : 'N/A'}</span>
//                   </div>
//                   {vehicle.params?.fuel1 && (
//                     <div className="stat-item">
//                       <Fuel className="stat-icon" style={{color: '#8b5cf6'}} />
//                       <span>{vehicle.params.fuel1}L</span>
//                     </div>
//                   )}
//                 </div>

//                 <div className="vehicle-address">
//                   <MapPin className="address-icon" />
//                   <span className="address-text">{vehicle.Address || 'Loading address...'}</span>
//                 </div>

//                 <div 
//                   className={`trajectory-toggle ${showTrajectory[imei] ? 'active' : ''}`}
//                   onClick={(e) => {
//                     e.stopPropagation();
//                     toggleTrajectory(imei);
//                   }}
//                 >
//                   <Route size={16} />
//                   <span>{showTrajectory[imei] ? 'Hide Trajectory' : 'Show Trajectory'}</span>
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}
//       </div>

//       {/* Map */}
//       <div className="map-container">
//         <div id="map"></div>
        
//         <div className="map-legend">
//           <h4>Legend</h4>
//           <div className="legend-item">
//             <div className="legend-dot moving"></div>
//             <span>Moving Fast</span>
//           </div>
//           <div className="legend-item">
//             <div className="legend-dot slow"></div>
//             <span>Moving Slow</span>
//           </div>
//           <div className="legend-item">
//             <div className="legend-dot stopped"></div>
//             <span>Stopped</span>
//           </div>
//         </div>

//         <div className="refresh-indicator">
//           <div className="refresh-dot"></div>
//           <span>Live • Smooth tracking • 10s refresh</span>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default LiveTrackingDashboard;


// import React, { useState, useEffect, useRef } from 'react';
// import { MapPin, Navigation, Gauge, Clock, Fuel, Route } from 'lucide-react';

// const LiveTrackingDashboard = () => {
//   const [vehicles, setVehicles] = useState({});
//   const [selectedVehicle, setSelectedVehicle] = useState(null);
//   const [isLoading, setIsLoading] = useState(true);
//   const [leafletReady, setLeafletReady] = useState(false);
//   const [showTrajectory, setShowTrajectory] = useState({});
  
//   const mapInstanceRef = useRef(null);
//   const markersRef = useRef({});
//   const trajectoriesRef = useRef({});
//   const vehicleHistoryRef = useRef({});
//   const animationFramesRef = useRef({});

//   // API Configuration
//   const API_CONFIG = {
//     serverDomain: 'http://server.allomapi.com',
//     apiKey: 'AD3DC9A0997E10DD5DC4D3BB1E1A11FD',
//     refreshInterval: 5000
//   };

//   // Load Leaflet from CDN
//   useEffect(() => {
//     if (window.L) {
//       setLeafletReady(true);
//       return;
//     }

//     const link = document.createElement('link');
//     link.rel = 'stylesheet';
//     link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css';
//     document.head.appendChild(link);

//     const script = document.createElement('script');
//     script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js';
//     script.async = true;
//     script.onload = () => setLeafletReady(true);
//     document.head.appendChild(script);

//     return () => {
//       if (link.parentNode) document.head.removeChild(link);
//       if (script.parentNode) document.head.removeChild(script);
//     };
//   }, []);

//   // Initialize map
//   useEffect(() => {
//     if (!leafletReady || mapInstanceRef.current) return;

//     const L = window.L;
//     const map = L.map('map').setView([36.9, 7.7], 6);
    
//     L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
//       attribution: '© OpenStreetMap contributors',
//       maxZoom: 19
//     }).addTo(map);
    
//     mapInstanceRef.current = map;
//   }, [leafletReady]);

  
//   // Smooth interpolation function with easing
//   // Calcule une interpolation fluide entre deux positions GPS et correction du bruit
//   const interpolatePosition = (start, end, progress, mode = "easeInOutCubic") => {
//     if (!start || !end) return start;

//     // --- 1️⃣ Fonctions d'easing disponibles (animation douce)
//     const easingFunctions = {
//       linear: t => t,
//       easeInOutCubic: t =>
//         t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
//       easeOutElastic: t => {
//         const c4 = (2 * Math.PI) / 3;
//         return t === 0
//           ? 0
//           : t === 1
//           ? 1
//           : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
//       },
//     };

//     // --- 2️⃣ Empêche les “sauts” GPS dus au bruit
//     const distanceMeters = haversineDistance(start, end);
//     if (distanceMeters < 2) return start; // ignore les changements < 2 m


//     // --- 4️⃣ Applique easing
//     const easing = easingFunctions[mode] || easingFunctions.easeInOutCubic;
//     const easedProgress = easing(progress);


//     // --- 6️⃣ Position interpolée
//     const interpolated = {
//       lat: start.lat + (end.lat - start.lat) * easedProgress,
//       lng: start.lng + (end.lng - start.lng) * easedProgress,
//       angle: start.angle + (end.angle - start.angle) * easedProgress
//     };

//     return interpolated;
//   };

//   // --- ⚙️ Fonction utilitaire : distance GPS (en mètres)
//   const haversineDistance = (p1, p2) => {
//     const R = 6371e3; // rayon de la Terre en mètres
//     const φ1 = (p1.lat * Math.PI) / 180;
//     const φ2 = (p2.lat * Math.PI) / 180;
//     const Δφ = ((p2.lat - p1.lat) * Math.PI) / 180;
//     const Δλ = ((p2.lng - p1.lng) * Math.PI) / 180;
//     const a =
//       Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
//       Math.cos(φ1) * Math.cos(φ2) *
//       Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
//     const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
//     return R * c;
//   };

//   // Moving average filter for GPS noise reduction
//   const applyMovingAverage = (history, windowSize = 3) => {
//     if (history.length < windowSize) return history[history.length - 1];
    
//     const recent = history.slice(-windowSize);
//     const avgLat = recent.reduce((sum, p) => sum + p.lat, 0) / windowSize;
//     const avgLng = recent.reduce((sum, p) => sum + p.lng, 0) / windowSize;
    
//     return { lat: avgLat, lng: avgLng };
//   };

//   // Animate marker to new position with full dynamic trajectory (no cleanup)
//   const animateMarker = (imei, startPos, endPos, duration, startAngle, endAngle) => {
//     const startTime = performance.now();
//     const map = mapInstanceRef.current;
//     const L = window.L;

//     if (!map || !L) return;

//     const animate = (currentTime) => {
//       const elapsed = currentTime - startTime;
//       const progress = Math.min(elapsed / duration, 1);

//       const interpolated = interpolatePosition(
//         { lat: startPos[0], lng: startPos[1], angle: startAngle },
//         { lat: endPos[0], lng: endPos[1], angle: endAngle },
//         progress
//       );

//       const marker = markersRef.current[imei];
//       if (marker) {
//         // 🔹 Déplace le marqueur
//         marker.setLatLng([interpolated.lat, interpolated.lng]);

//         // 🔹 Fait tourner le marqueur
//         const markerElement = marker.getElement();
//         if (markerElement) {
//           const svgContainer = markerElement.querySelector('div');
//           if (svgContainer) {
//             svgContainer.style.transform = `rotate(${interpolated.angle}deg)`;
//           }
//         }

//         // --- ✨ Trajectoire dynamique en temps réel ---
//         if (!trajectoriesRef.current[imei]) {
//           trajectoriesRef.current[imei] = [];
//         }

//         const previous = trajectoriesRef.current[imei].slice(-1)[0];
//         const lastLatLng = previous ? previous.getLatLngs().slice(-1)[0] : null;

//         if (lastLatLng) {
//           const distance = map.distance([lastLatLng.lat, lastLatLng.lng], [interpolated.lat, interpolated.lng]);

//           // Crée un segment uniquement si le véhicule s’est déplacé
//           if (distance > 2) {
//             // 🎨 Couleur HSL : plus le véhicule avance, plus le ton s’éclaircit
//             const lightness = 30 ; // de sombre (30%) à clair (80%)
//             const color = `hsl(200, 80%, ${lightness}%)`;

//             const segment = L.polyline(
//               [[lastLatLng.lat, lastLatLng.lng], [interpolated.lat, interpolated.lng]],
//               {
//                 color,
//                 weight: 4,
//                 opacity: 0.8,
//                 smoothFactor: 2
//               }
//             ).addTo(map);

//             // Garde tout l’historique visible
//             trajectoriesRef.current[imei].push(segment);
//           }
//         } else {
//           const lightness = 30 ; // de sombre (30%) à clair (80%)
//             const color = `hsl(200, 80%, ${lightness}%)`;

//           // Premier segment
//           const firstLine = L.polyline([[startPos[0], startPos[1]], [interpolated.lat, interpolated.lng]], {
//             color: color,
//             weight: 4,
//             opacity: 0.8,
//             smoothFactor: 2
//           }).addTo(map);

//           trajectoriesRef.current[imei].push(firstLine);
//         }
//       }

//       if (progress < 1) {
//         animationFramesRef.current[imei] = requestAnimationFrame(animate);
//       }
//     };

//     // Annule toute animation précédente du même véhicule
//     if (animationFramesRef.current[imei]) {
//       cancelAnimationFrame(animationFramesRef.current[imei]);
//     }

//     animationFramesRef.current[imei] = requestAnimationFrame(animate);
//   };

//   // Draw trajectory polyline with gradient effect
//   const drawTrajectory = (imei, history) => {
//     if (!mapInstanceRef.current || !window.L || history.length < 2) return;
    
//     const L = window.L;
    
//     // Remove old trajectory
//     // if (trajectoriesRef.current[imei]) {
//     //   trajectoriesRef.current[imei].forEach(layer => {
//     //     mapInstanceRef.current.removeLayer(layer);
//     //   });
//     // }
    
//     trajectoriesRef.current[imei] = [];
    
//     // Draw trajectory segments with color gradient
//     for (let i = 0; i < history.length - 1; i++) {
//       const opacity = 0.3 + (i / history.length) * 0.7; // Fade from old to new
//       const speed = history[i].speed || 0;
      
//       // Color based on speed
//       let color = '#ef4444'; // Stopped (red)
//       if (speed > 50) color = '#10b981'; // Fast (green)
//       else if (speed > 0) color = '#f59e0b'; // Slow (orange)
      
//       const polyline = L.polyline(
//         [[history[i].lat, history[i].lng], [history[i + 1].lat, history[i + 1].lng]],
//         {
//           color: color,
//           weight: 4,
//           opacity: opacity,
//           smoothFactor: 2
//         }
//       ).addTo(mapInstanceRef.current);
      
//       trajectoriesRef.current[imei].push(polyline);
      
//       // Add stop markers
//       if (speed === 0 && i > 0 && history[i - 1].speed > 0) {
//         const stopMarker = L.circleMarker([history[i].lat, history[i].lng], {
//           radius: 6,
//           fillColor: '#ef4444',
//           color: '#fff',
//           weight: 2,
//           opacity: 1,
//           fillOpacity: 0.8
//         }).addTo(mapInstanceRef.current);
        
//         stopMarker.bindPopup(`
//           <div style="font-size: 12px;">
//             <strong>Stop Point</strong><br/>
//             Time: ${history[i].timestamp || 'N/A'}<br/>
//             Duration: ${history[i].stopDuration || 'N/A'}
//           </div>
//         `);
        
//         trajectoriesRef.current[imei].push(stopMarker);
//       }
//     }
//   };

//   // Toggle trajectory visibility
//   const toggleTrajectory = (imei) => {
//     setShowTrajectory(prev => {
//       const newState = { ...prev, [imei]: !prev[imei] };
      
//       if (!newState[imei] && trajectoriesRef.current[imei]) {
//         trajectoriesRef.current[imei].forEach(layer => {
//           mapInstanceRef.current.removeLayer(layer);
//         });
//         trajectoriesRef.current[imei] = [];
//       } else if (newState[imei] && vehicleHistoryRef.current[imei]) {
//         drawTrajectory(imei, vehicleHistoryRef.current[imei]);
//       }
      
//       return newState;
//     });
//   };

//   // Fetch vehicle locations
//   const fetchLocations = async () => {
//     try {
//       const url = `${API_CONFIG.serverDomain}/api/api.php?api=user&ver=1.0&key=${API_CONFIG.apiKey}&cmd=OBJECT_GET_LOCATIONS,*`;
//       const response = await fetch(url);
//       const data = await response.json();
      
//       setVehicles(data);
//       updateMapMarkers(data);
//       setIsLoading(false);
//     } catch (error) {
//       console.error('Error fetching locations:', error);
//       setIsLoading(false);
//     }
//   };

//   // Update map markers with smooth transitions
//   const updateMapMarkers = (vehicleData) => {
//     if (!mapInstanceRef.current || !window.L) return;

//     const L = window.L;

//     Object.entries(vehicleData).forEach(([imei, vehicle]) => {
//       const newPos = [parseFloat(vehicle.lat), parseFloat(vehicle.lng)];
//       const timestamp = vehicle.dt_tracker || new Date().toISOString();
      
//       // Initialize history
//       if (!vehicleHistoryRef.current[imei]) {
//         vehicleHistoryRef.current[imei] = [];
//       }
      
//       // Add to history with timestamp
//       vehicleHistoryRef.current[imei].push({
//         lat: newPos[0],
//         lng: newPos[1],
//         speed: vehicle.speed,
//         angle: vehicle.angle,
//         timestamp: timestamp
//       });
      
//       // Keep last 50 points
//       if (vehicleHistoryRef.current[imei].length > 50) {
//         vehicleHistoryRef.current[imei].shift();
//       }
      
//       // Apply moving average filter
//       const filtered = applyMovingAverage(vehicleHistoryRef.current[imei], 3);
//       const filteredPos = [filtered.lat, filtered.lng];
      
//       if (markersRef.current[imei]) {
//         // Smooth animation to new position
//         const oldPos = markersRef.current[imei].getLatLng();
//         const oldAngle = markersRef.current[imei]._customAngle || 0;
        
//         animateMarker(
//           imei,
//           [oldPos.lat, oldPos.lng],
//           filteredPos,
//           API_CONFIG.refreshInterval * 0.8, // Animate over 80% of refresh interval
//           oldAngle,
//           vehicle.angle
//         );
        
//         markersRef.current[imei]._customAngle = vehicle.angle;
        
//         // Update popup
//         markersRef.current[imei].setPopupContent(`
//           <div style="min-width: 200px;">
//             <strong>${vehicle.name}</strong><br/>
//             Speed: ${vehicle.speed} km/h<br/>
//             Address: ${vehicle.Address || 'Loading...'}
//           </div>
//         `);
        
//         // Update trajectory if visible
//         if (showTrajectory[imei]) {
//           drawTrajectory(imei, vehicleHistoryRef.current[imei]);
//         }
//       } else {
//         // Create new marker
//         const icon = L.divIcon({
//           html: `<div style="transform: rotate(${vehicle.angle}deg); transition: transform 0.5s ease;">
//                    <svg width="32" height="32" viewBox="0 0 24 24" fill="#2563eb">
//                      <path d="M12 2L4 20h16L12 2z"/>
//                    </svg>
//                  </div>`,
//           className: 'vehicle-marker',
//           iconSize: [32, 32],
//           iconAnchor: [16, 16]
//         });
        
//         const marker = L.marker(filteredPos, { icon }).addTo(mapInstanceRef.current);
//         marker._customAngle = vehicle.angle;
        
//         marker.bindPopup(`
//           <div style="min-width: 200px;">
//             <strong>${vehicle.name}</strong><br/>
//             Speed: ${vehicle.speed} km/h<br/>
//             Address: ${vehicle.Address || 'Loading...'}
//           </div>
//         `);
        
//         marker.on('click', () => setSelectedVehicle(imei));
//         markersRef.current[imei] = marker;
//       }
//     });
//   };

//   // Auto-refresh locations
//   useEffect(() => {
//     if (!leafletReady) return;
    
//     fetchLocations();
//     const interval = setInterval(fetchLocations, API_CONFIG.refreshInterval);
//     return () => {
//       clearInterval(interval);
//       Object.values(animationFramesRef.current).forEach(frame => {
//         cancelAnimationFrame(frame);
//       });
//     };
//   }, [leafletReady]);

//   // Center map on selected vehicle
//   useEffect(() => {
//     if (selectedVehicle && vehicles[selectedVehicle] && mapInstanceRef.current) {
//       const vehicle = vehicles[selectedVehicle];
//       mapInstanceRef.current.setView(
//         [parseFloat(vehicle.lat), parseFloat(vehicle.lng)],
//         15,
//         { animate: true, duration: 1 }
//       );
//     }
//   }, [selectedVehicle, vehicles]);

//   const getStatusColor = (speed) => {
//     if (speed > 50) return 'moving';
//     if (speed > 0) return 'slow';
//     return 'stopped';
//   };

//   const getStatusText = (speed) => {
//     if (speed > 50) return 'Moving';
//     if (speed > 0) return 'Slow';
//     return 'Stopped';
//   };

//   return (
//     <div className="tracking-container">
//       <style>{`
//         .tracking-container {
//           position: fixed;
//           top: 0;
//           left: 0;
//           right: 0;
//           bottom: 0;
//           display: flex;
//           background: #f3f4f6;
//           font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
//         }

//         .sidebar {
//           width: 380px;
//           background: white;
//           box-shadow: 2px 0 10px rgba(0,0,0,0.1);
//           overflow-y: auto;
//           display: flex;
//           flex-direction: column;
//         }

//         .header {
//           padding: 24px;
//           background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
//           color: white;
//         }

//         .header h1 {
//           font-size: 24px;
//           font-weight: 700;
//           margin-bottom: 4px;
//         }

//         .header-subtitle {
//           font-size: 14px;
//           color: #bfdbfe;
//         }

//         .loading {
//           padding: 32px;
//           text-align: center;
//           color: #6b7280;
//         }

//         .spinner {
//           width: 48px;
//           height: 48px;
//           border: 3px solid #e5e7eb;
//           border-top-color: #2563eb;
//           border-radius: 50%;
//           animation: spin 1s linear infinite;
//           margin: 0 auto 16px;
//         }

//         @keyframes spin {
//           to { transform: rotate(360deg); }
//         }

//         .vehicles-list {
//           padding: 16px;
//           flex: 1;
//         }

//         .vehicle-card {
//           padding: 16px;
//           margin-bottom: 12px;
//           border: 2px solid #e5e7eb;
//           border-radius: 12px;
//           cursor: pointer;
//           transition: all 0.3s ease;
//           background: white;
//         }

//         .vehicle-card:hover {
//           border-color: #93c5fd;
//           box-shadow: 0 4px 12px rgba(37, 99, 235, 0.1);
//         }

//         .vehicle-card.selected {
//           border-color: #2563eb;
//           background: #eff6ff;
//         }

//         .vehicle-header {
//           display: flex;
//           justify-content: space-between;
//           align-items: start;
//           margin-bottom: 12px;
//         }

//         .vehicle-name {
//           flex: 1;
//         }

//         .vehicle-name h3 {
//           font-size: 18px;
//           font-weight: 600;
//           color: #1f2937;
//           margin-bottom: 4px;
//         }

//         .vehicle-imei {
//           font-size: 11px;
//           color: #9ca3af;
//         }

//         .status-badge {
//           display: flex;
//           align-items: center;
//           gap: 6px;
//           font-size: 13px;
//           font-weight: 500;
//           color: #374151;
//         }

//         .status-dot {
//           width: 10px;
//           height: 10px;
//           border-radius: 50%;
//           animation: pulse 2s ease-in-out infinite;
//         }

//         @keyframes pulse {
//           0%, 100% { opacity: 1; }
//           50% { opacity: 0.5; }
//         }

//         .status-dot.moving { background: #10b981; }
//         .status-dot.slow { background: #f59e0b; }
//         .status-dot.stopped { background: #ef4444; }

//         .vehicle-stats {
//           display: grid;
//           grid-template-columns: 1fr 1fr;
//           gap: 12px;
//           margin-bottom: 12px;
//         }

//         .stat-item {
//           display: flex;
//           align-items: center;
//           gap: 8px;
//           color: #6b7280;
//           font-size: 14px;
//         }

//         .stat-icon {
//           width: 16px;
//           height: 16px;
//         }

//         .stat-value {
//           font-weight: 600;
//           color: #374151;
//         }

//         .vehicle-address {
//           padding-top: 12px;
//           border-top: 1px solid #e5e7eb;
//           display: flex;
//           align-items: start;
//           gap: 8px;
//         }

//         .address-icon {
//           width: 16px;
//           height: 16px;
//           color: #ef4444;
//           flex-shrink: 0;
//           margin-top: 2px;
//         }

//         .address-text {
//           font-size: 12px;
//           color: #6b7280;
//           line-height: 1.4;
//           display: -webkit-box;
//           -webkit-line-clamp: 2;
//           -webkit-box-orient: vertical;
//           overflow: hidden;
//         }

//         .trajectory-toggle {
//           margin-top: 12px;
//           padding: 8px 12px;
//           background: #f3f4f6;
//           border: 1px solid #e5e7eb;
//           border-radius: 8px;
//           cursor: pointer;
//           transition: all 0.2s;
//           display: flex;
//           align-items: center;
//           gap: 8px;
//           font-size: 13px;
//           color: #374151;
//         }

//         .trajectory-toggle:hover {
//           background: #e5e7eb;
//           border-color: #d1d5db;
//         }

//         .trajectory-toggle.active {
//           background: #dbeafe;
//           border-color: #93c5fd;
//           color: #1e40af;
//         }

//         .map-container {
//           flex: 1;
//           position: relative;
//         }

//         #map {
//           width: 100%;
//           height: 100%;
//         }

//         .map-legend {
//           position: absolute;
//           top: 16px;
//           right: 16px;
//           background: white;
//           padding: 16px;
//           border-radius: 12px;
//           box-shadow: 0 4px 12px rgba(0,0,0,0.15);
//           z-index: 1000;
//         }

//         .map-legend h4 {
//           font-size: 14px;
//           font-weight: 600;
//           color: #374151;
//           margin-bottom: 12px;
//         }

//         .legend-item {
//           display: flex;
//           align-items: center;
//           gap: 8px;
//           margin-bottom: 8px;
//           font-size: 13px;
//           color: #6b7280;
//         }

//         .legend-item:last-child {
//           margin-bottom: 0;
//         }

//         .legend-dot {
//           width: 10px;
//           height: 10px;
//           border-radius: 50%;
//         }

//         .legend-dot.moving { background: #10b981; }
//         .legend-dot.slow { background: #f59e0b; }
//         .legend-dot.stopped { background: #ef4444; }

//         .refresh-indicator {
//           position: absolute;
//           bottom: 16px;
//           left: 16px;
//           background: white;
//           padding: 10px 16px;
//           border-radius: 8px;
//           box-shadow: 0 4px 12px rgba(0,0,0,0.15);
//           z-index: 1000;
//           display: flex;
//           align-items: center;
//           gap: 8px;
//           font-size: 13px;
//           color: #6b7280;
//         }

//         .refresh-dot {
//           width: 8px;
//           height: 8px;
//           background: #10b981;
//           border-radius: 50%;
//           animation: pulse 2s ease-in-out infinite;
//         }

//         .vehicle-marker {
//           background: transparent !important;
//           border: none !important;
//         }

//         .vehicle-marker svg {
//           filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
//         }

//         .leaflet-popup-content-wrapper {
//           border-radius: 8px;
//           padding: 4px;
//         }

//         .leaflet-popup-content {
//           margin: 12px;
//           font-size: 13px;
//           line-height: 1.6;
//         }

//         .leaflet-popup-content strong {
//           display: block;
//           font-size: 15px;
//           color: #1f2937;
//           margin-bottom: 8px;
//         }
//       `}</style>

//       {/* Sidebar */}
//       <div className="sidebar">
//         <div className="header">
//           <h1>Live Tracking</h1>
//           <p className="header-subtitle">
//             {Object.keys(vehicles).length} vehicles active
//           </p>
//         </div>

//         {isLoading ? (
//           <div className="loading">
//             <div className="spinner"></div>
//             <p>Loading vehicles...</p>
//           </div>
//         ) : (
//           <div className="vehicles-list">
//             {Object.entries(vehicles).map(([imei, vehicle]) => (
//               <div
//                 key={imei}
//                 onClick={() => setSelectedVehicle(imei)}
//                 className={`vehicle-card ${selectedVehicle === imei ? 'selected' : ''}`}
//               >
//                 <div className="vehicle-header">
//                   <div className="vehicle-name">
//                     <h3>{vehicle.name}</h3>
//                     <span className="vehicle-imei">{imei}</span>
//                   </div>
//                   <div className="status-badge">
//                     <div className={`status-dot ${getStatusColor(vehicle.speed)}`}></div>
//                     <span>{getStatusText(vehicle.speed)}</span>
//                   </div>
//                 </div>

//                 <div className="vehicle-stats">
//                   <div className="stat-item">
//                     <Gauge className="stat-icon" style={{color: '#2563eb'}} />
//                     <span className="stat-value">{vehicle.speed} km/h</span>
//                   </div>
//                   <div className="stat-item">
//                     <Navigation className="stat-icon" style={{color: '#10b981'}} />
//                     <span className="stat-value">{vehicle.angle}°</span>
//                   </div>
//                   <div className="stat-item">
//                     <Clock className="stat-icon" style={{color: '#f59e0b'}} />
//                     <span>{vehicle.dt_tracker ? vehicle.dt_tracker.split(' ')[1] : 'N/A'}</span>
//                   </div>
//                   {vehicle.params?.fuel1 && (
//                     <div className="stat-item">
//                       <Fuel className="stat-icon" style={{color: '#8b5cf6'}} />
//                       <span>{vehicle.params.fuel1}L</span>
//                     </div>
//                   )}
//                 </div>

//                 <div className="vehicle-address">
//                   <MapPin className="address-icon" />
//                   <span className="address-text">{vehicle.Address || 'Loading address...'}</span>
//                 </div>

//                 <div 
//                   className={`trajectory-toggle ${showTrajectory[imei] ? 'active' : ''}`}
//                   onClick={(e) => {
//                     e.stopPropagation();
//                     toggleTrajectory(imei);
//                   }}
//                 >
//                   <Route size={16} />
//                   <span>{showTrajectory[imei] ? 'Hide Trajectory' : 'Show Trajectory'}</span>
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}
//       </div>

//       {/* Map */}
//       <div className="map-container">
//         <div id="map"></div>
        
//         <div className="map-legend">
//           <h4>Legend</h4>
//           <div className="legend-item">
//             <div className="legend-dot moving"></div>
//             <span>Moving Fast</span>
//           </div>
//           <div className="legend-item">
//             <div className="legend-dot slow"></div>
//             <span>Moving Slow</span>
//           </div>
//           <div className="legend-item">
//             <div className="legend-dot stopped"></div>
//             <span>Stopped</span>
//           </div>
//         </div>

//         <div className="refresh-indicator">
//           <div className="refresh-dot"></div>
//           <span>Live • Smooth tracking • 10s refresh</span>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default LiveTrackingDashboard;