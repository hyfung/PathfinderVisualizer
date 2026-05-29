import React, { useMemo, useState } from 'react';
import { StepState } from '../types';
import './GraphView.css';

interface GraphViewProps {
  stepState: StepState | null;
  start: [number, number] | null;
  end: [number, number] | null;
}

const NODE_SPACING_X = 22;
const LEVEL_HEIGHT = 32;
const NODE_R = 5;
const PAD = 18;

function nodeKey(r: number, c: number) { return `${r},${c}`; }

interface TNode { k: string; children: TNode[] }

function buildTree(startKey: string, cameFrom: Map<string, [number, number] | null>): TNode {
  const childrenOf = new Map<string, string[]>();
  for (const [node, parent] of cameFrom.entries()) {
    if (!childrenOf.has(node)) childrenOf.set(node, []);
    if (parent !== null) {
      const pk = nodeKey(parent[0], parent[1]);
      if (!childrenOf.has(pk)) childrenOf.set(pk, []);
      childrenOf.get(pk)!.push(node);
    }
  }
  function build(k: string): TNode {
    return { k, children: (childrenOf.get(k) ?? []).map(build) };
  }
  return build(startKey);
}

interface Layout {
  pos: Map<string, { x: number; y: number }>;
  edges: Array<[string, string]>;
  nodeR: number;
  viewW: number;
  viewH: number;
}

function computeLayout(root: TNode): Layout {
  let leafCount = 0;
  let maxDepth = 0;

  function measure(node: TNode, depth: number) {
    if (depth > maxDepth) maxDepth = depth;
    if (node.children.length === 0) { leafCount++; return; }
    for (const child of node.children) measure(child, depth + 1);
  }
  measure(root, 0);

  const leaves = Math.max(leafCount, 1);
  const viewW = Math.max((leaves - 1) * NODE_SPACING_X + 2 * PAD, 80);
  const viewH = Math.max(maxDepth * LEVEL_HEIGHT + 2 * PAD, 60);

  const rawPos = new Map<string, { xi: number; depth: number }>();
  const edges: Array<[string, string]> = [];
  let leafIdx = 0;

  function dfs(node: TNode, depth: number): number {
    if (node.children.length === 0) {
      rawPos.set(node.k, { xi: leafIdx, depth });
      return leafIdx++;
    }
    const xs: number[] = [];
    for (const child of node.children) {
      edges.push([node.k, child.k]);
      xs.push(dfs(child, depth + 1));
    }
    const xi = (xs[0] + xs[xs.length - 1]) / 2;
    rawPos.set(node.k, { xi, depth });
    return xi;
  }
  dfs(root, 0);

  const pos = new Map<string, { x: number; y: number }>();
  for (const [k, { xi, depth }] of rawPos.entries()) {
    pos.set(k, { x: PAD + xi * NODE_SPACING_X, y: PAD + depth * LEVEL_HEIGHT });
  }

  return { pos, edges, nodeR: NODE_R, viewW, viewH };
}

function getColor(
  k: string,
  startKey: string | null,
  endKey: string | null,
  stepState: StepState,
  pathSet: Set<string> | null
): string {
  if (k === startKey) return '#16a34a';
  if (k === endKey) return '#dc2626';
  const vk = stepState.visiting;
  if (vk && nodeKey(vk[0], vk[1]) === k) return '#f59e0b';
  if (pathSet?.has(k)) return '#7c3aed';
  if (stepState.visited.has(k)) return '#93c5fd';
  if (stepState.frontier.has(k)) return '#fb923c';
  return '#cbd5e1';
}

const GraphView: React.FC<GraphViewProps> = ({ stepState, start, end }) => {
  const [hovered, setHovered] = useState<string | null>(null);

  const startKey = start ? nodeKey(start[0], start[1]) : null;
  const endKey = end ? nodeKey(end[0], end[1]) : null;

  const pathSet = useMemo(() => {
    if (!stepState?.path) return null;
    return new Set(stepState.path.map(([r, c]) => nodeKey(r, c)));
  }, [stepState]);

  const layout = useMemo(() => {
    if (!stepState || !startKey || !stepState.cameFrom.has(startKey)) return null;
    const tree = buildTree(startKey, stepState.cameFrom);
    return computeLayout(tree);
  }, [stepState, startKey]);

  const hoveredLabel = useMemo(() => {
    if (!hovered) return 'Hover a node for coordinates';
    const [row, col] = hovered.split(',').map(Number);
    return `Node  (x=${col}, y=${row})`;
  }, [hovered]);

  return (
    <div className="graph-view">
      <div className="graph-view-title">Traversal Tree</div>
      {!layout ? (
        <div className="graph-empty">Run an algorithm to see the traversal tree</div>
      ) : (
        <div className="graph-tree-container">
          <svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${layout.viewW} ${layout.viewH}`}
            preserveAspectRatio="xMidYMin meet"
            className="graph-svg"
          >
            {layout.edges.map(([from, to], i) => {
              const a = layout.pos.get(from);
              const b = layout.pos.get(to);
              if (!a || !b) return null;
              return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="tree-edge" />;
            })}
            {[...layout.pos.entries()].map(([k, { x, y }]) => {
              const fill = getColor(k, startKey, endKey, stepState!, pathSet);
              const isHov = hovered === k;
              const [row, col] = k.split(',').map(Number);
              return (
                <circle
                  key={k}
                  cx={x} cy={y}
                  r={isHov ? layout.nodeR + 1 : layout.nodeR}
                  fill={fill}
                  stroke="#94a3b8"
                  strokeWidth={0.5}
                  className="tree-node"
                  onMouseEnter={() => setHovered(k)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <title>{`(x=${col}, y=${row})`}</title>
                </circle>
              );
            })}
          </svg>
        </div>
      )}
      <div className="graph-info">{hoveredLabel}</div>
    </div>
  );
};

export default GraphView;
