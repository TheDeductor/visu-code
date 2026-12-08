/**
 * Coordinate assignment along the cross-axis using weighted neighbour-averaging
 * and ordered layer projection (pool-adjacent-violators isotonic regression).
 */

/** Weighted isotonic regression (PAV): non-decreasing y minimising sum_i w_i (y_i - d_i)^2. */
export function isotonic(d: number[], w: number[]): number[] {
  if (d.length === 0) return [];
  const blocks: Array<{ sum: number; weight: number; count: number }> = [];
  for (let i = 0; i < d.length; i++) {
    const wi = Math.max(1e-9, w[i] ?? 1);
    blocks.push({ sum: d[i]! * wi, weight: wi, count: 1 });
    while (blocks.length > 1) {
      const b = blocks[blocks.length - 1]!;
      const a = blocks[blocks.length - 2]!;
      if (a.sum / a.weight <= b.sum / b.weight) break;
      blocks.splice(blocks.length - 2, 2, {
        sum: a.sum + b.sum,
        weight: a.weight + b.weight,
        count: a.count + b.count,
      });
    }
  }
  const out: number[] = [];
  for (const b of blocks) {
    const val = b.sum / b.weight;
    for (let k = 0; k < b.count; k++) out.push(val);
  }
  return out;
}

/** One layer: fixed order, desired top-left positions, sizes, gaps[i] between node i and i+1. */
export function projectLayer(
  desired: number[],
  sizes: number[],
  gaps: number[],
  weights: number[],
): number[] {
  if (desired.length === 0) return [];
  if (desired.length === 1) return [desired[0]!];
  const offsets: number[] = [0];
  for (let i = 1; i < desired.length; i++) {
    offsets.push(offsets[i - 1]! + sizes[i - 1]! + gaps[i - 1]!);
  }
  const y = isotonic(
    desired.map((d, i) => d - offsets[i]!),
    weights,
  );
  return y.map((v, i) => v + offsets[i]!);
}

export interface AlignCrossAxisOptions {
  layers: string[][];
  edges: Array<{ from: string; to: string }>;
  sizes: Map<string, number>;
  initialPositions: Map<string, number>;
  getGap: (aId: string, bId: string) => number;
  isDummy?: (id: string) => boolean;
  isPinned?: (id: string) => boolean;
  passes?: number;
  normalizeToZero?: boolean;
}

/**
 * Iterated neighbour-averaging with ordered layer projection along the cross-axis.
 * Preserves within-layer ordering and stops early when max movement <= 0.5 px.
 */
export function alignCrossAxis(options: AlignCrossAxisOptions): Map<string, number> {
  const {
    layers,
    edges,
    sizes,
    initialPositions,
    getGap,
    isDummy = () => false,
    isPinned = () => false,
    passes = 8,
    normalizeToZero = true,
  } = options;

  const pos = new Map<string, number>(initialPositions);
  const layerOf = new Map<string, number>();
  for (let r = 0; r < layers.length; r++) {
    for (const id of layers[r]!) layerOf.set(id, r);
  }

  const neighbours = new Map<string, Array<{ id: string; layer: number; weight: number }>>();
  for (const id of layerOf.keys()) neighbours.set(id, []);
  for (const edge of edges) {
    if (edge.from === edge.to) continue;
    const lFrom = layerOf.get(edge.from);
    const lTo = layerOf.get(edge.to);
    if (lFrom === undefined || lTo === undefined || lFrom === lTo) continue;
    const df = isDummy(edge.from);
    const dt = isDummy(edge.to);
    const weight = df && dt ? 8 : df || dt ? 2 : 1;
    neighbours.get(edge.from)!.push({ id: edge.to, layer: lTo, weight });
    neighbours.get(edge.to)!.push({ id: edge.from, layer: lFrom, weight });
  }

  const sweepLayer = (r: number, dir: 'forward' | 'backward'): number => {
    const layer = layers[r]!;
    if (!layer.length) return 0;

    const desired: number[] = [];
    const layerSizes: number[] = [];
    const gaps: number[] = [];
    const weights: number[] = [];

    for (let i = 0; i < layer.length; i++) {
      const id = layer[i]!;
      const sz = sizes.get(id) ?? 0;
      const cur = pos.get(id) ?? 0;

      if (isPinned(id)) {
        desired.push(cur);
        weights.push(1e6);
      } else {
        let wSum = 0;
        let cSum = 0;
        for (const nb of neighbours.get(id) ?? []) {
          const match = dir === 'forward' ? nb.layer < r : nb.layer > r;
          if (!match) continue;
          const nbPos = pos.get(nb.id) ?? 0;
          const nbSz = sizes.get(nb.id) ?? 0;
          wSum += nb.weight;
          cSum += nb.weight * (nbPos + nbSz / 2);
        }
        if (wSum > 0) {
          desired.push(cSum / wSum - sz / 2);
          weights.push(wSum);
        } else {
          desired.push(cur);
          weights.push(1.0);
        }
      }

      layerSizes.push(sz);
      if (i < layer.length - 1) gaps.push(getGap(id, layer[i + 1]!));
    }

    const projected = projectLayer(desired, layerSizes, gaps, weights);
    let maxMove = 0;
    for (let i = 0; i < layer.length; i++) {
      const id = layer[i]!;
      const prev = pos.get(id) ?? 0;
      const next = projected[i]!;
      maxMove = Math.max(maxMove, Math.abs(next - prev));
      pos.set(id, next);
    }
    return maxMove;
  };

  for (let pass = 0; pass < passes; pass++) {
    let maxMove = 0;
    for (let r = 1; r < layers.length; r++) {
      maxMove = Math.max(maxMove, sweepLayer(r, 'forward'));
    }
    for (let r = layers.length - 2; r >= 0; r--) {
      maxMove = Math.max(maxMove, sweepLayer(r, 'backward'));
    }
    if (maxMove <= 0.5) break;
  }

  if (normalizeToZero && pos.size > 0) {
    let minCoord = Infinity;
    for (const v of pos.values()) {
      if (v < minCoord) minCoord = v;
    }
    if (Number.isFinite(minCoord) && minCoord !== 0) {
      for (const [id, v] of pos.entries()) pos.set(id, v - minCoord);
    }
  }

  return pos;
}

