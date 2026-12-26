// Playwright probe for a control with different renderings at different widths.
export async function probeResponsiveControl(page, {variants, focusAction, height = 750}) {
  const results = [];
  for (const {name, width, target, requiredText, readText} of variants) {
    await page.setViewportSize({width, height});
    const visible = target.filter({visible: true});
    // Wait for the responsive rendering; the viewport change may be handled asynchronously.
    await visible.first().waitFor({state: 'visible'});
    const count = await visible.count();
    if (count !== 1) {
      results.push({name, width, count, failures: ['ambiguous-visible-target']});
      continue;
    }
    await focusAction.click();
    const focused = await visible.evaluate(el => el === el.ownerDocument.activeElement ||
      el.contains(el.ownerDocument.activeElement));
    const text = await (readText ? readText(visible) : visible.innerText());
    const failures = [];
    if (!focused) failures.push('focus-not-restored');
    if (requiredText !== undefined && !text.includes(requiredText)) failures.push('missing-status');
    results.push({name, width, count, focused, text, failures});
  }
  return results;
}

export function selectedOptionText(locator) {
  return locator.evaluate(el => {
    if (el.tagName !== 'SELECT') throw new TypeError('Expected a native select');
    return Array.from(el.selectedOptions, option => option.label).join(' ');
  });
}
