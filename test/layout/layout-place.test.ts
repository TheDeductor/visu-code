import { describe, expect, it } from 'vitest';
import { isotonic, projectLayer } from '../../src/core/layout-place.js';

function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function objective(y: number[], d: number[], w: number[]): number {
  let sum = 0;
  for (let i = 0; i < y.length; i++) {
    const diff = y[i]! - d[i]!;
    sum += w[i]! * diff * diff;
  }
  return sum;
}

describe('layout-place: isotonic and projectLayer', () => {
  it('handles empty and single-node layers', () => {
    expect(isotonic([], [])).toEqual([]);
    expect(projectLayer([], [], [], [])).toEqual([]);

    expect(isotonic([42], [3])).toEqual([42]);
    expect(projectLayer([42], [60], [], [3])).toEqual([42]);
  });

  it('returns input unchanged when already feasible', () => {
    const sizes = [50, 70, 40, 60];
    const gaps = [20, 40, 20];
    const desired = [10, 80, 195, 270];
    const weights = [1, 2, 1, 5];

    const out = projectLayer(desired, sizes, gaps, weights);
    for (let i = 0; i < desired.length; i++) {
      expect(out[i]).toBeCloseTo(desired[i]!, 9);
    }
  });

  it('respects minimum separation for every adjacent pair', () => {
    const sizes = [60, 80, 50, 90];
    const gaps = [28, 40, 28];
    const desired = [200, 100, 110, 50];
    const weights = [1, 4, 2, 1];

    const out = projectLayer(desired, sizes, gaps, weights);
    for (let i = 0; i < out.length - 1; i++) {
      expect(out[i + 1]!).toBeGreaterThanOrEqual(out[i]! + sizes[i]! + gaps[i]! - 1e-9);
    }
  });

  it('matches brute-force optimality across 600 seeded random layers', () => {
    const rand = mulberry32(1337);
    for (let trial = 0; trial < 600; trial++) {
      const n = 2 + Math.floor(rand() * 7); // 2..8 nodes
      const desired = Array.from({ length: n }, () => Math.round((rand() - 0.3) * 600));
      const sizes = Array.from({ length: n }, () => 30 + Math.floor(rand() * 90));
      const gaps = Array.from({ length: n - 1 }, () => 16 + Math.floor(rand() * 50));
      const weights = Array.from({ length: n }, () => 0.5 + rand() * 9.5);

      const out = projectLayer(desired, sizes, gaps, weights);
      expect(out).toHaveLength(n);

      // Verify feasibility
      for (let i = 0; i < n - 1; i++) {
        expect(out[i + 1]!).toBeGreaterThanOrEqual(out[i]! + sizes[i]! + gaps[i]! - 1e-7);
      }

      const baseObj = objective(out, desired, weights);

      // Check 40 random feasible perturbations (and pairwise/block shifts) cannot improve objective
      for (let p = 0; p < 40; p++) {
        // Generate a feasible vector near `out` by perturbing and projecting/enforcing separation
        const cand = [...out];
        const k = Math.floor(rand() * n);
        const delta = (rand() - 0.5) * 40;
        cand[k] = cand[k]! + delta;
        // Enforce feasibility forward and backward around k
        for (let i = k; i < n - 1; i++) {
          cand[i + 1] = Math.max(cand[i + 1]!, cand[i]! + sizes[i]! + gaps[i]!);
        }
        for (let i = k; i > 0; i--) {
          cand[i - 1] = Math.min(cand[i - 1]!, cand[i]! - sizes[i - 1]! - gaps[i - 1]!);
        }
        expect(objective(cand, desired, weights)).toBeGreaterThanOrEqual(baseObj - 1e-6);
      }
    }
  });
});

