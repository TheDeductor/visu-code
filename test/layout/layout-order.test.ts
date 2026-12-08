import { describe, expect, it } from 'vitest';
import { defaultTheme } from '../../src/core/defaults.js';
import { countBilayerCrossings, layoutInternals, layoutMap } from '../../src/core/layout.js';
import type { GraphMap } from '../../src/core/types.js';

function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bruteForceBilayerCrossings(edges: Array<[number, number]>): number {
  let crossings = 0;
  for (let i = 0; i < edges.length; i++) {
    const [a1, b1] = edges[i]!;
    for (let j = i + 1; j < edges.length; j++) {
      const [a2, b2] = edges[j]!;
      if ((a1 < a2 && b1 > b2) || (a1 > a2 && b1 < b2)) crossings++;
    }
  }
  return crossings;
}

describe('Phase 4: ordering and determinism', () => {
  it('countBilayerCrossings matches brute-force pair count across 1,000 seeded random cases', () => {
    expect(countBilayerCrossings([], 0)).toBe(0);
    expect(countBilayerCrossings([[0, 1]], 3)).toBe(0);

    const rand = mulberry32(20260404);
    for (let t = 0; t < 1000; t++) {
      const sizeA = 1 + Math.floor(rand() * 18);
      const sizeB = 1 + Math.floor(rand() * 18);
      const edgeCount = Math.floor(rand() * 50);
      const edges: Array<[number, number]> = [];
      for (let e = 0; e < edgeCount; e++) {
        edges.push([Math.floor(rand() * sizeA), Math.floor(rand() * sizeB)]);
      }
      expect(countBilayerCrossings(edges, sizeB)).toBe(bruteForceBilayerCrossings(edges));
    }
  });

  it('produces byte-identical output across repeated runs and different locales', () => {
    const theme = defaultTheme();
    const map: GraphMap = {
      schema: 1,
      title: 'Locale Determinism',
      type: 'graph',
      level: 'feature',
      direction: 'right',
      groups: [
        { id: 'g-upper', label: 'Upper', kind: 'boundary' },
        { id: 'g-lower', label: 'Lower', kind: 'boundary' },
      ],
      nodes: [
        { id: 'I', label: 'I node', kind: 'service', group: 'g-upper' },
        { id: 'i', label: 'i node', kind: 'service', group: 'g-upper' },
        { id: 'ä', label: 'ä node', kind: 'service', group: 'g-lower' },
        { id: 'a', label: 'a node', kind: 'service', group: 'g-lower' },
        { id: 'Z', label: 'Z node', kind: 'api' },
        { id: 'z', label: 'z node', kind: 'database' },
      ],
      edges: [
        { from: 'I', to: 'Z', kind: 'calls' },
        { from: 'i', to: 'Z', kind: 'calls' },
        { from: 'ä', to: 'z', kind: 'reads' },
        { from: 'a', to: 'z', kind: 'reads' },
        { from: 'Z', to: 'z', kind: 'writes' },
        { from: 'I', to: 'i', kind: 'flow' },
        { from: 'ä', to: 'a', kind: 'flow' },
      ],
    };

    const run1 = JSON.stringify(layoutMap(map, theme));
    const run2 = JSON.stringify(layoutMap(map, theme));
    expect(run1).toBe(run2);

    const origLocaleCompare = String.prototype.localeCompare;
    try {
      // Simulate locale A (e.g. case-insensitive / reversed)
      String.prototype.localeCompare = function (other: string): number {
        const s = String(this).toLowerCase();
        const o = String(other).toLowerCase();
        return s < o ? -1 : s > o ? 1 : 0;
      };
      const localeA = JSON.stringify(layoutMap(map, theme));

      // Simulate locale B (completely reversed ordering)
      String.prototype.localeCompare = function (other: string): number {
        const s = String(this);
        const o = String(other);
        return s < o ? 1 : s > o ? -1 : 0;
      };
      const localeB = JSON.stringify(layoutMap(map, theme));

      expect(localeA).toBe(run1);
      expect(localeB).toBe(run1);
    } finally {
      String.prototype.localeCompare = origLocaleCompare;
    }
  });

  it('uses cross-axis for within-layer previous-position tie-breaks', () => {
    const prev = new Map<string, { x: number; y: number }>([
      ['a', { x: 200, y: 10 }],
      ['b', { x: 100, y: 50 }],
    ]);
    // Horizontal flow (right/left): cross-axis is y -> a (y=10) before b (y=50)
    const horiz = layoutInternals.orderLayers([['b', 'a']], [], prev, true);
    expect(horiz[0]).toEqual(['a', 'b']);

    // Vertical flow (down/up): cross-axis is x -> b (x=100) before a (x=200)
    const vert = layoutInternals.orderLayers([['a', 'b']], [], prev, false);
    expect(vert[0]).toEqual(['b', 'a']);
  });
});

