import { describe, expect, it } from 'vitest';
import { firstPaintCss } from '../build/firstPaintCss.js';

const CSS = [
  '/*! tailwindcss */',
  '@layer properties{@supports (x:y){*,:before{--tw-leading:initial}}}',
  '@layer theme{:root,:host{--color-ink:#16140f}}',
  '@layer base{body{color:var(--color-ink)}h1,h2{text-wrap:balance}button:disabled{cursor:not-allowed}}',
  '@font-face{font-family:Archivo Variable;src:url(/assets/a.woff2)}',
  '@layer components{.display{font-weight:800}.kicker{font-size:11px}}',
  '@layer utilities{.text-\\[2\\.6rem\\]{font-size:2.6rem}.mt-4{margin-top:1rem}.display,.btn{color:red}',
  '@media (width>=40rem){.sm\\:text-7xl{font-size:4.5rem}}@media (width>=48rem){.md\\:flex{display:flex}}',
  '.group:hover .group-hover\\:underline{text-decoration:underline}}',
  '@keyframes spin{to{transform:rotate(1turn)}}',
].join('');

describe('firstPaintCss', () => {
  const out = firstPaintCss(CSS, new Set(['display', 'text-[2.6rem]', 'sm:text-7xl']));

  it('keeps the base styles, theme, fonts and the classes of the server page, in their layers', () => {
    for (const kept of ['--tw-leading:initial', ':root,:host{--color-ink', 'body{color', 'h1,h2{', 'button:disabled', '@font-face',
      '.display{font-weight:800}', '.text-\\[2\\.6rem\\]{font-size:2.6rem}', '@media (width>=40rem){.sm\\:text-7xl{font-size:4.5rem}}']) {
      expect(out).toContain(kept);
    }
    expect(out.indexOf('@layer theme')).toBeLessThan(out.indexOf('@layer utilities'));
  });

  it('keeps no class at all by default', () => {
    const plain = firstPaintCss(CSS);
    for (const dropped of ['.display', '.text-', '.sm\\:', '.btn']) expect(plain).not.toContain(dropped);
    expect(plain).toContain('body{color');
  });

  it('drops every other class, empty blocks, animations and comments', () => {
    for (const dropped of ['kicker', 'mt-4', 'md\\:flex', 'group-hover', '.btn', '@keyframes', 'tailwindcss', '(width>=48rem)']) {
      expect(out).not.toContain(dropped);
    }
    expect(out).toContain('.display{color:red}'); // only the matching selector of a list stays
  });
});
