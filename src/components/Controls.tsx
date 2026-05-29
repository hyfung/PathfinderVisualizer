import React from 'react';
import { Mode, AlgorithmName } from '../types';
import { ALGORITHM_LABELS } from '../algorithms';
import './Controls.css';

interface ControlsProps {
  mode: Mode;
  algorithm: AlgorithmName;
  speed: number;
  isRunning: boolean;
  isDone: boolean;
  onModeChange: (mode: Mode) => void;
  onAlgorithmChange: (algo: AlgorithmName) => void;
  onSpeedChange: (speed: number) => void;
  onRandomize: () => void;
  onClear: () => void;
  gridSize: number;
  canPrev: boolean;
  canNext: boolean;
  onGridSizeChange: (size: number) => void;
  onPlayPause: () => void;
  onReset: () => void;
  onPrev: () => void;
  onNext: () => void;
}

const MODES: { value: Mode; label: string }[] = [
  { value: 'set-start', label: 'Set Start' },
  { value: 'set-end', label: 'Set End' },
  { value: 'draw-obstacle', label: 'Draw Obstacle' },
  { value: 'erase', label: 'Erase' },
];

const Controls: React.FC<ControlsProps> = ({
  mode,
  algorithm,
  speed,
  isRunning,
  isDone,
  gridSize,
  canPrev,
  canNext,
  onGridSizeChange,
  onModeChange,
  onAlgorithmChange,
  onSpeedChange,
  onRandomize,
  onClear,
  onPlayPause,
  onReset,
  onPrev,
  onNext,
}) => {
  return (
    <div className="controls-panel">
      <div className="controls-row">
        <div className="control-group">
          <span className="control-label">Mode</span>
          <div className="mode-buttons">
            {MODES.map((m) => (
              <button
                key={m.value}
                className={`mode-btn ${mode === m.value ? 'active' : ''}`}
                onClick={() => onModeChange(m.value)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">Algorithm</span>
          <select
            className="algo-select"
            value={algorithm}
            onChange={(e) => onAlgorithmChange(e.target.value as AlgorithmName)}
          >
            {(Object.keys(ALGORITHM_LABELS) as AlgorithmName[]).map((key) => (
              <option key={key} value={key}>
                {ALGORITHM_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <span className="control-label">Speed</span>
          <div className="speed-row">
            <span className="speed-label-sm">Fast</span>
            <input
              type="range"
              className="speed-slider"
              min={10}
              max={500}
              value={speed}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
            />
            <span className="speed-label-sm">Slow</span>
            <span className="speed-value">{speed}ms</span>
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">Grid Size</span>
          <select
            className="algo-select size-select"
            value={gridSize}
            disabled={isRunning}
            onChange={(e) => onGridSizeChange(Number(e.target.value))}
          >
            {[10, 15, 20, 25, 30, 40, 50].map((s) => (
              <option key={s} value={s}>{s} × {s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="controls-row controls-row-actions">
        <button className="action-btn btn-randomize" onClick={onRandomize} disabled={isRunning}>
          Randomize
        </button>
        <button className="action-btn btn-clear" onClick={onClear} disabled={isRunning}>
          Clear
        </button>
        <button
          className={`action-btn btn-play ${isRunning ? 'running' : ''}`}
          onClick={onPlayPause}
        >
          {isRunning ? 'Pause' : isDone ? 'Replay' : 'Play'}
        </button>
        <button className="action-btn btn-reset" onClick={onReset} disabled={isRunning}>
          Reset
        </button>
        <button className="action-btn btn-prev" onClick={onPrev} disabled={!canPrev}>
          Prev
        </button>
        <button className="action-btn btn-next" onClick={onNext} disabled={!canNext}>
          Next
        </button>
      </div>
    </div>
  );
};

export default Controls;
