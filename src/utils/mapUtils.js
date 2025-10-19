

export const interpolatePositions = (pos1, pos2, steps = 10) => {
  // Handle both array [lat, lng] and object {lat, lng} formats
  const p1 = Array.isArray(pos1) 
    ? { lat: pos1[0], lng: pos1[1] } 
    : pos1;
  
  const p2 = Array.isArray(pos2) 
    ? { lat: pos2[0], lng: pos2[1] } 
    : pos2;

  // Validate that we have valid coordinates
  if (!p1 || !p2 || p1.lat === undefined || p1.lng === undefined || p2.lat === undefined || p2.lng === undefined) {
    console.error('Invalid positions for interpolation:', pos1, pos2);
    return [];
  }

  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    points.push({
      lat: p1.lat + (p2.lat - p1.lat) * t,
      lng: p1.lng + (p2.lng - p1.lng) * t,
    });
  }
  return points;
};

export const snapPolylineToRoad = async (points) => {
  if (!points || points.length < 2) return points;

  try {
    // Convert points to OSRM format: lng,lat;lng,lat;...
    const coordinates = points
      .map(p => {
        const lat = p.lat !== undefined ? p.lat : p[0];
        const lng = p.lng !== undefined ? p.lng : p[1];
        return `${lng},${lat}`;
      })
      .join(';');

    const url = `https://router.project-osrm.org/match/v1/driving/${coordinates}?geometries=geojson`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.matchings && data.matchings[0] && data.matchings[0].geometry) {
      // Convert OSRM format (lng,lat) back to our format (lat,lng)
      const snappedCoordinates = data.matchings[0].geometry.coordinates.map(c => ({
        lat: c[1],
        lng: c[0],
      }));
      console.log('Polyline snapped to road successfully');
      return snappedCoordinates;
    }

    console.warn('OSRM snapping failed, using original points');
    return points;
  } catch (error) {
    console.error('Error snapping polyline to road:', error);
    return points; // Fallback to original points
  }
};

export const getColorBySpeed = (speed, maxSpeed = 120) => {
  const ratio = Math.min(speed / maxSpeed, 1);
  
  if (ratio < 0.3) {
    return '#00ff00'; // Green - Slow
  } else if (ratio < 0.6) {
    return '#ffff00'; // Yellow - Medium
  } else if (ratio < 0.85) {
    return '#ff8800'; // Orange - Fast
  } else {
    return '#ff0000'; // Red - Very Fast
  }
};

export const calculateBearing = (lat1, lng1, lat2, lng2) => {
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos((lat2 * Math.PI) / 180);
  const x =
    Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
    Math.sin((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.cos(dLng);
  const bearing = Math.atan2(y, x) * (180 / Math.PI);
  return (bearing + 360) % 360;
};

export const createMarkerHTML = (bgColor, bearing, isDark) => {
  return `
    <div style="
      width: 50px;
      height: 50px;
      background-color: ${bgColor};
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      transform: rotate(${bearing}deg);
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      border: 3px solid ${isDark ? '#fff' : '#ddd'};
    ">
      <div style="
        width: 0;
        height: 0;
        border-left: 8px solid transparent;
        border-right: 8px solid transparent;
        border-bottom: 12px solid ${isDark ? '#fff' : '#333'};
      "></div>
    </div>
  `;
};