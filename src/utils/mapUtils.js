export const calculateBearing = (lat1, lng1, lat2, lng2) => {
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

export const createMarkerHTML = (bgColor, bearing, isDarkBg = false) => {
  const darkerColor = isDarkBg ? '#ff5722' : '#1565c0';
  return `
    <div style="
      width: 50px;
      height: 50px;
      background: linear-gradient(135deg, ${bgColor} 0%, ${darkerColor} 100%);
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
};

export const interpolatePositions = (pos1, pos2, steps = 10) => {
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
