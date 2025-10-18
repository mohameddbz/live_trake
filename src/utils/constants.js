export const COLORS = {
  primary: '#1e88e5',
  primaryDark: '#1565c0',
  accent: '#ff6b35',
  accentDark: '#ff5722',
  success: '#10b981',
  neutral: '#cbd5e1',
  white: '#ffffff',
  lightBg: '#f8f9ff',
  lightBorder: '#e0e7ff',
  gray: '#64748b',
  darkGray: '#475569',
};

export const SIZES = {
  sidebarWidth: '380px',
  markerSize: 50,
  iconSize: 40,
};

export const API_CONFIG = {
  baseUrl: 'http://server.allomapi.com/api/api.php',
  params: {
    api: 'user',
    ver: '1.0',
    key: 'AD3DC9A0997E10DD5DC4D3BB1E1A11FD',
    cmd: 'USER_GET_OBJECTS',
  },
  updateInterval: 5000,
};