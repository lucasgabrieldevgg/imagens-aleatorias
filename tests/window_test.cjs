/* Window suite — loading + structure + sanitization + identity + security (19 checks; i18n in i18n_test.cjs) */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let ok = 0, fail = 0;
const t = (n, c) => { if (c) { ok++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); } };

/* mock do fetch: a 1ª chamada (Commons) devolve payload mínimo real */
const MOCKS = [];
global.fetch = (u) => {
  MOCKS.push(String(u).slice(0, 60));
  if (/commons\.wikimedia\.org/.test(u)) {
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ query: { pages: { '1': { title: 'Teste.jpg', imageinfo: [{ url: 'https://upload.wikimedia.org/x.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Teste.jpg', extmetadata: { DateTimeOriginal: { value: '1900' }, Artist: { value: 'Autor' }, LicenseShortName: { value: 'Public domain' } } }] } } } }) });
  }
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}), text: () => Promise.resolve('') });
};
global.matchMedia = global.matchMedia || (() => ({ matches: false, addListener(){}, removeListener(){}, addEventListener(){}, removeEventListener(){} }));

let dom = null, doc = null;
try {
  dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://lucsdevgg.github.io/window/' });
  doc = dom.window.document;
} catch (e) { console.log('CRASH: ' + e.message); }

console.log('\n🖼 Window suite\n');

t('index.html loads in jsdom without crashing', !!dom);
t('English title by default (Window)', /^Window —/.test(doc ? doc.title : '') && doc.documentElement.lang === 'en');
t('Window brand (SVG logo) and Commons credit', !!doc.querySelector('.brand') && /Window/.test(doc.querySelector('.brand').textContent) && /Commons/.test(doc.body.textContent));
t('essential controls: next, pause, favorite, link, fullscreen, language', ['c-next','c-play','c-heart','c-link','c-full','btn-lang'].every(id => !!doc.querySelector('#' + id)));
t('mode/atmosphere picker exists (EN + pt-BR names)', /Random/.test(html) && /Aleatório/.test(html));
t('calls the Wikimedia Commons API', /commons\.wikimedia\.org\/w\/api\.php/.test(html));

/* proteções históricas (commit 1a17189) */
t('🛡️ never nazism/fascism as a vibe (sanitization)', /nazi\|hitler\|swastika/.test(html));
t('saved-data keys intact (ia_favoritos/ia_seen/ia_seenbase) + window-lang', ['ia_favoritos','ia_seen','ia_seenbase','window-lang'].every(k => html.includes(k)));
t('series dedup "(1).jpg"', /\(\d+\)/.test(html));

/* identidade de galeria */
t('Instrument Serif on brand/caption (museum plaque)', /Instrument\+Serif/.test(html) && /Instrument Serif/.test(html));
t('single logo.svg favicon', (html.match(/rel="icon"/g) || []).length === 1);
t('no vignette/gradient/glass (solid Window identity)', !/gradient|backdrop-filter/.test(html));
t('prefers-reduced-motion respected', /prefers-reduced-motion/.test(html));

/* segurança */
t('no secrets in code', !/ghp_[A-Za-z0-9]{20,}|sk-or-v1-|sk-ant-|vcp_[A-Za-z0-9]{20,}/.test(html));

console.log('\n══════════════════════════');
t('floor: selection in identity', html.includes('::selection{background:rgba(224,165,38,.32)'));
t('floor: visible focus', html.includes(':focus-visible{outline:2px solid var(--brand)'));
t('floor: themed scrollbar', html.includes('scrollbar-color:rgba(224,165,38,.35)'));
t('floor: readable placeholders', html.includes('::placeholder{color:var(--muted)'));
t('floor: meta description', html.includes('<meta name="description"'));
console.log(`RESULT: ${ok} ✓ / ${fail} ✗ ${fail === 0 ? '— GALLERY INTACT 🖼' : '— REGRESSIONS!'}`);
process.exit(fail === 0 ? 0 : 1);
