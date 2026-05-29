import React from 'react';
import './InfoBar.css';

interface InfoBarProps {
  step: number;
  status: string;
  statusType: 'idle' | 'searching' | 'found' | 'notfound' | 'error';
}

const InfoBar: React.FC<InfoBarProps> = ({ step, status, statusType }) => {
  return (
    <div className="infobar">
      <span className={`status-text status-${statusType}`}>{status}</span>
      {step > 0 && (
        <span className="step-counter">Step: {step}</span>
      )}
    </div>
  );
};

export default InfoBar;
