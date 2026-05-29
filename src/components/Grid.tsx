import React, { useCallback, useRef } from 'react';
import { CellType, Mode, StepState } from '../types';
import './Grid.css';

interface GridProps {
  grid: CellType[][];
  mode: Mode;
  stepState: StepState | null;
  cellSize: number;
  onCellInteract: (row: number, col: number) => void;
}

function getCellClass(
  cellType: CellType,
  row: number,
  col: number,
  stepState: StepState | null
): string {
  const classes = ['cell'];
  const k = `${row},${col}`;

  if (stepState) {
    if (
      stepState.visiting &&
      stepState.visiting[0] === row &&
      stepState.visiting[1] === col &&
      cellType !== 'start' &&
      cellType !== 'end'
    ) {
      classes.push('cell-visiting');
      return classes.join(' ');
    }
    if (stepState.path) {
      const inPath = stepState.path.some(([r, c]) => r === row && c === col);
      if (inPath && cellType !== 'start' && cellType !== 'end') {
        classes.push('cell-path');
        return classes.join(' ');
      }
    }
    if (stepState.visited.has(k) && cellType !== 'start' && cellType !== 'end') {
      classes.push('cell-visited');
      return classes.join(' ');
    }
    if (stepState.frontier.has(k) && cellType !== 'start' && cellType !== 'end') {
      classes.push('cell-frontier');
      return classes.join(' ');
    }
  }

  switch (cellType) {
    case 'obstacle': classes.push('cell-obstacle'); break;
    case 'start': classes.push('cell-start'); break;
    case 'end': classes.push('cell-end'); break;
    default: classes.push('cell-empty'); break;
  }

  return classes.join(' ');
}

const Grid: React.FC<GridProps> = ({ grid, mode, stepState, cellSize, onCellInteract }) => {
  const isMouseDown = useRef(false);

  const handleMouseDown = useCallback((e: React.MouseEvent, row: number, col: number) => {
    e.preventDefault();
    isMouseDown.current = true;
    onCellInteract(row, col);
  }, [onCellInteract]);

  const handleMouseEnter = useCallback((row: number, col: number) => {
    if (isMouseDown.current) {
      onCellInteract(row, col);
    }
  }, [onCellInteract]);

  const handleMouseUp = useCallback(() => {
    isMouseDown.current = false;
  }, []);

  return (
    <div
      className="grid-container"
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div className="grid" style={{ cursor: mode === 'draw-obstacle' || mode === 'erase' ? 'crosshair' : 'pointer' }}>
        {grid.map((row, rIdx) => (
          <div key={rIdx} className="grid-row">
            {row.map((cell, cIdx) => {
              const cost = stepState?.costMap.get(`${rIdx},${cIdx}`);
              return (
                <div
                  key={cIdx}
                  className={getCellClass(cell, rIdx, cIdx, stepState)}
                  style={{ width: cellSize, height: cellSize }}
                  onMouseDown={(e) => handleMouseDown(e, rIdx, cIdx)}
                  onMouseEnter={() => handleMouseEnter(rIdx, cIdx)}
                >
                  {cost !== undefined && cellSize >= 16 && (
                    <span
                      className="cell-cost"
                      style={{ fontSize: Math.max(Math.floor(cellSize * 0.38), 6) }}
                    >
                      {cost}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Grid;
