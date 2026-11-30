// Atualiza catalog-data.js com os modelos (imagens) do catálogo da Janete Artes.
// Uso (na raiz do projeto):  npm install  e depois  node tools/sync-catalog.mjs
// As imagens são baixadas e hospedadas no próprio site (assets/modelos/), porque o servidor
// da Janete Artes não exibe imagens dentro de outros sites.
import { existsSync } from 'node:fs';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ORIGIN = 'https://www.janeteartes.com';
const DELAY_MS = 1200;

// Categoria exibida no site  ->  páginas de categoria da Janete (só a 1ª página de cada uma)
const SOURCES = {
  'Futebol': ['camisa-de-futebol', 'futebol-amador', 'camisa-de-time', 'camisa-times-brasileiros', 'camisa-de-times-internacionais', 'selecao', 'camisa-de-goleiro'],
  'Futsal': ['camisa-futsal'],
  'Basquete': ['camisa-basquete'],
  'Vôlei': ['camisa-de-volei', 'volei'],
  'Outros esportes': ['camisa-handebol', 'camisa-futebol-americano', 'camisa-rugby', 'camisa-de-beisebol', 'camisa-tenis', 'camisa-motocross', 'outros-esportes'],
  'E-sports': ['camisa-esports', 'camisa-game'],
  'Atlética': ['camisa-de-atletica', 'atletica'],
  'Interclasse': ['interclasse', 'camisa-de-interclasse-2027', 'camisa-de-interclasse-feminina', 'camisa-interclasse-tigre', 'camisa-interclasse-lobo', 'camisa-interclasse-pantera', 'camisa-interclasse-dragao', 'camisa-interclasse-aguia', 'camisa-interclasse-fenix', 'camisa-interclasse-onca'],
  'Terceirão': ['terceirao', 'camisa-terceirao-2027', 'camisa-formandos-terceirao-2027'],
  'Nono ano': ['nono-ano', 'camisa-do-nono-ano-criativa'],
  'Formandos': ['camisa-formandos'],
  'Abadá': ['abada', 'camisa-abada-2027', 'modelos-de-abada-2027'],
  'Agro': ['camisa-agro', 'camisa-cavalgada', 'camisa-de-vaquejada'],
  'Pesca': ['camisa-de-pesca', 'pesca'],
  'Religiosos': ['camisa-de-religiao', 'camisa-crisma'],
  'Profissões': ['camisa-profissao', 'camisa-professora', 'camisa-mecanico', 'camisa-enfermagem', 'camisa-barbearia'],
};

const GARMENT = /\b(camisa|camiseta|polo|abada|regata|uniforme|conjunto|short|shorts|bermuda|calcao|jaqueta|moletom|blusa|kit)\b/;
const NOT_GARMENT = /\b(caneca|fonte|tipografia|mock ?up|molde|template|gabarito|dtf|png|curso|aula|tutorial|cartaz|faixa de torcida|papelaria|adesivo|convite|squeeze|garrafa|bone|chaveiro|pacote|pack)\b/;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const decode = (s = '') => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attr = (chunk, re) => { const m = chunk.match(re); return m ? decode(m[1]) : ''; };

function parseListing(html) {
  const cards = html.split('<article class="ls-post').slice(1);
  return cards.map((card) => {
    card = card.split('</article>')[0];
    const id = attr(card, /data-ls-post="(\d+)"/);
    const name = attr(card, /<h3[^>]*>\s*<a [^>]*title="([^"]+)"/);
    const cover = attr(card, /<img class="ls-m-img" src="([^"]+)"/);
    const gallery = [...card.matchAll(/<img class="ls-m-img" data-src="([^"]+)"/g)].map((m) => decode(m[1]));
    return { id, name, cover, gallery };
  }).filter((c) => c.id && c.name && c.cover);
}

async function fetchPage(slug) {
  const res = await fetch(`${ORIGIN}/shop/${slug}`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (catalog-sync)', 'Accept-Language': 'pt-BR' },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

const items = new Map();
let skipped = 0;

for (const [category, slugs] of Object.entries(SOURCES)) {
  for (const slug of slugs) {
    try {
      const cards = parseListing(await fetchPage(slug));
      let added = 0;
      for (const c of cards) {
        const t = norm(c.name);
        if (!GARMENT.test(t) || NOT_GARMENT.test(t)) { skipped++; continue; }
        const existing = items.get(c.id);
        if (existing) {
          if (!existing.categories.includes(category)) existing.categories.push(category);
          continue;
        }
        items.set(c.id, {
          id: c.id,
          name: c.name,
          image: c.cover,
          gallery: [...new Set(c.gallery.filter((g) => g !== c.cover))].slice(0, 4),
          categories: [category],
        });
        added++;
      }
      console.log(`${category.padEnd(16)} /shop/${slug}: ${cards.length} cards, ${added} novos`);
    } catch (err) {
      console.warn(`${category.padEnd(16)} /shop/${slug}: falhou (${err.message})`);
    }
    await sleep(DELAY_MS);
  }
}

// ---------- imagens: baixa, comprime e hospeda no próprio site ----------
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const IMG_DIR = join(ROOT, 'assets', 'modelos');
const IMG_SIZE = 640;
const MAX_EXTRAS = 2;
let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.warn('\n(sharp não instalado: imagens serão salvas sem compressão — rode "npm install")'); }

async function saveImage(url, file) {
  if (existsSync(file)) return true;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (catalog-sync)', Accept: 'image/webp,image/*' } });
  if (!res.ok) return false;
  const buf = Buffer.from(await res.arrayBuffer());
  const out = sharp
    ? await sharp(buf).resize(IMG_SIZE, IMG_SIZE, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 72, effort: 5 }).toBuffer()
    : buf;
  await writeFile(file, out);
  return true;
}

async function localizeImages(item) {
  const dir = join(IMG_DIR, item.id);
  await mkdir(dir, { recursive: true });
  if (!(await saveImage(item.image, join(dir, 'capa.webp')))) return false;
  item.image = `assets/modelos/${item.id}/capa.webp`;
  const extras = [];
  // Fotos extras só entram se forem foto da peça (sem sharp não dá para conferir, então ficam de fora)
  if (sharp) {
    for (const [n, url] of item.gallery.slice(0, MAX_EXTRAS).entries()) {
      const file = join(dir, `${n + 1}.webp`);
      if (!(await saveImage(url, file))) continue;
      if (await isProductPhoto(file)) extras.push(`assets/modelos/${item.id}/${n + 1}.webp`);
      else await rm(file, { force: true });
    }
  }
  // Capa que é banner de template (fundo colorido chapado): usa a primeira foto válida; sem foto, o modelo sai.
  if (sharp && (await isTemplateBanner(join(dir, 'capa.webp')))) {
    if (!extras.length) return false;
    item.image = extras.shift();
  }
  item.gallery = extras;
  return true;
}

async function isTemplateBanner(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const sat = (x, y) => {
    const k = (y * w + x) * 3;
    const r = data[k], g = data[k + 1], b = data[k + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    return max ? (max - min) / max : 0;
  };
  const pts = [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3], [w >> 1, 2], [w >> 1, h - 3]];
  return pts.filter(([x, y]) => sat(x, y) > 0.6).length >= 2;
}

// A galeria da Janete mistura fotos da camisa com banners do conteúdo do arquivo (moldes, fontes,
// prévias em fundo escuro) e peças lisas. Foto da peça = formato quase quadrado e fundo branco.
async function isProductPhoto(file) {
  const { data, info } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const ratio = w / h;
  if (ratio < 0.8 || ratio > 1.45) return false;
  const px = (x, y) => data[y * w + x];
  const edges = [px(2, 2), px(w - 3, 2), px(2, h - 3), px(w - 3, h - 3), px(w >> 1, 2), px(w >> 1, h - 3)];
  return Math.min(...edges) >= 225;
}

const all = [...items.values()];
console.log(`\nBaixando imagens de ${all.length} modelos...`);
let next = 0, done = 0;
const failed = new Set();
await Promise.all(Array.from({ length: 4 }, async () => {
  while (next < all.length) {
    const item = all[next++];
    try { if (!(await localizeImages(item))) failed.add(item.id); } catch (err) { failed.add(item.id); console.warn(`${item.id}: ${err.message}`); }
    if (++done % 100 === 0) console.log(`  ${done}/${all.length}`);
  }
}));
failed.forEach((id) => items.delete(id));

// remove pastas de modelos que saíram do catálogo
if (existsSync(IMG_DIR)) {
  for (const id of await readdir(IMG_DIR)) if (!items.has(id)) await rm(join(IMG_DIR, id), { recursive: true, force: true });
}

const list = [...items.values()];
const out = join(ROOT, 'catalog-data.js');
await writeFile(out, `// Gerado por tools/sync-catalog.mjs em ${new Date().toISOString()}\nwindow.OBSIDIAN_CATALOG = ${JSON.stringify(list)};\n`, 'utf8');
console.log(`\nModelos exportados: ${list.length} · descartados: ${skipped}`);
