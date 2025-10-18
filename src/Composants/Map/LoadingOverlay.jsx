import React from 'react';
import './styles.css';

const LoadingOverlay = () => {
  return (
    <div className="loading-overlay">
      <div className="loading-spinner" />
      <p className="loading-text">Loading map...</p>
    </div>
  );
};

export default LoadingOverlay;