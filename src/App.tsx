import { useState, useCallback, useReducer, useRef, useEffect } from 'react';
import Grid from './components/Grid';
import Controls from './components/Controls';
import InfoBar from './components/InfoBar';
import Legend from './components/Legend';
import GraphView from './components/GraphView';
import { CellType, Mode, AlgorithmName, StepState } from './types';
import { ALGORITHMS } from './algorithms';
import './App.css';
import './components/Legend.css';

// ---------------------------------------------------------------------------
// Grid helpers
// ---------------------------------------------------------------------------

function makeEmptyGrid(size: number): CellType[][] {
  return Array.from({ length: size }, () => Array(size).fill('empty') as CellType[]);
}

const DEFAULT_SIZE = 25;
const IDLE_STATUS = 'Set start and end, then press Play';

// ---------------------------------------------------------------------------
// Execution state machine
// ---------------------------------------------------------------------------

type StatusType = 'idle' | 'searching' | 'found' | 'notfound' | 'error';

type ExecState = {
  isRunning: boolean;
  isDone: boolean;
  stepCount: number;        // -1 = not started
  status: string;
  statusType: StatusType;
  stepState: StepState | null;
};

type ExecAction =
  | { type: 'RESET' }
  | { type: 'START' }
  | { type: 'PAUSE' }
  | { type: 'STEP';  stepState: StepState; step: number }
  | { type: 'DONE';  stepState: StepState; found: boolean; pathLen: number }
  | { type: 'NAV';   stepState: StepState; step: number }   // Prev / Next
  | { type: 'ERROR'; message: string };

const initialExec: ExecState = {
  isRunning: false,
  isDone: false,
  stepCount: -1,
  status: IDLE_STATUS,
  statusType: 'idle',
  stepState: null,
};

function execReducer(state: ExecState, action: ExecAction): ExecState {
  switch (action.type) {
    case 'RESET':
      return initialExec;
    case 'START':
      return { ...initialExec, isRunning: true, status: 'Searching...', statusType: 'searching' };
    case 'PAUSE':
      return { ...state, isRunning: false, status: state.status.replace('Searching', 'Paused'), statusType: 'idle' };
    case 'STEP':
      return { ...state, stepState: action.stepState, stepCount: action.step, status: `Searching... step ${action.step}`, statusType: 'searching' };
    case 'DONE':
      return {
        ...state,
        isRunning: false,
        isDone: true,
        stepState: action.stepState,
        stepCount: state.stepCount + 1,
        status: action.found ? `Path found! Length: ${action.pathLen}` : 'No path found',
        statusType: action.found ? 'found' : 'notfound',
      };
    case 'NAV':
      return { ...state, isDone: false, stepState: action.stepState, stepCount: action.step, status: `Step ${action.step}`, statusType: 'idle' };
    case 'ERROR':
      return { ...state, status: action.message, statusType: 'error' };
  }
}

// ---------------------------------------------------------------------------
// Run config (frozen snapshot used by Prev to re-run from scratch)
// ---------------------------------------------------------------------------

type RunConfig = {
  grid: CellType[][];
  start: [number, number];
  end: [number, number];
  algorithm: AlgorithmName;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function App() {
  // Independent config state
  const [gridSize, setGridSize] = useState(DEFAULT_SIZE);
  const [grid, setGrid] = useState<CellType[][]>(() => makeEmptyGrid(DEFAULT_SIZE));
  const [start, setStart] = useState<[number, number] | null>(null);
  const [end, setEnd] = useState<[number, number] | null>(null);
  const [mode, setMode] = useState<Mode>('draw-obstacle');
  const [algorithm, setAlgorithm] = useState<AlgorithmName>('bfs');
  const [speed, setSpeed] = useState(80);

  // Execution state machine
  const [exec, dispatch] = useReducer(execReducer, initialExec);

  // Imperative handles — not React state because they must be readable inside
  // setTimeout callbacks without stale-closure issues
  const generatorRef   = useRef<Generator<StepState> | null>(null);
  const timerRef       = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRunningRef   = useRef(false);   // mirrors exec.isRunning for setTimeout reads
  const speedRef       = useRef(speed);   // mirrors speed for setTimeout reads
  const stepCountRef   = useRef(-1);      // mirrors exec.stepCount for setTimeout reads
  const runConfigRef   = useRef<RunConfig | null>(null);

  useEffect(() => { speedRef.current = speed; }, [speed]);

  // -------------------------------------------------------------------------
  // Utilities
  // -------------------------------------------------------------------------

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) { clearTimeout(timerRef.current); timerRef.current = null; }
  }, []);

  const resetRunState = useCallback(() => {
    stopTimer();
    generatorRef.current = null;
    runConfigRef.current = null;
    isRunningRef.current = false;
    stepCountRef.current = -1;
    dispatch({ type: 'RESET' });
  }, [stopTimer]);

  // Re-run algorithm up to targetStep (0-indexed) without touching React state.
  // Returns the state at targetStep and a generator positioned to yield targetStep+1.
  const buildGeneratorAt = useCallback((config: RunConfig, targetStep: number) => {
    const gen = ALGORITHMS[config.algorithm](config.grid.map(r => [...r]), config.start, config.end);
    let state: StepState | null = null;
    let done = false;
    for (let i = 0; i <= targetStep; i++) {
      const result = gen.next();
      if (result.done || result.value.done) { state = result.value as StepState; done = true; break; }
      state = result.value;
    }
    return { state, gen, done };
  }, []);

  // -------------------------------------------------------------------------
  // Play loop
  // -------------------------------------------------------------------------

  const runStep = useCallback(() => {
    if (!isRunningRef.current || !generatorRef.current) return;

    const result = generatorRef.current.next();
    const newStep = stepCountRef.current + 1;
    stepCountRef.current = newStep;

    if (result.done || result.value.done) {
      const val = result.value as StepState;
      generatorRef.current = null;
      isRunningRef.current = false;
      dispatch({ type: 'DONE', stepState: val, found: val.found, pathLen: val.path ? val.path.length - 1 : 0 });
      return;
    }

    dispatch({ type: 'STEP', stepState: result.value, step: newStep });
    timerRef.current = setTimeout(runStep, speedRef.current);
  }, []);

  // -------------------------------------------------------------------------
  // Control handlers
  // -------------------------------------------------------------------------

  const handlePlayPause = useCallback(() => {
    const { isRunning, isDone } = exec;

    if (isDone) {
      if (!start || !end) { dispatch({ type: 'ERROR', message: 'Set start and end points first' }); return; }
      const config: RunConfig = { grid: grid.map(r => [...r]), start, end, algorithm };
      runConfigRef.current = config;
      generatorRef.current = ALGORITHMS[algorithm](config.grid.map(r => [...r]), start, end);
      stepCountRef.current = -1;
      isRunningRef.current = true;
      dispatch({ type: 'START' });
      timerRef.current = setTimeout(runStep, speedRef.current);
      return;
    }

    if (isRunning) {
      stopTimer();
      isRunningRef.current = false;
      dispatch({ type: 'PAUSE' });
      return;
    }

    if (!start || !end) { dispatch({ type: 'ERROR', message: 'Set start and end points first' }); return; }

    if (!generatorRef.current) {
      const config: RunConfig = { grid: grid.map(r => [...r]), start, end, algorithm };
      runConfigRef.current = config;
      generatorRef.current = ALGORITHMS[algorithm](config.grid.map(r => [...r]), start, end);
      stepCountRef.current = -1;
    }

    isRunningRef.current = true;
    dispatch({ type: 'START' });
    timerRef.current = setTimeout(runStep, speedRef.current);
  }, [exec, start, end, algorithm, grid, runStep, stopTimer]);

  const handleNext = useCallback(() => {
    if (exec.isRunning || exec.isDone) return;
    if (!start || !end) { dispatch({ type: 'ERROR', message: 'Set start and end points first' }); return; }

    if (!generatorRef.current) {
      const config: RunConfig = { grid: grid.map(r => [...r]), start, end, algorithm };
      runConfigRef.current = config;
      generatorRef.current = ALGORITHMS[algorithm](config.grid.map(r => [...r]), start, end);
      stepCountRef.current = -1;
    }

    const result = generatorRef.current.next();
    const newStep = stepCountRef.current + 1;
    stepCountRef.current = newStep;

    if (result.done || result.value.done) {
      const val = result.value as StepState;
      generatorRef.current = null;
      dispatch({ type: 'DONE', stepState: val, found: val.found, pathLen: val.path ? val.path.length - 1 : 0 });
      return;
    }

    dispatch({ type: 'STEP', stepState: result.value, step: newStep });
  }, [exec.isRunning, exec.isDone, start, end, algorithm, grid]);

  const handlePrev = useCallback(() => {
    if (exec.isRunning || stepCountRef.current <= 0 || !runConfigRef.current) return;

    const targetStep = stepCountRef.current - 1;
    const { state, gen, done } = buildGeneratorAt(runConfigRef.current, targetStep);
    if (!state) return;

    generatorRef.current = done ? null : gen;
    stepCountRef.current = targetStep;
    dispatch({ type: 'NAV', stepState: state, step: targetStep });
  }, [exec.isRunning, buildGeneratorAt]);

  const handleReset = useCallback(() => resetRunState(), [resetRunState]);

  const handleClear = useCallback(() => {
    resetRunState();
    setGrid(makeEmptyGrid(gridSize));
    setStart(null);
    setEnd(null);
  }, [resetRunState, gridSize]);

  const handleGridSizeChange = useCallback((size: number) => {
    resetRunState();
    setGrid(makeEmptyGrid(size));
    setStart(null);
    setEnd(null);
    setGridSize(size);
  }, [resetRunState]);

  const handleRandomize = useCallback(() => {
    resetRunState();
    const rows = gridSize;
    const cols = gridSize;
    const startPos: [number, number] = [rows - 1, 0];
    const endPos: [number, number] = [0, cols - 1];
    setGrid(prev => {
      const next = prev.map(row => [...row]) as CellType[][];
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
          next[r][c] = Math.random() < 0.3 ? 'obstacle' : 'empty';
      next[startPos[0]][startPos[1]] = 'start';
      next[endPos[0]][endPos[1]] = 'end';
      return next;
    });
    setStart(startPos);
    setEnd(endPos);
  }, [resetRunState, gridSize]);

  const handleCellInteract = useCallback((row: number, col: number) => {
    if (exec.isRunning) return;
    setGrid(prev => {
      const next = prev.map(r => [...r]) as CellType[][];
      if (mode === 'set-start') {
        for (let r = 0; r < next.length; r++)
          for (let c = 0; c < next[0].length; c++)
            if (next[r][c] === 'start') next[r][c] = 'empty';
        next[row][col] = 'start';
        setStart([row, col]);
      } else if (mode === 'set-end') {
        for (let r = 0; r < next.length; r++)
          for (let c = 0; c < next[0].length; c++)
            if (next[r][c] === 'end') next[r][c] = 'empty';
        next[row][col] = 'end';
        setEnd([row, col]);
      } else if (mode === 'draw-obstacle') {
        if (next[row][col] !== 'start' && next[row][col] !== 'end')
          next[row][col] = 'obstacle';
      } else if (mode === 'erase') {
        if (next[row][col] === 'start') setStart(null);
        if (next[row][col] === 'end') setEnd(null);
        next[row][col] = 'empty';
      }
      return next;
    });
    if (mode === 'set-start' || mode === 'set-end') resetRunState();
  }, [exec.isRunning, mode, resetRunState]);

  const handleAlgorithmChange = useCallback((algo: AlgorithmName) => {
    setAlgorithm(algo);
    if (!exec.isRunning) resetRunState();
  }, [exec.isRunning, resetRunState]);

  // -------------------------------------------------------------------------
  // Derived values
  // -------------------------------------------------------------------------

  const canPrev = !exec.isRunning && exec.stepCount > 0 && !!runConfigRef.current;
  const canNext = !exec.isRunning && !!start && !!end && !exec.isDone;
  const cellSize = Math.max(Math.floor(600 / gridSize), 12);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">Pathfinding Visualizer</h1>
      </header>
      <main className="app-main">
        <div className="app-left">
          <Grid
            grid={grid}
            mode={mode}
            stepState={exec.stepState}
            cellSize={cellSize}
            onCellInteract={handleCellInteract}
          />
          <div className="app-controls-area">
            <InfoBar step={exec.stepCount} status={exec.status} statusType={exec.statusType} />
            <Controls
              mode={mode}
              algorithm={algorithm}
              speed={speed}
              isRunning={exec.isRunning}
              isDone={exec.isDone}
              gridSize={gridSize}
              canPrev={canPrev}
              canNext={canNext}
              onGridSizeChange={handleGridSizeChange}
              onModeChange={setMode}
              onAlgorithmChange={handleAlgorithmChange}
              onSpeedChange={setSpeed}
              onRandomize={handleRandomize}
              onClear={handleClear}
              onPlayPause={handlePlayPause}
              onReset={handleReset}
              onPrev={handlePrev}
              onNext={handleNext}
            />
            <Legend />
          </div>
        </div>
        <GraphView stepState={exec.stepState} start={start} end={end} />
      </main>
    </div>
  );
}

export default App;
