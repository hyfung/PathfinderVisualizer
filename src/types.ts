export type CellType = 'empty' | 'obstacle' | 'start' | 'end';

export interface Cell {
  type: CellType;
  row: number;
  col: number;
}

export type StepState = {
  visiting: [number, number] | null;
  visited: Set<string>;
  frontier: Set<string>;
  path: [number, number][] | null;
  cameFrom: Map<string, [number, number] | null>;
  costMap: Map<string, number>;
  done: boolean;
  found: boolean;
};

export type AlgorithmGenerator = (
  grid: CellType[][],
  start: [number, number],
  end: [number, number]
) => Generator<StepState>;

export type Mode = 'set-start' | 'set-end' | 'draw-obstacle' | 'erase';

export type AlgorithmName = 'bfs' | 'dfs' | 'dijkstra' | 'astar';
