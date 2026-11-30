// Captures the VisuCode viewer UI for docs/ui-tour.
// Requires a running `vibemap view` server; pass the URL as the first argument.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const url = process.argv[2];
if (!url) {
  console.error('Usage: node scripts/capture-ui-tour.mjs "http://127.0.0.1:4317/?token=..."');
  process.exit(1);
}

const outDir = path.join(process.cwd(), 'docs', 'ui-tour');
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => {
  localStorage.setItem('vibemap:tour-done', '1');
  localStorage.setItem('vibemap:theme-mode', 'light');
});
const page = await context.newPage();
const failures = [];

async function shot(name) {
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, `${name}.png`) });
  console.log('shot', name);
}

async function step(name, fn) {
  try {
    await fn();
    await shot(name);
  } catch (error) {
    failures.push(`${name}: ${error.message.split('\n')[0]}`);
    console.log('FAILED', name, error.message.split('\n')[0]);
  }
}

async function closeDialog() {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
}

await page.goto(url, { waitUntil: 'networkidle' });
await page.locator('.topbar').waitFor({ state: 'visible' });
await page.waitForTimeout(900);

await step('01-maps-overview', async () => {});
await step('02-maps-node-selected', async () => {
  await page.locator('.node-list button', { hasText: 'Viewer' }).first().click();
});
await step('03-maps-edit-mode', async () => {
  await page.getByRole('radio', { name: 'Edit' }).click();
  await page.locator('.edit-toolbar').waitFor({ state: 'visible' });
});
await step('04-add-node-modal', async () => {
  await page.locator('.edit-toolbar button', { hasText: 'Add node' }).click();
  await page.locator('.astryx-dialog[open]').waitFor({ state: 'visible' });
});
await step('05-connect-edge-modal', async () => {
  await closeDialog();
  await page.locator('.edit-toolbar button', { hasText: 'Connect' }).click();
  const nodes = page.locator('g.vm-node');
  await nodes.nth(0).click();
  await nodes.nth(1).click();
  await page.locator('.astryx-dialog[open]').waitFor({ state: 'visible' });
});
await step('06-sticky-modal', async () => {
  await closeDialog();
  await page.locator('.edit-toolbar button', { hasText: 'Add note' }).click();
  await page.locator('.astryx-dialog[open]').waitFor({ state: 'visible' });
});
await step('07-reset-layout-confirm', async () => {
  await closeDialog();
  await page.locator('.edit-toolbar button', { hasText: 'Reset layout' }).click();
  await page.locator('.astryx-dialog[open]').waitFor({ state: 'visible' });
});
await step('08-delete-node-confirm', async () => {
  await closeDialog();
  await page.locator('.node-list button', { hasText: 'Viewer' }).first().click();
  await page.waitForTimeout(400);
  await page.locator('.inspector-actions button', { hasText: 'Delete' }).click();
  await page.locator('.astryx-dialog[open]').waitFor({ state: 'visible' });
});
await closeDialog();
await page.getByRole('radio', { name: 'View' }).click();
await page.waitForTimeout(400);

await step('09-maps-sequence', async () => {
  await page.locator('[role="treeitem"]', { hasText: 'agent-workflow' }).click();
  await page.waitForTimeout(700);
});
await step('10-walkthrough', async () => {
  await page.locator('[role="treeitem"]', { hasText: 'backend-flow' }).first().click();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: /Start walkthrough/ }).click();
  await page.locator('.walkthrough').waitFor({ state: 'visible' });
});
await step('11-maps-beginner', async () => {
  await page.locator('[role="treeitem"]', { hasText: '00-overview' }).click();
  await page.waitForTimeout(700);
  await page.getByRole('switch', { name: 'Beginner' }).click();
});
await page.getByRole('switch', { name: 'Beginner' }).click();

async function openTab(label) {
  await page.locator('.topbar-tabs button', { hasText: label }).first().click();
  await page.waitForTimeout(800);
}

await step('13-changes', () => openTab('Changes'));
await step('14-timeline', () => openTab('Timeline'));
await step('15-phases', () => openTab('Phases'));
await step('16-notes', () => openTab('Notes'));
await step('17-coverage', () => openTab('Coverage'));
await step('18-notes-new-form', async () => {
  await openTab('Notes');
  await page.getByRole('button', { name: 'New note' }).click();
});

await step('19-problems-panel', async () => {
  await openTab('Maps');
  await page.locator('.status-chip').click();
  await page.getByRole('button', { name: 'View problems' }).click();
  await page.locator('.bottom-panel').waitFor({ state: 'visible' });
});
await step('20-search-palette', async () => {
  await page.locator('.bottom-head button[aria-label="Close panel"]').click();
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(600);
  await page.keyboard.type('viewer');
  await page.waitForTimeout(900);
});
await step('21-settings-modal', async () => {
  await closeDialog();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('.astryx-dialog[open]').waitFor({ state: 'visible' });
});
await step('22-shortcuts-modal', async () => {
  await closeDialog();
  await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
  await page.locator('.astryx-dialog[open]').waitFor({ state: 'visible' });
});
await step('23-new-map-modal', async () => {
  await closeDialog();
  await page.getByRole('button', { name: 'New map' }).click();
  await page.locator('.astryx-dialog[open]').waitFor({ state: 'visible' });
});
await step('24-export-menu', async () => {
  await closeDialog();
  await page.getByRole('button', { name: 'Export diagram' }).click();
  await page.locator('.popover-menu').last().waitFor({ state: 'visible' });
});
await page.keyboard.press('Escape');
try {
  const tourContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const tourPage = await tourContext.newPage();
  await tourPage.goto(url, { waitUntil: 'networkidle' });
  await tourPage.locator('.astryx-dialog[open]').waitFor({ state: 'visible', timeout: 15000 });
  await tourPage.waitForTimeout(600);
  await tourPage.screenshot({ path: path.join(outDir, '25-tour-modal.png') });
  console.log('shot 25-tour-modal');
  await tourContext.close();
} catch (error) {
  failures.push(`25-tour-modal: ${error.message.split('\n')[0]}`);
}

const mobile = await context.newPage();
await mobile.setViewportSize({ width: 390, height: 844 });
await mobile.goto(url, { waitUntil: 'networkidle' });
await mobile.waitForTimeout(1200);
await mobile.screenshot({ path: path.join(outDir, '26-mobile-maps.png') });
try {
  await mobile.getByRole('button', { name: 'Open map list' }).click();
  await mobile.waitForTimeout(600);
  await mobile.screenshot({ path: path.join(outDir, '27-mobile-drawer.png') });
} catch (error) {
  failures.push(`27-mobile-drawer: ${error.message.split('\n')[0]}`);
}

await browser.close();
console.log(failures.length ? `FAILURES:\n${failures.join('\n')}` : 'All captures succeeded.');
