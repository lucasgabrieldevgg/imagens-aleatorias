/* Window i18n — EN default, first-open picker, persistence, header switch,
   zero visible PT in EN, html lang/title dynamic, saved-data keys intact. */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let ok = 0, fail = 0;
const t = (n, c) => { if (c) { ok++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); } };

function boot(seed) {
  return new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true,
    url: 'https://lucsdevgg.github.io/window/',
    beforeParse(window) {
      window.fetch = () => Promise.resolve({
        ok: true, status: 200,
        json: () => Promise.resolve({ query: { pages: [] } }),
        text: () => Promise.resolve('')
      });
      if (seed) for (const [k, v] of Object.entries(seed)) window.localStorage.setItem(k, v);
    }
  });
}
const tick = () => new Promise(r => setTimeout(r, 30));

/* visible PT words that must never show in EN (language names in their own
   language — "Português (BR)" — are allowed and stripped before checking) */
const PT = /\b(favoritos|configurações|aleatório|próxima|pausar|retomar|fechar|cancelar|mostrar|buscando|imagens|janela|escolher|atalhos|passagem|segundos|desligada|nenhum|removido|copiado|desconhecido|modos|tema|ano|espaço|favoritar|parecidos|calmo|animado|histórico|campos|florestas|vulcões|deserto|oceano|cidades|abandonados|catedrais|trens|pontes|faróis|estradas|tempestades|atmosferas|natureza|caminhos|lugares|você|sorte)\b/i;
function visibleText(doc) {
  const clone = doc.body.cloneNode(true);
  clone.querySelectorAll('script,style').forEach(el => el.remove());
  let txt = clone.textContent.replace(/Português \(BR\)/g, '');
  doc.querySelectorAll('[title],[aria-label],[placeholder],[alt]').forEach(el => {
    txt += ' ' + (el.getAttribute('title') || '') + ' ' + (el.getAttribute('aria-label') || '')
         + ' ' + (el.getAttribute('placeholder') || '') + ' ' + (el.getAttribute('alt') || '');
  });
  return txt.replace(/Português \(BR\)/g, '');
}

(async () => {
  console.log('\n🌐 Window i18n\n');

  /* 1) first open, no saved choice: EN default + picker, English pre-selected */
  let dom = boot(); await tick();
  let doc = dom.window.document;
  t('default EN without storage (html lang + title)', doc.documentElement.lang === 'en' && /^Window —/.test(doc.title));
  t('picker appears on first open', !doc.querySelector('#m-lang').hidden);
  t('English pre-selected in picker', doc.querySelector('.lang-opt[data-lang="en"]').getAttribute('aria-checked') === 'true');
  t('zero visible PT in EN', !PT.test(visibleText(doc)));
  t('header language button present (in flow)', !!doc.querySelector('header .hbtns #btn-lang'));

  /* choose pt-BR in the picker */
  doc.querySelector('.lang-opt[data-lang="pt-BR"]').click(); await tick();
  t('choosing Português (BR) switches UI + html lang + title',
    doc.documentElement.lang === 'pt-BR' && /^Janela —/.test(doc.title)
    && /Aleatório/.test(doc.querySelector('#chip-modo').textContent)
    && doc.querySelector('#m-lang').hidden);
  t('choice persists in window-lang', dom.window.localStorage.getItem('window-lang') === 'pt-BR');

  /* switch back through the header button */
  doc.querySelector('#btn-lang').click(); await tick();
  t('header button reopens picker with pt-BR checked',
    !doc.querySelector('#m-lang').hidden
    && doc.querySelector('.lang-opt[data-lang="pt-BR"]').getAttribute('aria-checked') === 'true');
  doc.querySelector('.lang-opt[data-lang="en"]').click(); await tick();
  t('switching back to EN is immediate (no reload) and persists',
    doc.documentElement.lang === 'en' && /Random/.test(doc.querySelector('#chip-modo').textContent)
    && dom.window.localStorage.getItem('window-lang') === 'en'
    && !PT.test(visibleText(doc)));
  dom.window.close();

  /* 2) first open, closing without choosing = English, persisted */
  dom = boot(); await tick(); doc = dom.window.document;
  doc.querySelector('#lang-close').click(); await tick();
  t('closing picker on first open keeps English and persists it',
    doc.querySelector('#m-lang').hidden && doc.documentElement.lang === 'en'
    && dom.window.localStorage.getItem('window-lang') === 'en');
  dom.window.close();

  /* 3) returning visitor with saved pt-BR + saved data: no picker, data intact */
  const favs = JSON.stringify([{ id: 42, title: 'Seed photo', thumb: 'https://upload.wikimedia.org/x.jpg', page: 'https://commons.wikimedia.org/wiki/File:X.jpg', artist: 'A', lic: 'CC BY', ano: '1900' }]);
  const seen = JSON.stringify([7, 8]);
  dom = boot({ 'window-lang': 'pt-BR', 'ia_favoritos': favs, 'ia_seen': seen, 'ia_seenbase': '["seed"]' });
  await tick(); doc = dom.window.document;
  t('saved pt-BR: no picker, UI in pt-BR', doc.querySelector('#m-lang').hidden
    && doc.documentElement.lang === 'pt-BR' && /^Janela —/.test(doc.title));
  t('favorites/history keys intact after boot',
    dom.window.localStorage.getItem('ia_favoritos') === favs
    && dom.window.localStorage.getItem('ia_seen') === seen
    && dom.window.localStorage.getItem('ia_seenbase') === '["seed"]'
    && doc.querySelector('#favcnt').textContent === '1' && !doc.querySelector('#favcnt').hidden);
  dom.window.close();

  console.log(`\nRESULT: ${ok} ✓ / ${fail} ✗ ${fail === 0 ? '— I18N OK 🌐' : '— I18N REGRESSIONS!'}`);
  process.exit(fail === 0 ? 0 : 1);
})().catch(e => { console.log('CRASH: ' + e.stack); process.exit(1); });
