import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import ts from 'typescript';
import { preview } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const fieldStates = JSON.parse(
  readFileSync(new URL('../.storybook/examples/field-states.json', import.meta.url)),
);

// Public components that opt in to the common input states exercised in Storybook.
function readFieldComponents() {
  const entries = ['core', 'editor'].map((pkg) => resolve(root, 'packages', pkg, 'src/index.ts'));
  const program = ts.createProgram(entries, {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
    paths: { '@pop-ui/foundation': [resolve(root, 'packages/foundation/src/index.ts')] },
  });
  const checker = program.getTypeChecker();
  const names = new Set();
  for (const path of entries) {
    const source = program.getSourceFile(path);
    for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(source))) {
      const name = symbol.getName();
      if (
        name.endsWith('Provider') ||
        (!/^[A-Z]/.test(name) && !['toast', 'getMarkerHTML'].includes(name))
      )
        continue;
      const [call] = checker.getTypeOfSymbolAtLocation(symbol, source).getCallSignatures();
      if (!call) continue;
      const propsSymbol = call.getParameters()[0];
      const props = propsSymbol && checker.getTypeOfSymbolAtLocation(propsSymbol, source);
      const isField = props
        ?.getProperty('description')
        ?.declarations?.some((d) =>
          d.getSourceFile().fileName.endsWith('/components/shared/field.ts'),
        );
      if (isField && fieldStates.length) names.add(name === 'getMarkerHTML' ? 'MapMarker' : name);
    }
  }
  return names;
}

async function run() {
  let server;
  let browser;
  try {
    let base = process.env.STORYBOOK_URL;
    if (!base) {
      server = await preview({
        configFile: false,
        build: { outDir: 'storybook-static' },
        preview: { host: '127.0.0.1', port: 0 },
        logLevel: 'error',
      });
      base = server.resolvedUrls.local[0];
    }
    const response = await fetch(new URL('index.json', base));
    if (!response.ok) throw new Error('Cannot read Storybook index: ' + response.status);
    const entries = Object.values((await response.json()).entries).filter(
      (entry) => entry.type === 'story',
    );
    const stories = entries.filter((entry) => entry.tags.includes('pop-ui-contract'));
    for (const entry of entries.filter((entry) =>
      ['FieldFeedback', 'ContentAtDifferentWidths'].includes(entry.exportName),
    )) {
      if (!stories.includes(entry)) throw new Error('Missing pop-ui-contract tag: ' + entry.id);
    }
    for (const name of readFieldComponents()) {
      if (
        !stories.some(
          (entry) => entry.title === 'Core/' + name && entry.tags.includes('pop-ui-field'),
        )
      )
        throw new Error('Missing field feedback story: ' + name);
    }
    if (!stories.some((entry) => entry.exportName === 'ContentAtDifferentWidths'))
      throw new Error('No width comparisons found');
    browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
    for (const width of [375, 1280]) {
      const page = await browser.newPage({
        viewport: { width, height: 860 },
        hasTouch: width === 375,
      });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      for (const { id, tags } of stories) {
        errors.length = 0;
        const url = new URL('iframe.html', base);
        url.search = new URLSearchParams({ id, viewMode: 'story' });
        await page.goto(url.href, { waitUntil: 'domcontentloaded' });
        try {
          const result = await page.waitForFunction(
            (id) => {
              const event = window.__STORYBOOK_ADDONS_CHANNEL__?.last('storyFinished')?.[0];
              return event?.storyId === id && event;
            },
            id,
            { timeout: 30000 },
          );
          if ((await result.jsonValue()).status !== 'success' || errors.length)
            throw new Error('Story failed');
          if (width === 375 && tags.includes('pop-ui-help')) {
            await page.getByRole('button', { name: '예약 정보 도움말' }).first().tap();
            await page.getByRole('tooltip').waitFor({ state: 'visible', timeout: 3000 });
          }
        } catch (error) {
          const details = await page
            .locator('body')
            .innerText({ timeout: 2000 })
            .catch(() => '');
          throw new Error(
            [id + ' @ ' + width + 'px', error.message, ...errors, details.slice(0, 900)].join('\n'),
          );
        }
        console.log('PASS ' + id + ' @ ' + width + 'px');
      }
      await page.close();
    }
  } finally {
    await browser?.close();
    await server?.close();
  }
}
run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
