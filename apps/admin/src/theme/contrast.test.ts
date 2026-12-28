/**
 * Guards the panel's colour tokens (src/app/globals.css) the same way ThemeContrastTest guards the
 * mobile theme: every text/background pair the UI uses must meet WCAG AA in light AND dark mode
 * (CLAUDE.md §9). Runs with Node's built-in test runner: `npm test -w apps/admin`.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';

type Rgb = [number, number, number];
type Tokens = Record<string, string>;

const css = readFileSync(join(import.meta.dirname, '..', 'app', 'globals.css'), 'utf8');

function readTokens(block: string): Tokens {
  const tokens: Tokens = {};
  for (const match of block.matchAll(/--kt-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    tokens[match[1]] = match[2].toLowerCase();
  }
  return tokens;
}

const [lightPart, rest] = css.split('@media (prefers-color-scheme: dark)');
const [darkPart] = rest.split('@theme');
const light = readTokens(lightPart);
// Dark mode only overrides what differs (e.g. the brand panel keeps its colours).
const dark: Tokens = { ...light, ...readTokens(darkPart) };

function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance([r, g, b]: Rgb): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Colour of `fg` drawn at `alpha` opacity over `bg` (Tailwind's `text-on-hero/85`). */
function blend(fg: Rgb, bg: Rgb, alpha: number): Rgb {
  return [0, 1, 2].map((i) => Math.round(fg[i] * alpha + bg[i] * (1 - alpha))) as Rgb;
}

const AA_TEXT = 4.5;
const AA_NON_TEXT = 3; // borders of inputs, focus ring (WCAG 1.4.11)

const textPairs: Array<[fg: string, bg: string]> = [
  ['on-primary', 'primary'],
  ['on-primary-container', 'primary-container'],
  ['on-secondary', 'secondary'],
  ['on-secondary-container', 'secondary-container'],
  ['on-tertiary', 'tertiary'],
  ['on-tertiary-container', 'tertiary-container'],
  ['on-error', 'error'],
  ['on-error-container', 'error-container'],
  ['on-background', 'background'],
  ['on-surface', 'surface'],
  ['on-surface-variant', 'surface'],
  ['on-surface', 'surface-lowest'],
  ['on-surface-variant', 'surface-lowest'],
  ['on-surface-variant', 'surface-low'],
  ['on-surface', 'surface-highest'],
  ['primary', 'surface-lowest'], // secondary button label
  ['error', 'surface-lowest'], // field error text
  ['on-success-container', 'success-container'],
  ['on-warning-container', 'warning-container'],
  ['on-info-container', 'info-container'],
  ['on-neutral-container', 'neutral-container'],
  ['on-hero', 'hero-top'],
  ['on-hero', 'hero-bottom'],
  ['primary', 'surface-low'], // links inside grey boxes
  ['primary', 'surface-container'],
  ['tertiary', 'surface-lowest'],
];

const nonTextPairs: Array<[fg: string, bg: string]> = [
  ['outline', 'surface-lowest'],
  ['outline', 'surface'],
  ['tertiary', 'background'],
  // Chart series lines/markers (reports satisfaction trend, K-160); the table next to the chart carries the numbers.
  ['chart-1', 'surface-lowest'],
  ['chart-2', 'surface-lowest'],
  ['chart-3', 'surface-lowest'],
];

for (const [name, tokens] of [
  ['light', light],
  ['dark', dark],
] as const) {
  describe(`${name} theme`, () => {
    const rgb = (token: string) => {
      const hex = tokens[token];
      assert.ok(hex, `--kt-${token} is not defined in the ${name} theme`);
      return hexToRgb(hex);
    };

    for (const [fg, bg] of textPairs) {
      test(`${fg} on ${bg} is readable text (≥ ${AA_TEXT}:1)`, () => {
        const ratio = contrast(rgb(fg), rgb(bg));
        assert.ok(ratio >= AA_TEXT, `${fg} on ${bg}: ${ratio.toFixed(2)}:1`);
      });
    }

    for (const [fg, bg] of nonTextPairs) {
      test(`${fg} on ${bg} is a visible UI boundary (≥ ${AA_NON_TEXT}:1)`, () => {
        const ratio = contrast(rgb(fg), rgb(bg));
        assert.ok(ratio >= AA_NON_TEXT, `${fg} on ${bg}: ${ratio.toFixed(2)}:1`);
      });
    }

    test('secondary text on the brand panel (85% white) stays readable', () => {
      for (const bg of ['hero-top', 'hero-bottom']) {
        const ratio = contrast(blend(rgb('on-hero'), rgb(bg), 0.85), rgb(bg));
        assert.ok(ratio >= AA_TEXT, `on-hero/85 on ${bg}: ${ratio.toFixed(2)}:1`);
      }
    });
  });
}

test('every Tailwind colour maps to a defined token', () => {
  const [, theme] = css.split('@theme inline');
  const refs = [...theme.matchAll(/var\(--kt-([a-z0-9-]+)\)/g)].map((m) => m[1]);
  assert.ok(refs.length > 20, 'expected the @theme block to map the colour tokens');
  const missing = refs.filter((token) => !(token in light));
  assert.deepEqual(missing, [], `undefined tokens: ${missing.join(', ')}`);
});

test('dark theme does not leave light-only surface colours behind', () => {
  // A token defined for light but not overridden for dark would show a light surface in dark mode.
  const darkOverrides = readTokens(darkPart);
  const sameInBothByDesign = new Set(['hero-top', 'hero-bottom', 'on-hero']);
  const leftovers = Object.keys(light).filter((t) => !(t in darkOverrides) && !sameInBothByDesign.has(t));
  assert.deepEqual(leftovers, []);
});
