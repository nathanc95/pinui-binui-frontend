import { afterEach, describe, expect, it, vi } from 'vitest';
import { initialLanguage, pathIn, rememberLanguage } from '@/lib/language';

const at = (pathname, browser = 'en-US') => {
  vi.stubGlobal('location', { pathname });
  vi.stubGlobal('navigator', { language: browser });
  return initialLanguage();
};
afterEach(() => {
  vi.unstubAllGlobals();
  document.cookie = 'pinui_lang=; path=/; max-age=0';
});

describe('language', () => {
  it('follows the address, then the choice, then the browser', () => {
    expect(at('/costs')).toBe('en');
    expect(at('/costs', 'fr-FR')).toBe('fr');
    document.cookie = 'pinui_lang=en; path=/';
    expect(at('/costs', 'fr-FR')).toBe('en');
    expect(at('/fr/costs')).toBe('fr');
    expect(at('/french')).toBe('en');
  });

  it('keeps the page when switching', () => {
    expect(pathIn('fr', '/costs')).toBe('/fr/costs');
    expect(pathIn('fr', '/fr/costs')).toBe('/fr/costs');
    expect(pathIn('en', '/fr/complexes/4221')).toBe('/complexes/4221');
    expect(pathIn('en', '/fr')).toBe('/');
    rememberLanguage('fr');
    expect(document.cookie).toContain('pinui_lang=fr');
  });
});
