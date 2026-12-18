import type { Page } from 'playwright';

/**
 * Static accessibility checks run in the browser on a rendered panel page (K-148). No extra dependency: these are
 * the WCAG 2.1 A/AA rules the panel can break by mistake (names, labels, ids, headings, landmarks, focus order).
 * Returns human-readable problems; an empty list means the page passed.
 */
export async function auditPage(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = [];
    const visible = (el: Element) => {
      const r = (el as HTMLElement).getBoundingClientRect();
      const s = getComputedStyle(el);
      return s.visibility !== 'hidden' && s.display !== 'none' && (r.width > 0 || r.height > 0) && !el.closest('[hidden], details:not([open]) > :not(summary)');
    };
    const desc = (el: Element) => `<${el.tagName.toLowerCase()}${el.id ? ` id="${el.id}"` : ''}>${(el.textContent ?? '').trim().slice(0, 40)}`;
    const refsOk = (el: Element, attr: string) => (el.getAttribute(attr) ?? '').split(/\s+/).filter(Boolean).every((id) => document.getElementById(id));
    const accName = (el: Element): string => {
      const label = el.getAttribute('aria-label');
      if (label?.trim()) return label.trim();
      const by = el.getAttribute('aria-labelledby');
      if (by) return by.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim();
      if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) {
        return [...(el.labels ?? [])].map((l) => l.textContent ?? '').join(' ').trim() || el.getAttribute('title') || '';
      }
      const img = el.querySelector('img[alt]');
      return ((el.textContent ?? '').trim() || img?.getAttribute('alt') || el.getAttribute('title') || '').trim();
    };

    if (document.documentElement.lang !== 'tr') problems.push('html lang is not "tr"');
    if (!document.title.trim()) problems.push('empty <title>');
    const h1 = [...document.querySelectorAll('h1')].filter(visible);
    if (h1.length !== 1) problems.push(`expected one visible h1, found ${h1.length}`);
    if (document.querySelectorAll('main').length !== 1) problems.push('expected exactly one <main>');

    // Heading levels never skip downwards by more than one (h2 → h4).
    let last = 0;
    for (const h of document.querySelectorAll('main h1, main h2, main h3, main h4, main h5, main h6')) {
      if (!visible(h)) continue;
      const level = Number(h.tagName[1]);
      if (last && level > last + 1) problems.push(`heading jumps from h${last} to h${level}: ${desc(h)}`);
      last = level;
    }

    const ids = new Map<string, number>();
    for (const el of document.querySelectorAll('[id]')) ids.set(el.id, (ids.get(el.id) ?? 0) + 1);
    for (const [id, n] of ids) if (n > 1) problems.push(`duplicate id "${id}" (${n}×)`);

    for (const el of document.querySelectorAll('input:not([type=hidden]), select, textarea')) {
      if (!visible(el)) continue;
      if (!accName(el)) problems.push(`form control without a label: ${desc(el)}`);
    }
    for (const el of document.querySelectorAll('button, a[href], [role=button], summary')) {
      if (!visible(el)) continue;
      if (!accName(el)) problems.push(`control without an accessible name: ${desc(el)}`);
    }
    for (const el of document.querySelectorAll('img')) if (!el.hasAttribute('alt')) problems.push(`img without alt: ${el.getAttribute('src')?.slice(0, 40)}`);
    for (const el of document.querySelectorAll('[aria-describedby]')) if (!refsOk(el, 'aria-describedby')) problems.push(`aria-describedby points to a missing id: ${desc(el)}`);
    for (const el of document.querySelectorAll('[aria-labelledby]')) if (!refsOk(el, 'aria-labelledby')) problems.push(`aria-labelledby points to a missing id: ${desc(el)}`);
    for (const el of document.querySelectorAll('[tabindex]')) if (Number(el.getAttribute('tabindex')) > 0) problems.push(`positive tabindex: ${desc(el)}`);
    for (const el of document.querySelectorAll('label[for]')) if (!document.getElementById(el.getAttribute('for')!)) problems.push(`label for a missing control: ${desc(el)}`);
    for (const el of document.querySelectorAll('table')) {
      if (visible(el) && !el.querySelector('th')) problems.push(`table without header cells: ${desc(el)}`);
    }
    // Interactive elements must not be nested (a button inside a link confuses screen readers and keyboards).
    for (const el of document.querySelectorAll('a button, button a, button button, a a')) problems.push(`nested interactive element: ${desc(el)}`);
    // Touch target (CLAUDE.md §9): buttons at least 44px high (inline text links are exempt).
    for (const el of document.querySelectorAll('button')) {
      if (!visible(el)) continue;
      const h = el.getBoundingClientRect().height;
      if (h < 44) problems.push(`button shorter than 44px (${Math.round(h)}px): ${desc(el)}`);
    }
    return problems;
  });
}

/** Tabs through the page and returns how many stops had no visible focus indicator (outline or box-shadow). */
export async function focusWithoutIndicator(page: Page, stops = 25): Promise<string[]> {
  const bad: string[] = [];
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let i = 0; i < stops; i += 1) {
    await page.keyboard.press('Tab');
    const r = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const ok = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || (s.boxShadow && s.boxShadow !== 'none');
      return ok ? '' : `<${el.tagName.toLowerCase()}${el.getAttribute('type') ? ` type=${el.getAttribute('type')}` : ''}${el.id ? ` #${el.id}` : ''}>${(el.textContent ?? el.getAttribute('aria-label') ?? '').trim().slice(0, 30)}`;
    });
    if (r) bad.push(r);
  }
  return bad;
}
