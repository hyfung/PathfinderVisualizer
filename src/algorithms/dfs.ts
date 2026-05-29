import { CellType, StepState } from '../types';

const DIRS: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function key(r: number, c: number): string {
  return `${r},${c}`;
}

function reconstructPath(
  cameFrom: Map<string, [number, number] | null>,
  start: [number, number],
  end: [number, number]
): [number, number][] {
  const path: [number, number][] = [];
  let cur: [number, number] | null = end;
  while (cur) {
    path.unshift(cur);
    const k = key(cur[0], cur[1]);
    const prev = cameFrom.get(k);
    if (!prev) break;
    cur = prev;
  }
  if (path.length === 0 || key(path[0][0], path[0][1]) !== key(start[0], start[1])) {
    path.unshift(start);
  }
  return path;
}

export function* dfs(
  grid: CellType[][],
  start: [number, number],
  end: [number, number]
): Generator<StepState> {
  const rows = grid.length;
  const cols = grid[0].length;
  const visited = new Set<string>();
  const frontier = new Set<string>();
  const cameFrom = new Map<string, [number, number] | null>();
  const costMap = new Map<string, number>();

  const startKey = key(start[0], start[1]);
  const stack: [number, number][] = [start];
  frontier.add(startKey);
  cameFrom.set(startKey, null);
  costMap.set(startKey, 0);

  while (stack.length > 0) {
    const [r, c] = stack.pop()!;
    const k = key(r, c);

    if (visited.has(k)) continue;
    frontier.delete(k);
    visited.add(k);

    if (r === end[0] && c === end[1]) {
      yield {
        visiting: [r, c],
        visited: new Set(visited),
        frontier: new Set(frontier),
        path: reconstructPath(cameFrom, start, end),
        cameFrom: new Map(cameFrom),
        costMap: new Map(costMap),
        done: true,
        found: true,
      };
      return;
    }

    yield {
      visiting: [r, c],
      visited: new Set(visited),
      frontier: new Set(frontier),
      path: reconstructPath(cameFrom, start, [r, c]),
      cameFrom: new Map(cameFrom),
      costMap: new Map(costMap),
      done: false,
      found: false,
    };

    const curCost = costMap.get(k) ?? 0;
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      const nk = key(nr, nc);
      if (
        nr >= 0 && nr < rows &&
        nc >= 0 && nc < cols &&
        grid[nr][nc] !== 'obstacle' &&
        !visited.has(nk)
      ) {
        if (!frontier.has(nk)) {
          frontier.add(nk);
          cameFrom.set(nk, [r, c]);
          costMap.set(nk, curCost + 1);
        }
        stack.push([nr, nc]);
      }
    }
  }

  yield {
    visiting: null,
    visited: new Set(visited),
    frontier: new Set(frontier),
    path: null,
    cameFrom: new Map(cameFrom),
    costMap: new Map(costMap),
    done: true,
    found: false,
  };
}
