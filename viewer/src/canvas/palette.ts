import type { NodeColor } from '@core/types';

/**
 * Canvas palette, resolved through CSS custom properties so a single diagram
 * reads correctly in both themes. Kept separate from theme.yaml (which drives
 * CLI exports) so the viewer can stay quiet and legible.
 */

export function accentStroke(color: NodeColor): string {
  return `var(--cnv-a-${color})`;
}

export function accentFill(color: NodeColor): string {
  return `var(--cnv-a-${color}-fill)`;
}

export type EvidenceState = 'verified' | 'declared' | 'stale' | 'planned' | undefined;

export function strokeForEvidence(status: EvidenceState, planned: boolean, kind: string, baseStroke: string): { stroke: string; dash?: string; opacity: number } {
  if (status === 'stale') return { stroke: 'var(--cnv-stale)', opacity: 1 };
  if (status === 'declared') return { stroke: 'var(--cnv-declared)', dash: '4 3', opacity: 1 };
  if (planned) return { stroke: 'var(--cnv-declared)', dash: '6 4', opacity: 0.7 };
  if (kind === 'external') return { stroke: 'var(--cnv-declared)', dash: '6 4', opacity: 1 };
  return { stroke: baseStroke, opacity: 1 };
}

export function markerFill(): string {
  return 'var(--cnv-edge)';
}
