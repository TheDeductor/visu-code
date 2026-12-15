import type { NodeShapeName } from './types.js';

export interface ShapeBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CylinderCap {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export type ShapeGeometry =
  | { type: 'rect'; x: number; y: number; w: number; h: number; rx: number }
  | { type: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { type: 'path'; d: string; cap?: CylinderCap };

const round = (value: number): number => Math.round(value * 100) / 100;

/**
 * One source of truth for node outlines. The viewer renders this as React SVG
 * and the exporter renders the same spec as strings, so the two cannot drift.
 */
export function shapeGeometry(shape: NodeShapeName, box: ShapeBox): ShapeGeometry {
  const { x, y, w, h } = box;
  switch (shape) {
    case 'rect':
      return { type: 'rect', x, y, w, h, rx: 0 };
    case 'pill':
      return { type: 'rect', x, y, w, h, rx: h / 2 };
    case 'ellipse':
      return { type: 'ellipse', cx: x + w / 2, cy: y + h / 2, rx: w / 2, ry: h / 2 };
    case 'diamond':
      return {
        type: 'path',
        d: `M ${x + w / 2} ${y} L ${x + w} ${y + h / 2} L ${x + w / 2} ${y + h} L ${x} ${y + h / 2} Z`,
      };
    case 'parallelogram': {
      const slant = Math.min(18, w * 0.25);
      return {
        type: 'path',
        d: `M ${x + slant} ${y} L ${x + w} ${y} L ${x + w - slant} ${y + h} L ${x} ${y + h} Z`,
      };
    }
    case 'hexagon': {
      const inset = Math.min(26, w * 0.2);
      return {
        type: 'path',
        d: `M ${x + inset} ${y} L ${x + w - inset} ${y} L ${x + w} ${y + h / 2} L ${x + w - inset} ${y + h} L ${x + inset} ${y + h} L ${x} ${y + h / 2} Z`,
      };
    }
    case 'note': {
      const fold = Math.min(16, w * 0.2, h * 0.3);
      return {
        type: 'path',
        d: `M ${x} ${y} H ${x + w - fold} L ${x + w} ${y + fold} V ${y + h} H ${x} Z`,
      };
    }
    case 'cylinder': {
      const rx = w / 2;
      const ry = Math.min(12, Math.max(6, h * 0.16));
      return {
        type: 'path',
        d: `M ${x} ${y + ry} A ${round(rx)} ${round(ry)} 0 0 1 ${x + w} ${y + ry} L ${x + w} ${y + h - ry} A ${round(rx)} ${round(ry)} 0 0 1 ${x} ${y + h - ry} Z`,
        cap: { cx: x + w / 2, cy: y + ry, rx, ry },
      };
    }
    default:
      return { type: 'rect', x, y, w, h, rx: 9 };
  }
}

/** Vertical offset so a label sits in the body of a cylinder, below the cap. */
export function shapeTextOffset(shape: NodeShapeName, box: ShapeBox): number {
  if (shape !== 'cylinder') return 0;
  return Math.min(12, Math.max(6, box.h * 0.16)) / 2;
}
