import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import en from '@/i18n/en.json';
import fr from '@/i18n/fr.json';

const flatten = (node, prefix = '') => Object.entries(node).flatMap(([key, value]) =>
  (typeof value === 'object' ? flatten(value, `${prefix}${key}.`) : [[`${prefix}${key}`, value]]));
const messages = { en: new Map(flatten(en)), fr: new Map(flatten(fr)) };

describe('dictionaries', () => {
  it('have the same keys and placeholders, with nothing empty', () => {
    expect([...messages.fr.keys()].sort()).toEqual([...messages.en.keys()].sort());
    const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [key, text] of messages.en) {
      expect(text.trim(), key).not.toBe('');
      expect(messages.fr.get(key).trim(), key).not.toBe('');
      expect(placeholders(messages.fr.get(key)), key).toEqual(placeholders(text));
    }
  });

  it('never use promise or brokerage-fee wording', () => {
    for (const lang of ['en', 'fr']) {
      for (const [key, text] of messages[lang]) {
        expect(text, `${lang}:${key}`).not.toMatch(/guarante|garanti|commission|risk-free|sans risque/i);
      }
    }
  });

  it('contain every key written literally in the source', () => {
    const files = ['src', 'src/components', 'src/views'].flatMap((dir) =>
      readdirSync(dir).filter((f) => f.endsWith('.vue')).map((f) => `${dir}/${f}`));
    expect(files.length).toBeGreaterThan(15);
    for (const file of files) {
      for (const [, key] of readFileSync(file, 'utf8').matchAll(/\bt\('([\w.]+)'/g)) {
        expect(messages.en.has(key), `${file}: ${key}`).toBe(true);
      }
    }
  });
});
