// The page used to wait for the whole stylesheet before showing anything. The server sends each page with plain
// text first (pinui-binui-backend, pageRenderer.js), styled by its own <style>, and that text needs very little
// more: the base styles and the fonts. Those go inside index.html; the full stylesheet loads without blocking, and
// src/main.js waits for it before the app replaces the server's text.
import postcss from 'postcss';

// Classes of this stylesheet that the server's page uses: none today. Add one here if pageRenderer.js starts using it.
export const FIRST_PAINT_CLASSES = new Set();

const classesOf = (selector) => [...selector.matchAll(/\.((?:\\.|[\w-])+)/g)].map((m) => m[1].replace(/\\(.)/g, '$1'));

/** The rules of `css` that can apply to the server's page: no class, or only classes it uses. */
export function firstPaintCss(css, classes = FIRST_PAINT_CLASSES) {
  const root = postcss.parse(css);
  root.walkAtRules('keyframes', (at) => { at.remove(); });
  root.walkRules((rule) => {
    const kept = rule.selectors.filter((selector) => classesOf(selector).every((c) => classes.has(c)));
    if (kept.length) rule.selectors = kept;
    else rule.remove();
  });
  root.walkComments((comment) => { comment.remove(); });
  // Blocks left empty (a media query whose rules all went), then the blocks that held only those.
  let emptied = true;
  while (emptied) {
    emptied = false;
    root.walkAtRules((at) => {
      if (at.nodes && !at.nodes.length) {
        at.remove();
        emptied = true;
      }
    });
  }
  return root.toString().trim();
}

/** Vite plugin: puts the first-paint styles in index.html and turns the stylesheet into a preload. */
export function inlineFirstPaintCss() {
  return {
    name: 'inline-first-paint-css',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const link = /<link rel="stylesheet" crossorigin href="\/(assets\/index-[^"]+\.css)">/.exec(html);
        if (!link || !bundle?.[link[1]]) throw new Error('inline-first-paint-css: the main stylesheet is not in index.html');
        const css = firstPaintCss(String(bundle[link[1]].source));
        return html.replace(link[0], () => `<style>${css}</style>\n    <link rel="preload" as="style" crossorigin href="/${link[1]}">`);
      },
    },
  };
}
