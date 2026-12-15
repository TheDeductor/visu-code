import fs from 'node:fs';
import path from 'node:path';
import { defaultTheme } from '../src/core/defaults.js';
import { layoutInternals, layoutMap } from '../src/core/layout.js';
import { layoutMapAsync } from '../src/core/layout-engine.js';
import { layoutQuality, type LayoutQualityMetrics } from '../src/core/layout-quality.js';
import { loadMap } from '../src/core/maps.js';
import { listMapIds, loadProject } from '../src/core/project.js';
import type {
  Direction,
  EdgeKind,
  GraphLayout,
  GraphMap,
  MapLayoutSidecar,
  NodeKind,
  Theme,
  VibeEdge,
  VibeGroup,
  VibeNode,
} from '../src/core/types.js';

const BENCH_SEED = 20261208;

interface CorpusEntry {
  id: string;
  map: GraphMap;
  theme: Theme;
  sidecar?: MapLayoutSidecar | null;
}

interface ElkBenchMetrics {
  edgeX: number;
  edgeGrp: number;
  grpLbl: number;
  ms: number;
}

interface BenchRow {
  id: string;
  nodes: number;
  edges: number;
  groups: number;
  direction: Direction;
  pinned: number;
  width: number;
  height: number;
  area: number;
  ms: number;
  backEdges: number;
  totalEdgeLength: number;
  score: number;
  quality: LayoutQualityMetrics;
  elk?: ElkBenchMetrics | null;
}

interface BenchReport {
  seed: number;
  totalScore: number;
  totalMs: number;
  totals: {
    nodeOverlaps: number;
    groupOverlaps: number;
    groupContainmentViolations: number;
    edgeNodeCrossings: number;
    edgeCrossings: number;
    edgeGroupCrossings: number;
    groupLabelOverlaps: number;
    labelOverlaps: number;
    backEdges: number;
    bends: number;
    totalEdgeLength: number;
  };
  maps: BenchRow[];
}

function round(n: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

/** Flow-aligned aspect ratio: width/height for horizontal flows, height/width for vertical flows. */
function flowAspect(direction: Direction, width: number, height: number): number {
  if (direction === 'down' || direction === 'up') {
    return height / Math.max(1, width);
  }
  return width / Math.max(1, height);
}

function aspectFlagReason(direction: Direction, ratio: number): string | null {
  if (direction === 'down' || direction === 'up') {
    return ratio > 3.0 ? `too narrow (${ratio.toFixed(2)} > 3.0)` : null;
  }
  if (ratio > 3.0) return `too wide (${ratio.toFixed(2)} > 3.0)`;
  if (ratio < 0.4) return `too tall (${ratio.toFixed(2)} < 0.4)`;
  return null;
}

/**
 * Estimate whether layoutGraph's wrapSuperRows branch triggered without modifying layout.ts.
 * Mirrors lines 536-665 of src/core/layout.ts using layoutInternals.rankNodes and measured box sizes.
 */
function didWrapSuperRows(entry: CorpusEntry, layout: GraphLayout): boolean {
  const direction = entry.map.direction ?? 'right';
  if (direction !== 'right' && direction !== 'left') return false;

  const groupIdsWithMembers = new Set<string>();
  const nodeToGroup = new Map<string, string>();
  const groupSet = new Set((entry.map.groups ?? []).map((g) => g.id));
  for (const node of entry.map.nodes) {
    if (node.group && groupSet.has(node.group)) {
      groupIdsWithMembers.add(node.group);
      nodeToGroup.set(node.id, node.group);
    }
  }

  const groupById = new Map(layout.groups.map((g) => [g.id, g] as const));
  const nodeById = new Map(layout.nodes.map((n) => [n.id, n] as const));

  const getSuperId = (nodeId: string): string => {
    const gid = nodeToGroup.get(nodeId);
    if (gid && groupIdsWithMembers.has(gid)) return `g:${gid}`;
    return `n:${nodeId}`;
  };

  const superDims = new Map<string, { w: number; h: number }>();
  for (const gid of groupIdsWithMembers) {
    const g = groupById.get(gid);
    if (g) superDims.set(`g:${gid}`, { w: g.w, h: g.h });
  }
  for (const node of entry.map.nodes) {
    if (!nodeToGroup.has(node.id)) {
      const b = nodeById.get(node.id);
      if (b) superDims.set(`n:${node.id}`, { w: b.w, h: b.h });
    }
  }

  const superEdgeMap = new Map<string, { id: string; from: string; to: string; weight: number }>();
  for (const edge of entry.map.edges) {
    const sf = getSuperId(edge.from);
    const st = getSuperId(edge.to);
    if (sf === st) continue;
    const key = `${sf}->${st}`;
    const existing = superEdgeMap.get(key);
    if (existing) existing.weight++;
    else superEdgeMap.set(key, { id: key, from: sf, to: st, weight: 1 });
  }

  const superIds = [...superDims.keys()];
  const superEdges = [...superEdgeMap.values()].map((e) => ({ ...e, kind: 'super' }));
  const superRanks = layoutInternals.rankNodes(superIds, superEdges);
  const maxSuperRank = Math.max(0, ...superIds.map((id) => superRanks.get(id) ?? 0));
  if (maxSuperRank + 1 < 3) return false;

  const layers: Array<Array<{ w: number; h: number }>> = Array.from({ length: maxSuperRank + 1 }, () => []);
  for (const id of superIds) {
    layers[superRanks.get(id) ?? 0]!.push(superDims.get(id)!);
  }
  for (const se of superEdges) {
    const rFrom = superRanks.get(se.from) ?? 0;
    const rTo = superRanks.get(se.to) ?? 0;
    const span = Math.abs(rTo - rFrom);
    if (span > 1) {
      const step = rTo > rFrom ? 1 : -1;
      for (let r = rFrom + step; r !== rTo; r += step) {
        layers[r]!.push({ w: 24, h: 24 });
      }
    }
  }

  const rankSep = entry.theme.rankSep ?? 120;
  const groupSep = entry.theme.groupSep ?? 40;
  let estW = 0;
  let estH = 0;
  for (let r = 0; r < layers.length; r++) {
    const slots = layers[r]!;
    const colW = Math.max(0, ...slots.map((s) => s.w));
    let curH = 0;
    for (let i = 0; i < slots.length; i++) {
      curH += (i === 0 ? 0 : groupSep) + slots[i]!.h;
    }
    estW += colW + (r === 0 ? 0 : rankSep);
    estH = Math.max(estH, curH);
  }
  return estW / Math.max(1, estH) > 2.2;
}

/** Seeded PRNG (mulberry32) for reproducible synthetic graphs. */
function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Count edges whose target node center lies upstream of its source node center along flow direction. */
export function countBackEdges(layout: GraphLayout): number {
  const nodeById = new Map(layout.nodes.map((n) => [n.id, n] as const));
  let count = 0;
  for (const edge of layout.edges) {
    if (edge.from === edge.to) continue;
    const from = nodeById.get(edge.from);
    const to = nodeById.get(edge.to);
    if (!from || !to) continue;
    const fx = from.x + from.w / 2;
    const fy = from.y + from.h / 2;
    const tx = to.x + to.w / 2;
    const ty = to.y + to.h / 2;
    switch (layout.direction) {
      case 'right':
        if (tx < fx - 1) count++;
        break;
      case 'left':
        if (tx > fx + 1) count++;
        break;
      case 'down':
        if (ty < fy - 1) count++;
        break;
      case 'up':
        if (ty > fy + 1) count++;
        break;
    }
  }
  return count;
}

/** Sum Euclidean lengths across all routed polyline segments. */
export function computeTotalEdgeLength(layout: GraphLayout): number {
  let total = 0;
  for (const edge of layout.edges) {
    for (let i = 0; i < edge.points.length - 1; i++) {
      const a = edge.points[i]!;
      const b = edge.points[i + 1]!;
      total += Math.hypot(b.x - a.x, b.y - a.y);
    }
  }
  return round(total, 1);
}

/** Composite score from section 6.1 of the layout analysis (lower is better). */
export function layoutScore(q: LayoutQualityMetrics, backEdges: number, area: number): number {
  return (
    1000 * (q.nodeOverlaps + q.groupOverlaps + q.groupContainmentViolations) +
    100 * q.edgeNodeCrossings +
    30 * (q.edgeGroupCrossings + q.groupLabelOverlaps) +
    20 * q.labelOverlaps +
    10 * q.edgeCrossings +
    5 * backEdges +
    q.bends +
    area / 1e5
  );
}

const NODE_KINDS: NodeKind[] = ['ui', 'api', 'service', 'module', 'database', 'cache', 'queue', 'external'];
const EDGE_KINDS: EdgeKind[] = ['calls', 'reads', 'writes', 'data', 'event', 'flow'];

interface GeneratedSpec {
  size: number;
  direction: Direction;
  groups: number;
  pinned: boolean;
}

const GENERATED_SPECS: GeneratedSpec[] = [
  // 10-node graphs (7)
  { size: 10, direction: 'right', groups: 0, pinned: false },
  { size: 10, direction: 'down', groups: 0, pinned: false },
  { size: 10, direction: 'right', groups: 2, pinned: false },
  { size: 10, direction: 'down', groups: 2, pinned: false },
  { size: 10, direction: 'right', groups: 3, pinned: true },
  { size: 10, direction: 'down', groups: 1, pinned: true },
  { size: 10, direction: 'right', groups: 1, pinned: false },
  // 30-node graphs (7)
  { size: 30, direction: 'right', groups: 0, pinned: false },
  { size: 30, direction: 'down', groups: 0, pinned: false },
  { size: 30, direction: 'right', groups: 2, pinned: false },
  { size: 30, direction: 'down', groups: 2, pinned: false },
  { size: 30, direction: 'right', groups: 3, pinned: true },
  { size: 30, direction: 'down', groups: 3, pinned: true },
  { size: 30, direction: 'right', groups: 1, pinned: false },
  // 100-node graphs (6)
  { size: 100, direction: 'right', groups: 0, pinned: false },
  { size: 100, direction: 'down', groups: 0, pinned: false },
  { size: 100, direction: 'right', groups: 2, pinned: false },
  { size: 100, direction: 'down', groups: 3, pinned: false },
  { size: 100, direction: 'right', groups: 3, pinned: true },
  { size: 100, direction: 'down', groups: 2, pinned: true },
];

function generateSyntheticCorpus(seed: number, theme: Theme): CorpusEntry[] {
  const rand = mulberry32(seed);
  const entries: CorpusEntry[] = [];

  for (let idx = 0; idx < GENERATED_SPECS.length; idx++) {
    const spec = GENERATED_SPECS[idx]!;
    const { size: nodeCount, direction, groups: groupCount, pinned } = spec;
    const density = 1.3 + rand() * 0.7; // 1.3 to 2.0 edges per node
    const totalEdges = Math.round(nodeCount * density);

    const groups: VibeGroup[] = Array.from({ length: groupCount }, (_, g) => ({
      id: `grp-${g}`,
      label: `Group ${g + 1}`,
      kind: (['boundary', 'layer', 'team'] as const)[g % 3],
    }));

    const nodes: VibeNode[] = Array.from({ length: nodeCount }, (_, i) => {
      const assignGroup = groupCount > 0 && rand() < 0.7;
      // Bias group assignment by node index slice so groups represent cohesive stages
      const groupIdx = Math.min(
        groupCount - 1,
        Math.floor(((i / nodeCount) * groupCount + rand() * 0.6) % Math.max(1, groupCount)),
      );
      return {
        id: `n${i}`,
        label: `Node ${i} ${NODE_KINDS[i % NODE_KINDS.length]!.toUpperCase()}`,
        kind: NODE_KINDS[i % NODE_KINDS.length]!,
        group: assignGroup ? `grp-${groupIdx}` : undefined,
        status: 'built',
      };
    });

    const edges: VibeEdge[] = [];
    const seen = new Set<string>();
    const addEdge = (fromIdx: number, toIdx: number, kind?: EdgeKind): boolean => {
      if (fromIdx === toIdx) return false;
      const from = `n${fromIdx}`;
      const to = `n${toIdx}`;
      const key = `${from}->${to}`;
      if (seen.has(key)) return false;
      seen.add(key);
      edges.push({
        from,
        to,
        kind: kind ?? EDGE_KINDS[edges.length % EDGE_KINDS.length]!,
        label: rand() < 0.35 ? `e${edges.length}` : undefined,
      });
      return true;
    };

    // Spanning forward chain to guarantee connectivity
    for (let i = 0; i < nodeCount - 1; i++) {
      const jump = i + 1 < nodeCount - 1 && rand() < 0.15 ? 2 : 1;
      addEdge(i, Math.min(nodeCount - 1, i + jump), 'flow');
    }

    // Add a few explicit back edges (~5% of totalEdges, at least 1)
    const targetBackEdges = Math.max(1, Math.min(4, Math.round(totalEdges * 0.04)));
    let backAdded = 0;
    let backAttempts = 0;
    while (backAdded < targetBackEdges && backAttempts < targetBackEdges * 10) {
      backAttempts++;
      const fromIdx = 2 + Math.floor(rand() * (nodeCount - 2));
      const span = 1 + Math.floor(rand() * Math.min(5, fromIdx));
      const toIdx = fromIdx - span;
      if (addEdge(fromIdx, toIdx, 'returns')) backAdded++;
    }

    // Fill remaining edges mostly forward across near layers
    let attempts = 0;
    while (edges.length < totalEdges && attempts < totalEdges * 12) {
      attempts++;
      const fromIdx = Math.floor(rand() * (nodeCount - 1));
      const maxJump = Math.max(2, Math.floor(nodeCount / 4));
      const toIdx = Math.min(nodeCount - 1, fromIdx + 1 + Math.floor(rand() * maxJump));
      addEdge(fromIdx, toIdx);
    }

    let sidecar: MapLayoutSidecar | null = null;
    if (pinned) {
      const pinCount = Math.max(1, Math.round(nodeCount * 0.1));
      const cols = Math.max(2, Math.ceil(Math.sqrt(nodeCount)));
      const pinnedIndices = new Set<number>();
      while (pinnedIndices.size < pinCount) {
        pinnedIndices.add(Math.floor(rand() * nodeCount));
      }
      const sideNodes: MapLayoutSidecar['nodes'] = {};
      for (const ni of pinnedIndices) {
        const col = ni % cols;
        const row = Math.floor(ni / cols);
        const jitterX = Math.round((rand() - 0.5) * 80);
        const jitterY = Math.round((rand() - 0.5) * 60);
        const x = Math.max(40, (direction === 'right' ? col : row) * 210 + 40 + jitterX);
        const y = Math.max(40, (direction === 'right' ? row : col) * 110 + 40 + jitterY);
        sideNodes[`n${ni}`] = { x, y, w: 140, h: 56, pinned: true };
      }
      sidecar = {
        schema: 1,
        map: `gen-${idx + 1}`,
        nodes: sideNodes,
      };
    }

    const tag = `gen-${String(idx + 1).padStart(2, '0')}-n${nodeCount}-${direction}-g${groupCount}${pinned ? '-pin' : ''}`;
    entries.push({
      id: tag,
      map: {
        schema: 1,
        title: tag,
        type: 'graph',
        level: 'detail',
        direction,
        nodes,
        edges,
        groups: groups.length ? groups : undefined,
      },
      theme,
      sidecar,
    });
  }

  return entries;
}

function loadCorpus(): CorpusEntry[] {
  const entries: CorpusEntry[] = [];
  const rootDir = process.cwd();

  // 1. how-vibemap-works
  try {
    const project = loadProject(rootDir);
    const loaded = loadMap(project, 'how-vibemap-works/vibemap-legacy');
    if (loaded.map.type === 'graph') {
      entries.push({
        id: 'how-vibemap-works',
        map: loaded.map,
        theme: project.theme,
      });
    }
  } catch (err) {
    console.warn(`Warning: could not load how-vibemap-works map: ${(err as Error).message}`);
  }

  // 2. fixtures/ts-web
  const tsWebRoot = path.join(rootDir, 'fixtures', 'ts-web');
  if (fs.existsSync(tsWebRoot)) {
    const project = loadProject(tsWebRoot);
    for (const id of listMapIds(project)) {
      const loaded = loadMap(project, id);
      if (loaded.map.type !== 'graph') continue;
      entries.push({
        id: `ts-web/${id}`,
        map: loaded.map,
        theme: project.theme,
      });
    }
  }

  // 3. 20 seeded synthetic graphs
  entries.push(...generateSyntheticCorpus(BENCH_SEED, defaultTheme()));
  return entries;
}

function formatTable(rows: BenchRow[]): string {
  const headers = [
    'map',
    'n',
    'e',
    'g',
    'dir',
    'pin',
    'nodeOvl',
    'grpOvl',
    'contain',
    'edgeNode',
    'edgeX',
    'edgeGrp',
    'grpLbl',
    'lblOvl',
    'back',
    'bends',
    'edgeLen',
    'aspect',
    'ms',
    'score',
  ];

  const data = rows.map((r) => [
    r.id,
    String(r.nodes),
    String(r.edges),
    String(r.groups),
    r.direction,
    String(r.pinned),
    String(r.quality.nodeOverlaps),
    String(r.quality.groupOverlaps),
    String(r.quality.groupContainmentViolations),
    String(r.quality.edgeNodeCrossings),
    String(r.quality.edgeCrossings),
    String(r.quality.edgeGroupCrossings),
    String(r.quality.groupLabelOverlaps),
    String(r.quality.labelOverlaps),
    String(r.backEdges),
    String(r.quality.bends),
    r.totalEdgeLength.toFixed(1),
    flowAspect(r.direction, r.width, r.height).toFixed(2),
    r.ms.toFixed(1),
    r.score.toFixed(2),
  ]);

  const widths = headers.map((h, i) =>
    Math.max(h.length, ...data.map((row) => row[i]!.length)),
  );

  const fmtRow = (cols: string[]) =>
    `| ${cols.map((c, i) => (i === 0 || i === 4 ? c.padEnd(widths[i]!) : c.padStart(widths[i]!))).join(' | ')} |`;

  const sep = `| ${widths.map((w) => '-'.repeat(w)).join(' | ')} |`;
  return [fmtRow(headers), sep, ...data.map(fmtRow)].join('\n');
}

function formatCompareTable(rows: BenchRow[], baselineById: Map<string, BenchRow>): string {
  const headers = ['map', 'back', 'edgeX', 'edgeGrp', 'grpLbl', 'bends', 'edgeLen', 'flowAspect', 'ms', 'score'];
  const pair = (a: string, b: string) => `${a} -> ${b}`;

  const data = rows.map((r) => {
    const b = baselineById.get(r.id);
    if (!b) {
      return [
        r.id,
        String(r.backEdges),
        String(r.quality.edgeCrossings),
        String(r.quality.edgeGroupCrossings),
        String(r.quality.groupLabelOverlaps),
        String(r.quality.bends),
        r.totalEdgeLength.toFixed(1),
        flowAspect(r.direction, r.width, r.height).toFixed(2),
        r.ms.toFixed(1),
        r.score.toFixed(2),
      ];
    }
    return [
      r.id,
      pair(String(b.backEdges), String(r.backEdges)),
      pair(String(b.quality.edgeCrossings), String(r.quality.edgeCrossings)),
      pair(String(b.quality.edgeGroupCrossings), String(r.quality.edgeGroupCrossings)),
      pair(String(b.quality.groupLabelOverlaps), String(r.quality.groupLabelOverlaps)),
      pair(String(b.quality.bends), String(r.quality.bends)),
      pair(b.totalEdgeLength.toFixed(1), r.totalEdgeLength.toFixed(1)),
      pair(
        flowAspect(b.direction, b.width, b.height).toFixed(2),
        flowAspect(r.direction, r.width, r.height).toFixed(2),
      ),
      pair(b.ms.toFixed(1), r.ms.toFixed(1)),
      pair(b.score.toFixed(2), r.score.toFixed(2)),
    ];
  });

  const sumOf = (list: BenchRow[]) => ({
    back: list.reduce((s, x) => s + x.backEdges, 0),
    edgeX: list.reduce((s, x) => s + x.quality.edgeCrossings, 0),
    edgeGrp: list.reduce((s, x) => s + x.quality.edgeGroupCrossings, 0),
    grpLbl: list.reduce((s, x) => s + x.quality.groupLabelOverlaps, 0),
    bends: list.reduce((s, x) => s + x.quality.bends, 0),
    edgeLen: round(list.reduce((s, x) => s + x.totalEdgeLength, 0), 1),
    ms: round(list.reduce((s, x) => s + x.ms, 0), 1),
    score: round(list.reduce((s, x) => s + x.score, 0), 2),
  });

  const curSum = sumOf(rows);
  const baseRows = rows.map((r) => baselineById.get(r.id)).filter((b): b is BenchRow => !!b);
  if (baseRows.length === rows.length && rows.length > 0) {
    const baseSum = sumOf(baseRows);
    data.push([
      'TOTAL',
      pair(String(baseSum.back), String(curSum.back)),
      pair(String(baseSum.edgeX), String(curSum.edgeX)),
      pair(String(baseSum.edgeGrp), String(curSum.edgeGrp)),
      pair(String(baseSum.grpLbl), String(curSum.grpLbl)),
      pair(String(baseSum.bends), String(curSum.bends)),
      pair(baseSum.edgeLen.toFixed(1), curSum.edgeLen.toFixed(1)),
      '-',
      pair(baseSum.ms.toFixed(1), curSum.ms.toFixed(1)),
      pair(baseSum.score.toFixed(2), curSum.score.toFixed(2)),
    ]);
  }

  const widths = headers.map((h, i) => Math.max(h.length, ...data.map((row) => row[i]!.length)));
  const fmtRow = (cols: string[]) =>
    `| ${cols.map((c, i) => (i === 0 ? c.padEnd(widths[i]!) : c.padStart(widths[i]!))).join(' | ')} |`;
  const sep = `| ${widths.map((w) => '-'.repeat(w)).join(' | ')} |`;
  return [fmtRow(headers), sep, ...data.map(fmtRow)].join('\n');
}

function formatElkTable(rows: BenchRow[]): string {
  const headers = [
    'map',
    'legEdgeX',
    'elkEdgeX',
    'legEdgeGrp',
    'elkEdgeGrp',
    'legGrpLbl',
    'elkGrpLbl',
    'legMs',
    'elkMs',
  ];
  const data = rows.map((r) => [
    r.id,
    String(r.quality.edgeCrossings),
    r.elk ? String(r.elk.edgeX) : 'err',
    String(r.quality.edgeGroupCrossings),
    r.elk ? String(r.elk.edgeGrp) : 'err',
    String(r.quality.groupLabelOverlaps),
    r.elk ? String(r.elk.grpLbl) : 'err',
    r.ms.toFixed(1),
    r.elk ? r.elk.ms.toFixed(1) : 'err',
  ]);
  const okRows = rows.filter((r) => r.elk != null);
  const errCount = rows.length - okRows.length;
  data.push([
    `TOTAL (${okRows.length} ok, ${errCount} err)`,
    String(rows.reduce((s, r) => s + r.quality.edgeCrossings, 0)),
    String(okRows.reduce((s, r) => s + r.elk!.edgeX, 0)),
    String(rows.reduce((s, r) => s + r.quality.edgeGroupCrossings, 0)),
    String(okRows.reduce((s, r) => s + r.elk!.edgeGrp, 0)),
    String(rows.reduce((s, r) => s + r.quality.groupLabelOverlaps, 0)),
    String(okRows.reduce((s, r) => s + r.elk!.grpLbl, 0)),
    rows.reduce((s, r) => s + r.ms, 0).toFixed(1),
    okRows.reduce((s, r) => s + r.elk!.ms, 0).toFixed(1),
  ]);
  const widths = headers.map((h, i) => Math.max(h.length, ...data.map((row) => row[i]!.length)));
  const fmtRow = (cols: string[]) =>
    `| ${cols.map((c, i) => (i === 0 ? c.padEnd(widths[i]!) : c.padStart(widths[i]!))).join(' | ')} |`;
  const sep = `| ${widths.map((w) => '-'.repeat(w)).join(' | ')} |`;
  return [fmtRow(headers), sep, ...data.map(fmtRow)].join('\n');
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** One warm-up run, then five timed runs; returns the median milliseconds. */
const TIMED_RUNS = 5;

function percentile95(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.ceil(0.95 * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(sorted.length - 1, idx))]!;
}

async function main(): Promise<void> {
  const corpus = loadCorpus();
  const rows: BenchRow[] = [];
  const wrappedMaps: string[] = [];

  for (const entry of corpus) {
    // Warm-up run (JIT, font metrics, caches), then median of timed runs.
    let layout = layoutMap(entry.map, entry.theme, { sidecar: entry.sidecar ?? null });
    const samples: number[] = [];
    for (let i = 0; i < TIMED_RUNS; i++) {
      const t0 = performance.now();
      layout = layoutMap(entry.map, entry.theme, { sidecar: entry.sidecar ?? null });
      samples.push(performance.now() - t0);
    }
    const ms = median(samples);

    if (layout.type !== 'graph') continue;
    if (didWrapSuperRows(entry, layout)) wrappedMaps.push(entry.id);

    const quality = layoutQuality(layout, entry.theme);
    const backEdges = countBackEdges(layout);
    const totalEdgeLength = computeTotalEdgeLength(layout);
    const area = layout.width * layout.height;
    const score = layoutScore(quality, backEdges, area);

    let elk: ElkBenchMetrics | null = null;
    try {
      const te0 = performance.now();
      const elkLayout = await layoutMapAsync(entry.map, entry.theme, {
        engine: 'elk',
        sidecar: entry.sidecar ?? null,
      });
      const elkMs = performance.now() - te0;
      if (elkLayout.type === 'graph') {
        const eq = layoutQuality(elkLayout, entry.theme);
        elk = {
          edgeX: eq.edgeCrossings,
          edgeGrp: eq.edgeGroupCrossings,
          grpLbl: eq.groupLabelOverlaps,
          ms: round(elkMs, 2),
        };
      }
    } catch {
      elk = null;
    }

    rows.push({
      id: entry.id,
      nodes: layout.nodes.length,
      edges: layout.edges.length,
      groups: layout.groups.length,
      direction: layout.direction,
      pinned: layout.nodes.filter((n) => n.pinned).length,
      width: layout.width,
      height: layout.height,
      area,
      ms: round(ms, 2),
      backEdges,
      totalEdgeLength,
      score: round(score, 2),
      quality,
      elk,
    });
  }

  const totalScore = round(rows.reduce((sum, r) => sum + r.score, 0), 2);
  const totalMs = round(rows.reduce((sum, r) => sum + r.ms, 0), 2);
  const totals = {
    nodeOverlaps: rows.reduce((s, r) => s + r.quality.nodeOverlaps, 0),
    groupOverlaps: rows.reduce((s, r) => s + r.quality.groupOverlaps, 0),
    groupContainmentViolations: rows.reduce((s, r) => s + r.quality.groupContainmentViolations, 0),
    edgeNodeCrossings: rows.reduce((s, r) => s + r.quality.edgeNodeCrossings, 0),
    edgeCrossings: rows.reduce((s, r) => s + r.quality.edgeCrossings, 0),
    edgeGroupCrossings: rows.reduce((s, r) => s + r.quality.edgeGroupCrossings, 0),
    groupLabelOverlaps: rows.reduce((s, r) => s + r.quality.groupLabelOverlaps, 0),
    labelOverlaps: rows.reduce((s, r) => s + r.quality.labelOverlaps, 0),
    backEdges: rows.reduce((s, r) => s + r.backEdges, 0),
    bends: rows.reduce((s, r) => s + r.quality.bends, 0),
    totalEdgeLength: round(rows.reduce((s, r) => s + r.totalEdgeLength, 0), 1),
  };

  const report: BenchReport = {
    seed: BENCH_SEED,
    totalScore,
    totalMs,
    totals,
    maps: rows,
  };

  const baselinePath = path.join(process.cwd(), 'bench-baseline.json');
  const phase2Path = path.join(process.cwd(), 'bench-phase2.json');
  const updateBaseline = process.argv.includes('--update-baseline') || !fs.existsSync(baselinePath);
  const outIdx = process.argv.indexOf('--out');
  const outFile = outIdx >= 0 && process.argv[outIdx + 1] ? path.resolve(process.argv[outIdx + 1]!) : null;
  const cmpIdx = process.argv.indexOf('--compare');
  const compareFile =
    cmpIdx >= 0 && process.argv[cmpIdx + 1]
      ? path.resolve(process.argv[cmpIdx + 1]!)
      : fs.existsSync(phase2Path) && outFile !== phase2Path
        ? phase2Path
        : baselinePath;

  if (outFile) {
    fs.writeFileSync(outFile, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(`Wrote results to ${outFile}`);
  }
  const aspectNote =
    'Aspect note: direction-aware (width/height for right/left; height/width for down/up). Flags: right/left >3.0 (too wide) or <0.4; down/up >3.0 (too narrow).';
  if (updateBaseline) {
    console.log(formatTable(rows));
    console.log('');
    console.log(aspectNote);
    console.log(`Maps: ${rows.length} | Total time: ${totalMs.toFixed(1)} ms | Total score: ${totalScore.toFixed(2)}`);
    console.log(
      `Totals: nodeOvl=${totals.nodeOverlaps} grpOvl=${totals.groupOverlaps} contain=${totals.groupContainmentViolations} edgeNode=${totals.edgeNodeCrossings} edgeX=${totals.edgeCrossings} edgeGrp=${totals.edgeGroupCrossings} grpLbl=${totals.groupLabelOverlaps} lblOvl=${totals.labelOverlaps} back=${totals.backEdges} bends=${totals.bends} edgeLen=${totals.totalEdgeLength.toFixed(1)}`,
    );
    fs.writeFileSync(baselinePath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(`Wrote baseline to ${baselinePath}`);
  } else {
    const compare = JSON.parse(fs.readFileSync(compareFile, 'utf8')) as BenchReport;
    const compareById = new Map(compare.maps.map((m) => [m.id, m] as const));
    const unpinned = rows.filter((r) => r.pinned === 0);
    const pinned = rows.filter((r) => r.pinned > 0);
    const howRow = rows.find((r) => r.id === 'how-vibemap-works');

    console.log(`Comparing against: ${path.basename(compareFile)}`);
    console.log('');
    if (howRow) {
      console.log('### how-vibemap-works');
      console.log(formatCompareTable([howRow], compareById));
      console.log('');
    }
    console.log(`### Table A: Unpinned maps (${unpinned.length})`);
    console.log(formatCompareTable(unpinned, compareById));
    console.log('');
    console.log(`### Table B: Pinned maps (${pinned.length})`);
    console.log(formatCompareTable(pinned, compareById));
    console.log('');
    console.log(`### Legacy vs ELK (Unpinned maps: ${unpinned.length})`);
    console.log(formatElkTable(unpinned));
    console.log('');
    console.log(aspectNote);

    const delta = round(totalScore - compare.totalScore, 2);
    const sign = delta > 0 ? '+' : '';
    const ms100 = rows.filter((r) => r.nodes === 100).map((r) => r.ms);
    console.log(`Maps: ${rows.length} | Total time: ${compare.totalMs.toFixed(1)} -> ${totalMs.toFixed(1)} ms | 100-node p95: ${percentile95(ms100).toFixed(1)} ms`);
    console.log(`${path.basename(compareFile)} score: ${compare.totalScore.toFixed(2)} | Current score: ${totalScore.toFixed(2)} (${sign}${delta.toFixed(2)})`);
    if (fs.existsSync(baselinePath) && compareFile !== baselinePath) {
      const base = JSON.parse(fs.readFileSync(baselinePath, 'utf8')) as BenchReport;
      const baseDelta = round(totalScore - base.totalScore, 2);
      const baseSign = baseDelta > 0 ? '+' : '';
      console.log(`Phase 1 baseline score: ${base.totalScore.toFixed(2)} | Current: ${totalScore.toFixed(2)} (${baseSign}${baseDelta.toFixed(2)})`);
    }

    const regressed10: string[] = [];
    const edgeXWorse: string[] = [];
    for (const r of unpinned) {
      const b = compareById.get(r.id);
      if (!b) continue;
      if (b.score > 0) {
        const pct = ((r.score - b.score) / b.score) * 100;
        if (pct > 10) {
          regressed10.push(`- ${r.id}: score ${b.score.toFixed(2)} -> ${r.score.toFixed(2)} (+${pct.toFixed(1)}%)`);
        }
      }
      if (r.quality.edgeCrossings > b.quality.edgeCrossings) {
        edgeXWorse.push(`- ${r.id}: edgeX ${b.quality.edgeCrossings} -> ${r.quality.edgeCrossings}`);
      }
    }
    console.log(`wrapSuperRows triggered: ${wrappedMaps.length}/${rows.length}`);
    if (regressed10.length) {
      console.log(`Unpinned >10% worse (${regressed10.length}):`);
      for (const line of regressed10) console.log(line);
    } else {
      console.log('Unpinned >10% worse: none');
    }
    if (edgeXWorse.length) {
      console.log(`Unpinned edgeX increased (${edgeXWorse.length}):`);
      for (const line of edgeXWorse) console.log(line);
    } else {
      console.log('Unpinned edgeX increased: none');
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

