import type { NodeColor, NodeIcon, NodeIconRef, NodeKind, NodeShapeName, Theme, VibeNode } from './types.js';

export const FONT_SIZE = 13;
export const LINE_HEIGHT = 18;
export const NODE_PADDING_X = 16;
export const NODE_PADDING_Y = 13;
export const NODE_ICON_SIZE = 18;
export const NODE_ICON_GAP = 8;

export function measureText(text: string, fontSize = FONT_SIZE): number {
  // Average glyph width approximation; deliberately a little generous so labels never clip.
  return text.length * fontSize * 0.56;
}

export function wrapText(text: string, maxWidth: number, fontSize = FONT_SIZE): string[] {
  const clean = text.trim();
  if (!clean) return [''];
  const lines: string[] = [];
  for (const paragraph of clean.split('\n')) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (measureText(next, fontSize) <= maxWidth) {
        current = next;
        continue;
      }
      if (current) lines.push(current);
      if (measureText(word, fontSize) <= maxWidth) {
        current = word;
      } else {
        // Break very long words (paths, identifiers) at character boundaries.
        let chunk = '';
        for (const char of word) {
          if (measureText(chunk + char, fontSize) > maxWidth && chunk) {
            lines.push(chunk);
            chunk = char;
          } else {
            chunk += char;
          }
        }
        current = chunk;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length ? lines : [''];
}

export function labelFontSize(theme: Theme): number {
  return theme.font === 'code' ? 12 : FONT_SIZE;
}

export function labelLineHeight(theme: Theme): number {
  return theme.font === 'code' ? 17 : LINE_HEIGHT;
}

/** Kept as a public alias for code that still imports the old shape type. */
export type NodeShape = NodeShapeName;

export function shapeForKind(kind: NodeKind | string): NodeShapeName {
  switch (kind) {
    case 'database':
    case 'cache':
    case 'storage':
      return 'cylinder';
    case 'actor':
      return 'ellipse';
    case 'decision':
      return 'diamond';
    case 'queue':
      return 'parallelogram';
    case 'note':
      return 'note';
    default:
      return 'rounded';
  }
}

export function colorForKind(kind: NodeKind | string): NodeColor {
  switch (kind) {
    case 'ui':
    case 'page':
    case 'component':
      return 'blue';
    case 'api':
    case 'service':
    case 'module':
      return 'violet';
    case 'database':
    case 'cache':
      return 'teal';
    case 'storage':
      return 'green';
    case 'external':
    case 'decision':
      return 'amber';
    case 'queue':
      return 'orange';
    case 'note':
      return 'lime';
    case 'function':
    case 'file':
    case 'process':
    case 'config':
    case 'custom':
      return 'slate';
    default:
      return 'blue';
  }
}

export function iconForKind(kind: NodeKind | string): NodeIcon {
  switch (kind) {
    case 'ui':
    case 'page':
      return 'browser';
    case 'component':
      return 'card';
    case 'api':
      return 'globe';
    case 'service':
      return 'server';
    case 'module':
      return 'layers';
    case 'function':
      return 'function';
    case 'file':
      return 'file';
    case 'database':
      return 'database';
    case 'queue':
      return 'queue';
    case 'cache':
      return 'cache';
    case 'storage':
      return 'drive';
    case 'external':
      return 'cloud';
    case 'actor':
      return 'user';
    case 'decision':
      return 'branch';
    case 'process':
      return 'refresh';
    case 'config':
      return 'gear';
    case 'note':
      return 'note';
    default:
      return 'link';
  }
}

export function shapeForNode(node: Pick<VibeNode, 'kind' | 'shape'>): NodeShapeName {
  return node.shape ?? shapeForKind(node.kind);
}

export function iconForNode(node: Pick<VibeNode, 'kind' | 'icon'>): NodeIcon | null {
  if (node.icon === 'none') return null;
  return node.icon ?? iconForKind(node.kind);
}

export function iconSpaceFor(node: Pick<VibeNode, 'kind' | 'icon'>): number {
  return iconForNode(node) ? NODE_ICON_SIZE + NODE_ICON_GAP : 0;
}

export interface NodeVisual {
  shape: NodeShapeName;
  color: NodeColor;
  icon: NodeIcon | null;
}

/** The single place where shape, colour and icon defaults are decided. */
export function resolveNodeVisual(node: Pick<VibeNode, 'kind'> & Pick<Partial<VibeNode>, 'shape' | 'color' | 'icon'>): NodeVisual {
  return {
    shape: node.shape ?? shapeForKind(node.kind),
    color: node.color ?? colorForKind(node.kind),
    icon: iconForNode(node as Pick<VibeNode, 'kind' | 'icon'>),
  };
}

/**
 * Light-theme accent values used by CLI exports.
 * The viewer mirrors these in styles.css so both themes stay legible.
 */
export const ACCENT_COLORS: Record<NodeColor, { stroke: string; fill: string }> = {
  blue: { stroke: '#3b6fb6', fill: '#e8f0fb' },
  violet: { stroke: '#6b5bb5', fill: '#efecfb' },
  teal: { stroke: '#2f7f74', fill: '#e4f4f1' },
  green: { stroke: '#3f7f45', fill: '#e9f5ea' },
  lime: { stroke: '#6b7f2f', fill: '#f3f6e4' },
  amber: { stroke: '#9a6a1f', fill: '#fbf1e0' },
  orange: { stroke: '#a85c25', fill: '#fbeee2' },
  red: { stroke: '#a33b36', fill: '#fbe9e8' },
  rose: { stroke: '#a34a70', fill: '#fbeaf1' },
  slate: { stroke: '#55636f', fill: '#eef1f3' },
};

/** Extra room a shape needs so its label stays inside the outline. */
export function shapeInset(shape: NodeShapeName): { xFactor: number; xExtra: number; yExtra: number } {
  switch (shape) {
    case 'diamond':
      return { xFactor: 1.5, xExtra: 16, yExtra: 14 };
    case 'hexagon':
      return { xFactor: 1.25, xExtra: 12, yExtra: 4 };
    case 'ellipse':
      return { xFactor: 1.18, xExtra: 8, yExtra: 6 };
    case 'cylinder':
      return { xFactor: 1, xExtra: 0, yExtra: 14 };
    case 'parallelogram':
      return { xFactor: 1, xExtra: 28, yExtra: 0 };
    case 'note':
      return { xFactor: 1, xExtra: 10, yExtra: 0 };
    case 'pill':
      return { xFactor: 1, xExtra: 20, yExtra: 0 };
    default:
      return { xFactor: 1, xExtra: 0, yExtra: 0 };
  }
}

export function measureNodeBox(
  label: string,
  kind: string,
  theme: Theme,
  incidentDegree = 0,
  minW = theme.minNodeSize.w,
  minH = theme.minNodeSize.h,
  visual?: { shape?: NodeShapeName; icon?: NodeIconRef },
): { w: number; h: number; lines: string[] } {
  const fontSize = labelFontSize(theme);
  const lineHeight = labelLineHeight(theme);
  const maxText = Math.max(80, theme.maxLabelWidth - NODE_PADDING_X * 2);
  const lines = wrapText(label, maxText, fontSize);
  const textWidth = Math.max(...lines.map((line) => measureText(line, fontSize)), 0);
  const shape = visual?.shape ?? shapeForKind(kind);
  const icon = visual?.icon === 'none' ? null : (visual?.icon ?? iconForKind(kind));
  const iconSpace = icon ? NODE_ICON_SIZE + NODE_ICON_GAP : 0;

  // Ensure perimeter can fit all incident edges with >= 14px pitch
  const requiredSpan = incidentDegree > 2 ? (Math.ceil(incidentDegree / 4) + 1) * 16 + 28 : 0;
  const inset = shapeInset(shape);
  const baseW = Math.max(minW, requiredSpan, Math.ceil(textWidth + NODE_PADDING_X * 2 + iconSpace));
  const w = Math.ceil(baseW * inset.xFactor) + inset.xExtra;
  const h =
    Math.max(minH, requiredSpan, Math.ceil(lines.length * lineHeight + NODE_PADDING_Y * 2)) + inset.yExtra;
  return { w, h, lines };
}

export function fillForKind(kind: NodeKind | string, theme: Theme): string {
  const c = theme.colors;
  switch (kind) {
    case 'ui':
    case 'page':
    case 'component':
      return c.ui;
    case 'api':
    case 'service':
    case 'module':
      return c.api;
    case 'database':
    case 'cache':
    case 'storage':
      return c.database;
    case 'external':
      return c.external;
    case 'queue':
      return c.queue;
    case 'actor':
      return c.actor;
    case 'decision':
      return c.decision;
    case 'note':
      return c.note;
    default:
      return c.neutral;
  }
}

export function kindLabel(kind: NodeKind | string): string {
  const names: Record<string, string> = {
    ui: 'Screen',
    page: 'Page',
    component: 'UI component',
    api: 'Server endpoint',
    service: 'Service',
    module: 'Module',
    function: 'Function',
    file: 'File',
    database: 'Stored data',
    queue: 'Queue',
    cache: 'Cache',
    storage: 'Storage',
    external: 'Outside system',
    actor: 'Person or system',
    decision: 'Decision',
    process: 'Process',
    config: 'Configuration',
    note: 'Note',
    custom: 'Custom',
  };
  return names[kind] ?? kind;
}
