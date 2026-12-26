import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { probeResponsiveControl, selectedOptionText } from '../contract.mjs';

let browser;
before(async () => {
  browser = await chromium.launch(process.env.CHROMIUM ? {executablePath: process.env.CHROMIUM} : {});
});
after(async () => { await browser?.close(); });

async function fixture({mode, duplicate = false}) {
  const page = await browser.newPage();
  const corrected = mode === 'correct';
  await page.setContent(`
    <style>@media (width < 640px){#wide{display:none}}
    @media (width >= 640px){#narrow{display:none}}</style>
    <button id="reset">Reset focus</button>
    <button id="wide">Terrain Warning</button>
    <section id="narrow"><select aria-label="Layer">
      <option>Terrain${corrected ? ' Warning' : ''}</option>
    </select>${duplicate ? '<select aria-label="Layer"><option>Terrain</option></select>' : ''}</section>
    <script>
      document.querySelector('#reset').onclick = () => {
        const selector = ${corrected} && matchMedia('(width < 640px)').matches
          ? '#narrow select' : '#wide';
        document.querySelector(selector).focus();
      };
    </script>`);
  return page;
}

function options(page, widths) {
  return {
    focusAction: page.locator('#reset'),
    variants: widths.map(width => ({
      name: width < 640 ? 'narrow' : 'wide',
      width,
      target: width < 640 ? page.getByRole('combobox', {name: 'Layer'}) : page.locator('#wide'),
      requiredText: 'Warning',
      ...(width < 640 ? {readText: selectedOptionText} : {}),
    })),
  };
}

test('wrong focus and missing status are separately reported, including at the breakpoint', async () => {
  const page = await fixture({mode: 'broken'});
  try {
    const results = await probeResponsiveControl(page, options(page, [640, 639, 900]));
    assert.deepEqual(results.map(r=>r.failures), [[], ['focus-not-restored','missing-status'], []]);
  } finally { await page.close(); }
});

test('correct focus and status pass in both renderings', async () => {
  const page = await fixture({mode: 'correct'});
  try {
    const results = await probeResponsiveControl(page, options(page, [639, 640]));
    assert.deepEqual(results.map(r=>r.failures), [[], []]);
  } finally { await page.close(); }
});

test('multiple visible targets are not silently reduced to the first match', async () => {
  const page = await fixture({mode: 'correct', duplicate: true});
  try {
    const [result] = await probeResponsiveControl(page, options(page, [390]));
    assert.equal(result.count, 2);
    assert.deepEqual(result.failures, ['ambiguous-visible-target']);
  } finally { await page.close(); }
});
