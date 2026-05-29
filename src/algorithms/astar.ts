import { CellType, StepState } from '../types';

const DIRS: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function key(r: number, c: number): string {
  return `${r},${c}`;
}

function manhattan(r1: number, c1: number, r2: number, c2: number): number {
  return Math.abs(r1 - r2) + Math.abs(c1 - c2);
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

// Min-heap priority queue
class MinHeap {
  private heap: { f: number; pos: [number, number] }[] = [];

  push(item: { f: number; pos: [number, number] }) {
    this.heap.push(item);
    this.bubbleUp(this.heap.length - 1);
  }

  pop(): { f: number; pos: [number, number] } | undefined {
    if (this.heap.length === 0) return undefined;
    const top = this.heap[0];
    const last = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.sinkDown(0);
    }
    return top;
  }

  get size(): number {
    return this.heap.length;
  }

  private bubbleUp(i: number) {
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this.heap[parent].f <= this.heap[i].f) break;
      [this.heap[parent], this.heap[i]] = [this.heap[i], this.heap[parent]];
      i = parent;
    }
  }

  private sinkDown(i: number) {
    const n = this.heap.length;
    while (true) {
      let smallest = i;
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      if (left < n && this.heap[left].f < this.heap[smallest].f) smallest = left;
      if (right < n && this.heap[right].f < this.heap[smallest].f) smallest = right;
      if (smallest === i) break;
      [this.heap[smallest], this.heap[i]] = [this.heap[i], this.heap[smallest]];
      i = smallest;
    }
  }
}

export function* astar(
  grid: CellType[][],
  start: [number, number],
  end: [number, number]
): Generator<StepState> {
  const rows = grid.length;
  const cols = grid[0].length;
  const visited = new Set<string>();
  const frontier = new Set<string>();
  const cameFrom = new Map<string, [number, number] | null>();
  const gScore = new Map<string, number>();

  const startKey = key(start[0], start[1]);
  gScore.set(startKey, 0);

  const pq = new MinHeap();
  pq.push({ f: manhattan(start[0], start[1], end[0], end[1]), pos: start });
  frontier.add(startKey);
  cameFrom.set(startKey, null);

  while (pq.size > 0) {
    const { pos: [r, c] } = pq.pop()!;
    const k = key(r, c);

    if (visited.has(k)) continue;
    frontier.delete(k);
    visited.add(k);

    if (r === end[0] && c === end[1]) {
      const path = reconstructPath(cameFrom, start, end);
      yield {
        visiting: [r, c],
        visited: new Set(visited),
        frontier: new Set(frontier),
        path,
        cameFrom: new Map(cameFrom),
        costMap: new Map(gScore),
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
      costMap: new Map(gScore),
      done: false,
      found: false,
    };

    const currentG = gScore.get(k) ?? Infinity;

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
        const tentativeG = currentG + 1;
        const existingG = gScore.get(nk) ?? Infinity;
        if (tentativeG < existingG) {
          gScore.set(nk, tentativeG);
          cameFrom.set(nk, [r, c]);
          const f = tentativeG + manhattan(nr, nc, end[0], end[1]);
          frontier.add(nk);
          pq.push({ f, pos: [nr, nc] });
        }
      }
    }
  }

  yield {
    visiting: null,
    visited: new Set(visited),
    frontier: new Set(frontier),
    path: null,
    cameFrom: new Map(cameFrom),
    costMap: new Map(gScore),
    done: true,
    found: false,
  };
}
