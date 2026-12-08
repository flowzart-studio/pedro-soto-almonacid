'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dist = path.resolve(__dirname, '../dist');
const base = new URL('https://flowzart-studio.github.io/pedro-soto-almonacid/');
const read = file => fs.readFileSync(path.join(dist, file), 'utf8');
const entries = fs.readdirSync(dist);
const pages = entries.filter(file => file.endsWith('.html'));
const projects = pages.filter(file => /^proyecto-[a-z0-9-]+\.html$/.test(file));
assert.ok(projects.length >= 28, 'El paquete debe incluir el catálogo aprobado');
assert.ok(fs.statSync(path.join(dist, '.nojekyll')).isFile());
assert.ok(entries.every(file => /^proyecto-[a-z0-9-]+\.html$/.test(file) ||
  ['.nojekyll', '404.html', 'index.html', 'media', 'portafolio.html', 'proyectos.html', 'site.css', 'site.js', 'sitemap.xml'].includes(file)));

const home = read('index.html');
for (const marker of ['Ingeniería <em>aplicada.', 'id="contacto"', 'mailto:', 'https://wa.me/', 'https://www.linkedin.com/']) {
  assert.ok(home.includes(marker), marker);
}
const catalog = read('proyectos.html');
assert.equal([...catalog.matchAll(/data-project="/g)].length, projects.length);
assert.ok(read('portafolio.html').includes('"ING-02":"./proyecto-subdivision-rural.html"'));
assert.ok(read('404.html').includes(`<base href="${base.pathname}">`));
const mediaUsed = new Set();
const canonicals = new Set();
const sitemap = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]);
assert.equal(sitemap.length, projects.length+2);
for (const file of pages) {
  const html = read(file);
  assert.ok(html.includes('<html lang="es-CL">') && html.includes('<title>'));
  if (file !== '404.html') {
    const leaf = file === 'index.html' ? '' : file === 'portafolio.html' ? 'proyectos.html' : file;
    assert.ok(html.includes(`<link rel="canonical" href="${new URL(leaf, base)}">`), file);
    assert.ok(!html.includes('noindex,nofollow'), file);
    const canonical = new URL(leaf,base).href;
    assert.ok(html.includes('<meta property="og:url" content="' + canonical + '">'),file);
    const og = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
    assert.ok(og?.startsWith(new URL('media/',base).href),file);
    assert.ok(fs.statSync(path.join(dist,new URL(og).pathname.slice(base.pathname.length))).isFile(),file);
    if(file!=='portafolio.html') canonicals.add(canonical);
  }
  for (const [, ref] of html.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)) {
    if (/^(mailto:|data:)/.test(ref)) continue;
    const url = new URL(ref, new URL(file, base));
    if (url.origin !== base.origin) {
      assert.equal(url.protocol, 'https:', ref);
      continue;
    }
    assert.ok(url.pathname.startsWith(base.pathname), ref);
    const target = url.pathname.slice(base.pathname.length) || 'index.html';
    assert.ok(fs.statSync(path.join(dist,target)).isFile(), `${file} → ${ref}`);
    if (target.startsWith('media/')) mediaUsed.add(target.slice(6));
    if (url.hash) assert.ok(read(target).includes('id="' + url.hash.slice(1) + '"'), `${file} → ${ref}`);
  }
}
assert.deepEqual([...sitemap].sort(),[...canonicals].sort());
const media = fs.readdirSync(path.join(dist,'media'));
assert.deepEqual(media.sort(), [...mediaUsed].sort());
for (const file of media) {
  assert.match(file, /^[a-z0-9-]+\.(webp|mp4|jpg|vtt)$/);
  const bytes = fs.readFileSync(path.join(dist,'media',file));
  assert.ok(bytes.length > 0, file);
  if(file.endsWith('.webp')) assert.equal(bytes.toString('ascii',8,12),'WEBP',file);
}
console.log(`Paquete FWEB-002: ${projects.length} fichas, ${pages.length} documentos y ${media.length} recursos comprobados.`);
