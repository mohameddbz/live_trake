import React from 'react';
import './styles.css';

const EmptyState = ({ isLoading }) => {
  return (
    <div className="empty-state">
      <div className="empty-icon">📍</div>
      <p>{isLoading ? 'Loading vehicles...' : 'Initializing...'}</p>
    </div>
  );
};

export default EmptyState;