# Responsive Control Contract

Catch UI behavior that disappears when CSS or JavaScript swaps one control for another. For each viewport, exercise the same real focus-return action and check that the currently visible control still exposes required status text. This checks behavior, not just whether two snapshots look alike.

Copy `contract.mjs` into a Playwright test project. For each variant, pass a Playwright locator for the active radio, native select or custom control. Provide the same user-facing action at every width. It should actually request focus on the control, e.g. a reset button. In a fixture the button may be a dedicated focus trigger.

```js
import { expect, test } from '@playwright/test';
import { probeResponsiveControl, selectedOptionText } from './contract.mjs';

test('layer warning stays available on both sides of the breakpoint', async ({ page }) => {
  await page.goto('/layers');
  const observations = await probeResponsiveControl(page, {
    focusAction: page.getByRole('button', { name: 'Reset layer' }),
    variants: [
      { name: 'wide', width: 1000, target: page.getByRole('radio', { name: /Terrain/ }),
        requiredText: 'Warning' },
      { name: 'narrow', width: 390, target: page.getByRole('combobox', { name: 'Layer' }),
        requiredText: 'Warning', readText: selectedOptionText },
    ],
  });
  expect(observations.flatMap(row => row.failures), JSON.stringify(observations)).toEqual([]);
});
```

The target must become visible before Playwright's timeout. A missing target is a Playwright timeout; ambiguous visible matches, lost focus and missing status are separate outcomes. Supply a custom `readText` when the status is exposed through different markup. The helper changes the viewport; use it in a dedicated test. It does not claim to verify screen-reader output, access by Tab, or visual styling.

## Test the helper

Use Node.js 22 or newer, run `npm ci`, then `npx playwright install chromium` and `npm test`. To use an existing compatible Chromium executable instead, set `CHROMIUM` to its path before running the tests.

A local harness rendering the actual Cosmos `SegmentedControl` with the project's Tailwind CSS at [db6a230](https://github.com/SckyzO/cosmos/commit/db6a23035212a24b0c30b0a45f187f4a44ba7251) reproduced [Cosmos #799](https://github.com/SckyzO/cosmos/issues/799) in Chromium: at 1000 px and again after resizing back to 1000 px, focus reached the selected radio and its status text was present; at 390 px the select was visible, focus stayed on the reset button, and the selected option omitted the status. This is a regression check, not a change to Cosmos.
