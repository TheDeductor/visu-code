import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DIRECTIONS,
  EDGE_KINDS,
  GROUP_KINDS,
  MAP_LEVELS,
  MAP_TYPES,
  NODE_COLORS,
  NODE_ICONS,
  NODE_KINDS,
  NODE_SHAPES,
  NODE_STATUSES,
} from '../src/core/types.js';
import { defaultConfig } from '../src/core/defaults.js';
import { ID_RE } from '../src/core/schema.js';

/**
 * Docs-sync gate.
 *
 * docs/FORMAT.md is the human contract for the file format. It drifted from the
 * code four times before this test existed (caps, node kinds, statuses, group
 * kinds), so every countable claim in it is now read back from the source of
 * truth instead of being trusted.
 *
 * If this fails, fix the doc, not the test. The code is the source of truth.
 */

const docPath = path.join(process.cwd(), 'docs', 'FORMAT.md');
const doc = fs.readFileSync(docPath, 'utf8');
const lines = doc.split('\n');

function backticks(text: string): string[] {
  return [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1]!);
}

/** Lines of the bullet or paragraph starting with `prefix`, stopping at a blank line or the next bullet. */
function block(prefix: string): string {
  const start = lines.findIndex((line) => line.trimStart().startsWith(prefix));
  if (start === -1) throw new Error(`docs/FORMAT.md has no block starting with "${prefix}"`);
  const collected = [lines[start]!];
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.trim() === '' || line.trimStart().startsWith('- ')) break;
    collected.push(line);
  }
  return collected.join(' ').replace(/\s+/g, ' ');
}

/** Comma list from a block of backticked names. */
function namesFrom(prefix: string): string[] {
  return backticks(block(prefix));
}

/** The commented value list on the first line starting with `prefix`, for example `# graph | sequence | erd | mermaid`. */
function commentList(prefix: string): string[] {
  const line = lines.find((candidate) => candidate.trimStart().startsWith(prefix));
  if (!line) throw new Error(`docs/FORMAT.md has no line starting with "${prefix}"`);
  const hash = line.indexOf('#');
  if (hash === -1) throw new Error(`Line "${prefix}" has no commented value list`);
  return line
    .slice(hash + 1)
    .replace(/\(.*?\)/g, '')
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean);
}

describe('docs/FORMAT.md matches the code', () => {
  it('lists every node kind, in code order', () => {
    expect(namesFrom('- Node kinds:')).toEqual([...NODE_KINDS]);
  });

  it('lists every status', () => {
    expect(namesFrom('- Statuses:')).toEqual([...NODE_STATUSES]);
  });

  it('lists every node shape, in code order', () => {
    expect(namesFrom('- Shapes:')).toEqual([...NODE_SHAPES]);
  });

  it('lists every node colour, in code order', () => {
    expect(namesFrom('- Colours:')).toEqual([...NODE_COLORS]);
  });

  it('lists every node icon, in code order', () => {
    expect(namesFrom('- Icons:')).toEqual([...NODE_ICONS]);
  });

  it('lists every edge kind', () => {
    expect(namesFrom('Edge kinds:')).toEqual([...EDGE_KINDS]);
  });

  it('lists every group kind', () => {
    expect(namesFrom('- Group kinds:')).toEqual([...GROUP_KINDS]);
  });

  it('lists every map type', () => {
    expect(commentList('type:')).toEqual([...MAP_TYPES]);
  });

  it('lists every level and direction', () => {
    expect(commentList('level:')).toEqual([...MAP_LEVELS]);
    expect(commentList('direction:')).toEqual([...DIRECTIONS]);
  });

  it('states the id rule the validator uses', () => {
    expect(backticks(block('- `id` matches'))).toContain(ID_RE.source);
  });

  it('lists every ERD cardinality', () => {
    expect(namesFrom('- Cardinalities:')).toEqual(['1..1', '1..n', 'n..1', 'n..n']);
  });

  it('states the real level caps and edge ratio', () => {
    const config = defaultConfig();
    const text = block('`level` drives caps:');
    for (const level of MAP_LEVELS) {
      const caps = config.limits.nodeCaps[level];
      expect(text, `${level} caps`).toContain(`${level} ${caps.soft} soft / ${caps.hard} hard`);
    }
    expect(text, 'hard node limit').toContain(`above ${config.limits.hardMaxNodes} nodes`);
    expect(text, 'edge ratio').toContain(`max ${config.limits.maxEdgeRatio} edges per node`);
  });

  it('would catch a planted drift', () => {
    const planted = namesFrom('- Node kinds:').map((kind) => (kind === 'custom' ? 'data' : kind));
    expect(planted).not.toEqual([...NODE_KINDS]);
  });
});
