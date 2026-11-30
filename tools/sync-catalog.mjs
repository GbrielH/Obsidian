// Atualiza catalog-data.js com os modelos do catálogo da Janete Artes (incluindo os que têm visualização 3D).
// Uso (na raiz do projeto):  node tools/sync-catalog.mjs
import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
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
    const v3d = /data-p3d-id="\d+"/.test(card);
    return { id, name, cover, gallery, v3d };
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
          existing.v3d ||= c.v3d;
          continue;
        }
        items.set(c.id, {
          id: c.id,
          name: c.name,
          image: c.cover,
          gallery: [...new Set(c.gallery.filter((g) => g !== c.cover))].slice(0, 4),
          v3d: c.v3d,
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

const list = [...items.values()];
const out = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'catalog-data.js');
await writeFile(out, `// Gerado por tools/sync-catalog.mjs em ${new Date().toISOString()}\nwindow.OBSIDIAN_CATALOG = ${JSON.stringify(list)};\n`, 'utf8');
console.log(`\nModelos exportados: ${list.length} (com 3D: ${list.filter((i) => i.v3d).length}) · descartados: ${skipped}`);
