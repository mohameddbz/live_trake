import React, { useEffect, useRef } from 'react';
import LoadingOverlay from './LoadingOverlay';
import './styles.css';

const Map = ({ leafletRef, leafletLoaded, mapRef }) => {
  const mapContainer = useRef(null);

  useEffect(() => {
    if (!leafletLoaded || !mapContainer.current || mapRef.current) return;

    const L = leafletRef.current;
    mapRef.current = L.map(mapContainer.current).setView([20, 0], 4);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(mapRef.current);
  }, [leafletLoaded, leafletRef, mapRef]);

  return (
    <div className="map-container">
      <div ref={mapContainer} className="map-content" />
      {!leafletLoaded && <LoadingOverlay />}
    </div>
  );
};

export default Map;