import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Project } from '../src/core/project.js';
import { staticExport } from '../src/core/static-export.js';
import { makeLoginMap, makeProject } from './helpers.js';

/**
 * Static export parity.
 *
 * The viewer is interactive; the export is one folder that a reader, a print
 * job or a git host can open with no JavaScript. So every fact that matters
 * must be present without a click: each map title, each node label, and one
 * rendered image per map.
 *
 * This is the test that keeps a future fold, tab or hover-only detail from
 * quietly disappearing from the export.
 */

let cleanup: (() => void) | undefined;
let project: Project;
let outDir: string;
let html: string;
let data: {
  maps: Array<{ id: string; map: { title: string; type: string; nodes?: Array<{ label: string }> } }>;
};

beforeAll(async () => {
  const made = await makeProject();
  cleanup = made.cleanup;
  project = made.project;
  await makeLoginMap(project);
  outDir = path.join(project.root, 'site');
  await staticExport(project, outDir);
  html = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
  data = JSON.parse(fs.readFileSync(path.join(outDir, 'data.json'), 'utf8'));
}, 60_000);

afterAll(() => cleanup?.());

describe('static export parity', () => {
  it('is a standalone document with the project language', () => {
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<html lang="en">');
  });

  it('carries every map title', () => {
    expect(data.maps.length).toBeGreaterThan(0);
    for (const entry of data.maps) {
      expect(html, entry.id).toContain(entry.map.title);
    }
  });

  it('carries every node label outside an image', () => {
    for (const entry of data.maps) {
      for (const node of entry.map.nodes ?? []) {
        expect(html, `${entry.id}#${node.label}`).toContain(node.label);
      }
    }
  });

  it('writes one non-trivial svg per map and links it', () => {
    for (const entry of data.maps) {
      const slug = `${entry.id.replace(/[^a-z0-9-]+/gi, '-').replace(/^-+|-+$/g, '')}.svg`;
      const file = path.join(outDir, 'maps', slug);
      expect(fs.existsSync(file), file).toBe(true);
      expect(fs.statSync(file).size, file).toBeGreaterThan(500);
      expect(html).toContain(`maps/${slug}`);
    }
  });

  it('refuses to export into the project root', async () => {
    await expect(staticExport(project, project.root)).rejects.toThrow(/Refusing to export/);
  });
});
