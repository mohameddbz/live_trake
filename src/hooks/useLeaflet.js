import { useEffect, useRef, useState } from 'react';

export const useLeaflet = () => {
  const leafletRef = useRef(null);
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

  return { leafletRef, leafletLoaded };
};