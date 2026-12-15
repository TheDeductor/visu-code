import { describe, expect, it } from 'vitest';
import type { GraphMap } from '../src/core/types.js';
import { defaultTheme } from '../src/core/defaults.js';
import { NodeSchema } from '../src/core/schema.js';
import { applyOpsToContent } from '../src/core/ops.js';
import { measureNodeBox, resolveNodeVisual } from '../src/core/theme.js';
import { layoutMap } from '../src/core/layout.js';
import { renderMermaid, renderSvg } from '../src/core/render.js';

const theme = defaultTheme();

function mapWith(nodes: GraphMap['nodes']): GraphMap {
  return { schema: 1, type: 'graph', title: 'Appearance', nodes, edges: [] };
}

describe('node appearance model', () => {
  it('accepts explicit shape, colour and icon', () => {
    const parsed = NodeSchema.parse({ id: 'api', label: 'API', kind: 'api', shape: 'hexagon', color: 'rose', icon: 'globe' });
    expect(parsed.shape).toBe('hexagon');
    expect(parsed.color).toBe('rose');
    expect(parsed.icon).toBe('globe');
  });

  it('accepts icon none and rejects unknown style values', () => {
    expect(NodeSchema.parse({ id: 'api', label: 'API', kind: 'api', icon: 'none' }).icon).toBe('none');
    expect(NodeSchema.safeParse({ id: 'api', label: 'API', kind: 'api', shape: 'star' }).success).toBe(false);
    expect(NodeSchema.safeParse({ id: 'api', label: 'API', kind: 'api', color: 'pink' }).success).toBe(false);
    expect(NodeSchema.safeParse({ id: 'api', label: 'API', kind: 'api', icon: 'rocket' }).success).toBe(false);
  });

  it('derives defaults from kind and lets fields override them', () => {
    expect(resolveNodeVisual({ kind: 'database' })).toEqual({ shape: 'cylinder', color: 'teal', icon: 'database' });
    expect(resolveNodeVisual({ kind: 'queue' })).toEqual({ shape: 'parallelogram', color: 'orange', icon: 'queue' });
    expect(resolveNodeVisual({ kind: 'api', shape: 'hexagon', color: 'rose', icon: 'shield' })).toEqual({
      shape: 'hexagon',
      color: 'rose',
      icon: 'shield',
    });
    expect(resolveNodeVisual({ kind: 'api', icon: 'none' }).icon).toBeNull();
  });

  it('reserves room for an icon and for wide shapes', () => {
    const plain = measureNodeBox('Primary database', 'database', theme, 0, theme.minNodeSize.w, theme.minNodeSize.h, { icon: 'none' });
    const withIcon = measureNodeBox('Primary database', 'database', theme);
    expect(withIcon.w).toBeGreaterThan(plain.w);
    const diamond = measureNodeBox('Primary database', 'database', theme, 0, theme.minNodeSize.w, theme.minNodeSize.h, { shape: 'diamond' });
    expect(diamond.w).toBeGreaterThan(plain.w);
  });

  it('renders the accent, cylinder cap and icon in SVG', () => {
    const map = mapWith([{ id: 'db', label: 'Primary database', kind: 'database' }]);
    const svg = renderSvg(map, theme, layoutMap(map, theme));
    expect(svg).toContain('<ellipse');
    expect(svg).toContain('stroke="#2f7f74"');
    expect(svg).toContain('M4 6.5c0-1.7 3.6-3 8-3s8 1.3 8 3');
  });

  it('maps shapes and explicit colours into Mermaid', () => {
    const map = mapWith([
      { id: 'db', label: 'Primary database', kind: 'database' },
      { id: 'check', label: 'Healthy?', kind: 'decision', shape: 'hexagon', color: 'rose' },
    ]);
    const mermaid = renderMermaid(map);
    expect(mermaid).toContain('[("Primary database")]');
    expect(mermaid).toContain('{{"Healthy?"}}');
    expect(mermaid).toContain('style check fill:#fbeaf1,stroke:#a34a70');
  });

  it('clears appearance through update_node nulls', () => {
    const content = [
      'schema: 1',
      'title: Appearance',
      'type: graph',
      'nodes:',
      '  - id: api',
      '    label: API',
      '    kind: api',
      '    shape: hexagon',
      '    color: rose',
      'edges: []',
      '',
    ].join('\n');
    const result = applyOpsToContent(content, '.vibemap/maps/appearance.vmap.yaml', 'appearance', [
      { op: 'update_node', id: 'api', set: { shape: null, color: null } },
    ]);
    expect(result.content).not.toContain('shape:');
    expect(result.content).not.toContain('color:');
    const node = result.map.type === 'graph' ? result.map.nodes[0] : undefined;
    expect(node?.shape).toBeUndefined();
    expect(node?.color).toBeUndefined();
  });
});
