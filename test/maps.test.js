import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import ProjectLinks from '@/components/ProjectLinks.vue';
import ProjectMap from '@/components/ProjectMap.vue';
import { i18n } from '@/i18n';
import { embedUrl, openUrl } from '@/lib/maps';

const project = {
  complexId: '4001', complexName: 'ערבי נחל', city: 'גבעתיים', mavatUrl: 'https://mavat.iplan.gov.il/SV4/1/5073314/310',
  mapUrl: 'https://www.govmap.gov.il/map.html?bs=moch_projects|MISPARPROJECT~4001',
};
afterEach(() => localStorage.clear());

describe('Google Maps', () => {
  it('searches for the complex by name and city', () => {
    const q = encodeURIComponent('ערבי נחל, גבעתיים, ישראל');
    expect(embedUrl(project, 'fr')).toBe(`https://maps.google.com/maps?q=${q}&z=16&hl=fr&output=embed`);
    expect(openUrl(project)).toBe(`https://www.google.com/maps/search/?api=1&query=${q}`);
  });

  it('contacts Google only after the visitor agrees, and remembers it', async () => {
    const first = mount(ProjectMap, { props: { project }, global: { plugins: [i18n] } });
    expect(first.find('iframe').exists()).toBe(false);
    await first.find('button').trigger('click');
    expect(first.find('iframe').attributes('src')).toContain('maps.google.com/maps?q=');
    const again = mount(ProjectMap, { props: { project }, global: { plugins: [i18n] } });
    expect(again.find('iframe').exists()).toBe(true);
  });

  it('links to the official planning file, the official boundary and Google Maps', () => {
    const links = mount(ProjectLinks, { props: { project }, global: { plugins: [i18n] } }).findAll('a').map((a) => a.attributes('href'));
    expect(links).toEqual([project.mavatUrl, project.mapUrl, openUrl(project)]);
  });
});
