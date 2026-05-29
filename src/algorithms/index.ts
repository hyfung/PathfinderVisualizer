export { bfs } from './bfs';
export { dfs } from './dfs';
export { dijkstra } from './dijkstra';
export { astar } from './astar';

import { bfs } from './bfs';
import { dfs } from './dfs';
import { dijkstra } from './dijkstra';
import { astar } from './astar';
import { AlgorithmGenerator, AlgorithmName } from '../types';

export const ALGORITHMS: Record<AlgorithmName, AlgorithmGenerator> = {
  bfs,
  dfs,
  dijkstra,
  astar,
};

export const ALGORITHM_LABELS: Record<AlgorithmName, string> = {
  bfs: 'BFS (Breadth-First Search)',
  dfs: 'DFS (Depth-First Search)',
  dijkstra: "Dijkstra's",
  astar: 'A* (Manhattan)',
};
