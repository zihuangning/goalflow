/** 将 story JSON 中的 locator 转为 Playwright Locator */

function resolveStoryLocator(page, spec) {
  if (!spec) return null;
  const root = spec.scopeCss ? page.locator(spec.scopeCss).first() : page;
  if (spec.css && spec.role) {
    return root.locator(spec.css).first().getByRole(spec.role, {
      name: spec.name,
      exact: spec.exact === true,
    }).first();
  }
  if (spec.css) return (spec.scopeCss ? root.locator(spec.css) : page.locator(spec.css)).first();
  if (spec.id) return page.locator(`#${spec.id}`).first();
  if (spec.testId) return page.getByTestId(spec.testId).first();
  if (spec.role) {
    const opts = { name: spec.name, exact: spec.exact === true };
    const base = spec.scopeCss ? page.locator(spec.scopeCss).first() : page;
    if (spec.role === 'textbox') return base.getByRole('textbox', opts).first();
    return base.getByRole(spec.role, opts).first();
  }
  if (spec.text) return page.getByText(spec.text, { exact: spec.exact === true }).first();
  return null;
}

module.exports = { resolveStoryLocator };