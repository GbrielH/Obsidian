(() => {
  'use strict';

  const config = window.OBSIDIAN_CONFIG || {};
  const prices = window.OBSIDIAN_PRICES || { pecas: [], tecidos: [], patch: [] };
  const catalog = Array.isArray(window.OBSIDIAN_CATALOG) ? window.OBSIDIAN_CATALOG : [];
  const phone = String(config.whatsapp || '').replace(/\D/g, '');

  const CATEGORY_ORDER = ['Futebol', 'Futsal', 'Basquete', 'Vôlei', 'Interclasse', 'Atlética', 'E-sports',
    'Terceirão', 'Nono ano', 'Formandos', 'Outros esportes', 'Abadá', 'Agro', 'Pesca', 'Religiosos', 'Profissões'];

  /* ---------- utilidades ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const brl = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const norm = (s = '') => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === 'class') node.className = v;
      else if (k === 'dataset') Object.assign(node.dataset, v);
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null && v !== false) node.setAttribute(k, v === true ? '' : v);
    });
    children.flat().forEach((c) => c != null && node.append(c));
    return node;
  };
  const icon = (id) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `#${id}`);
    svg.append(use);
    return svg;
  };

  function displayName(name = '') {
    return String(name)
      .replace(/^(?:(?:artes?|vetor|digital|estampa|modelo(?: de)?)\s+)+/i, '')
      .replace(/^para\s+/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .replace(/^./, (c) => c.toUpperCase());
  }
  const code = (item) => `OB-${item.id}`;
  const category = (item) => (item.categories || [])[0] || 'Modelo';

  function whatsappUrl(text) {
    const msg = text || 'Olá! Vim pelo site da Obsidian e gostaria de um orçamento de uniformes.';
    return phone ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }
  const modelMessage = (item) => `Olá! Vi o modelo "${displayName(item.name)}" (${code(item)}) no site da Obsidian e quero um orçamento.`;

  /* ---------- abertura (logo se montando) ---------- */
  const intro = document.getElementById('intro');
  if (intro && document.documentElement.classList.contains('intro-on')) {
    const finish = () => { document.documentElement.classList.add('intro-done'); intro.remove(); };
    intro.addEventListener('animationend', (e) => { if (e.target === intro) finish(); });
    intro.addEventListener('click', () => intro.classList.add('skip'));
    setTimeout(() => { if (intro.isConnected) finish(); }, 4000);
  } else intro?.remove();

  /* ---------- itens globais ---------- */
  $$('.js-whatsapp').forEach((a) => { a.href = whatsappUrl(); a.target = '_blank'; a.rel = 'noopener'; });
  $$('.js-year').forEach((n) => { n.textContent = new Date().getFullYear(); });
  $$('.js-total').forEach((n) => { n.textContent = catalog.length.toLocaleString('pt-BR'); });

  const menuButton = $('.menu-button');
  const nav = $('.main-nav');
  const setMenu = (open) => {
    nav?.classList.toggle('open', open);
    menuButton?.classList.toggle('open', open);
    menuButton?.setAttribute('aria-expanded', String(open));
    menuButton?.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    document.body.classList.toggle('menu-open', open);
  };
  menuButton?.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav?.classList.contains('open')) setMenu(false); });

  const header = $('.site-header');
  const onScroll = () => header?.classList.toggle('scrolled', window.scrollY > 20);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      }), { threshold: 0.08 })
    : null;
  const reveal = (root = document) => $$('.reveal:not(.visible)', root).forEach((n, i) => {
    n.style.setProperty('--d', `${(i % 4) * 60}ms`);
    io ? io.observe(n) : n.classList.add('visible');
  });

  /* ---------- card de produto ---------- */
  function productImage(item, cls = '') {
    const img = el('img', { src: item.image, alt: displayName(item.name), loading: 'lazy', decoding: 'async', class: cls, width: 600, height: 600 });
    img.addEventListener('error', () => img.classList.add('img-error'), { once: true });
    return img;
  }

  function productCard(item, { onOpen, selectable, isSelected, onToggle } = {}) {
    const card = el('article', { class: 'product-card reveal' });
    const media = el('button', { type: 'button', class: 'product-media', 'aria-label': `Ver detalhes de ${displayName(item.name)}` }, productImage(item));
    media.addEventListener('click', () => { if (onOpen) onOpen(item); else location.href = `catalogo.html?modelo=${encodeURIComponent(item.id)}`; });
    if (item.gallery?.[0]) {
      const alt = el('img', { src: item.gallery[0], alt: '', loading: 'lazy', decoding: 'async', class: 'alt', width: 600, height: 600 });
      alt.addEventListener('error', () => alt.remove(), { once: true });
      media.append(alt);
    }
    card.append(media);

    const body = el('div', { class: 'product-body' },
      el('p', { class: 'product-cat' }, category(item)),
      el('h3', {}, displayName(item.name)),
    );
    const actions = el('div', { class: 'product-actions' });
    actions.append(el('a', { class: 'mini-btn', href: `catalogo.html?modelo=${encodeURIComponent(item.id)}`, 'aria-label': `Ver fotos de ${displayName(item.name)}` }, 'Ver fotos'));
    actions.append(el('a', { class: 'mini-btn mini-btn-wa', href: whatsappUrl(modelMessage(item)), target: '_blank', rel: 'noopener', 'aria-label': `Pedir ${displayName(item.name)} pelo WhatsApp` }, icon('i-whatsapp'), 'Pedir'));
    if (selectable) {
      const sel = el('button', { type: 'button', class: 'select-btn', 'aria-pressed': String(isSelected(item)), 'aria-label': 'Selecionar modelo' }, '✓');
      sel.addEventListener('click', () => { onToggle(item); sel.setAttribute('aria-pressed', String(isSelected(item))); card.classList.toggle('selected', isSelected(item)); });
      card.classList.toggle('selected', isSelected(item));
      card.append(sel);
    }
    body.append(actions);
    card.append(body);
    return card;
  }

  /* ---------- HOME ---------- */
  function pickDiverse(items, n) {
    const byCat = new Map();
    items.forEach((i) => { const c = category(i); if (!byCat.has(c)) byCat.set(c, []); byCat.get(c).push(i); });
    const out = [];
    let r = 0;
    while (out.length < n && r < 50) {
      for (const c of CATEGORY_ORDER) { const g = byCat.get(c); if (g?.[r] && out.length < n) out.push(g[r]); }
      r++;
    }
    return out;
  }

  const heroVisual = $('#hero-visual');
  if (heroVisual && catalog.length) {
    const picks = pickDiverse(catalog.filter((i) => i.gallery?.length), 3);
    picks.forEach((item, idx) => {
      const card = el('figure', { class: `hero-card hero-card-${idx + 1}` },
        el('a', { href: `catalogo.html?modelo=${encodeURIComponent(item.id)}`, 'aria-label': `Ver ${displayName(item.name)}` }, productImage(item)),
        el('figcaption', {}, el('span', {}, category(item)), el('b', {}, code(item))));
      heroVisual.append(card);
    });
  }

  const categoryGrid = $('#category-grid');
  if (categoryGrid) {
    CATEGORY_ORDER.forEach((c) => {
      const items = catalog.filter((i) => (i.categories || []).includes(c));
      if (!items.length) return;
      const cover = items.find((i) => i.gallery?.length) || items[0];
      categoryGrid.append(el('a', { class: 'category-card reveal', href: `catalogo.html?categoria=${encodeURIComponent(c)}` },
        productImage(cover),
        el('span', { class: 'category-info' }, el('b', {}, c), el('small', {}, `${items.length} modelos`))));
    });
  }

  const gridFeatured = $('#grid-featured');
  if (gridFeatured) pickDiverse(catalog, 8).forEach((item) => gridFeatured.append(productCard(item)));

  /* ---------- tabela de preços (cartões) ---------- */
  const GARMENT_ICON = { Camisetas: 'g-tee', Regatas: 'g-tank', Coletes: 'g-vest', 'Calções': 'g-shorts', Bermudas: 'g-bermuda', Agasalho: 'g-jacket', Bandeiras: 'g-flag' };
  const GARMENT_NOTE = { Bandeiras: 'por metro', Agasalho: 'peça avulsa' };
  const svgIcon = (id, cls) => { const s = icon(id); if (cls) s.setAttribute('class', cls); return s; };
  const priceGrid = $('#price-grid');
  if (priceGrid) {
    prices.pecas.forEach((g) => {
      const min = Math.min(...g.itens.map(([, v]) => v));
      const card = el('article', { class: 'price-card reveal' },
        el('div', { class: 'pc-top' },
          el('span', { class: 'pc-icon' }, svgIcon(GARMENT_ICON[g.grupo] || 'g-tee')),
          el('div', {}, el('h3', {}, g.grupo), el('p', { class: 'pc-from' }, el('small', {}, 'a partir de'), el('b', {}, brl(min).replace(/,00$/, '')), el('small', {}, GARMENT_NOTE[g.grupo] || 'por peça')))),
        el('ul', { class: 'pc-list' }, g.itens.map(([n, v]) => el('li', {},
          el('span', {}, n.replace(/\s*\(por metro\)/i, '')),
          el('b', {}, brl(v)),
          el('button', { type: 'button', class: 'pc-add', 'aria-label': `Orçar ${n}`, title: 'Adicionar ao orçamento', onclick: () => window.OBSIDIAN_QUOTE?.addPiece(`${g.grupo}|${n}`) }, '+')))));
      priceGrid.append(card);
    });
    // último card sozinho na linha ocupa a largura toda (lista em duas colunas)
    const fitLast = () => {
      const cards = priceGrid.children; const last = cards[cards.length - 1];
      if (!last) return;
      last.classList.remove('wide');
      const cols = getComputedStyle(priceGrid).gridTemplateColumns.split(' ').length;
      if (cols > 1 && cards.length % cols === 1) last.classList.add('wide');
    };
    fitLast();
    addEventListener('resize', fitLast);

    const chips = (list) => el('ul', { class: 'chip-list' }, list.map(([n, v]) => el('li', { class: v ? 'paid' : '' }, el('span', {}, n), el('small', {}, v ? `+ ${brl(v)}` : 'incluso'))));
    $('#addons').append(
      el('div', { class: 'addon' },
        el('div', { class: 'addon-head' }, svgIcon('i-layers'), el('div', {}, el('h3', {}, 'Tecidos'), el('p', {}, 'Adicional por peça'))),
        chips(prices.tecidos)),
      el('div', { class: 'addon' },
        el('div', { class: 'addon-head' }, svgIcon('i-badge'), el('div', {}, el('h3', {}, 'Patch'), el('p', {}, 'Adicional por peça'))),
        chips(prices.patch)),
      el('div', { class: 'addon addon-art' },
        el('div', { class: 'addon-head' }, svgIcon('i-pen'), el('div', {}, el('h3', {}, 'Criação de arte'), el('p', {}, 'Valor único por arte'))),
        el('p', { class: 'art-price' }, brl(prices.criacaoArte)),
        el('p', { class: 'muted small' }, `Ou escolha sem custo uma das ${catalog.length.toLocaleString('pt-BR')} artes do catálogo.`)));
    $('#price-prazo').textContent = prices.prazo;
  }

  /* ---------- seletor personalizado (substitui o <select> nativo) ---------- */
  let openSelect = null;
  function closeOpenSelect(focusTrigger) {
    if (!openSelect) return;
    const s = openSelect;
    openSelect = null;
    s.menu.remove();
    s.backdrop?.remove();
    s.trigger.setAttribute('aria-expanded', 'false');
    if (focusTrigger) s.trigger.focus();
  }
  document.addEventListener('pointerdown', (e) => {
    if (openSelect && !openSelect.menu.contains(e.target) && !openSelect.trigger.contains(e.target)) closeOpenSelect(false);
  });
  window.addEventListener('resize', () => closeOpenSelect(false));
  window.addEventListener('scroll', () => openSelect?.place(), { passive: true });

  let cselId = 0;
  function customSelect({ label, groups, value, onChange, search = false }) {
    const id = `csel-${++cselId}`;
    const flat = groups.flatMap((g) => g.options);
    let current = flat.find((o) => o.value === value) || flat[0];
    const valueText = el('span', { class: 'csel-value' });
    const metaText = el('span', { class: 'csel-meta' });
    const trigger = el('button', { type: 'button', class: 'csel', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': label },
      valueText, metaText, el('span', { class: 'csel-caret', 'aria-hidden': 'true' }));
    const paint = () => { valueText.textContent = current.label; metaText.textContent = current.meta || ''; };
    paint();

    function choose(opt) {
      current = opt;
      paint();
      closeOpenSelect(true);
      onChange?.(opt.value);
    }

    function open() {
      if (openSelect?.trigger === trigger) { closeOpenSelect(true); return; }
      closeOpenSelect(false);
      const sheet = window.matchMedia('(max-width: 640px)').matches;
      const menu = el('div', { class: `csel-menu${sheet ? ' csel-sheet' : ''}`, role: 'listbox', id, 'aria-label': label, tabindex: '-1' });
      if (sheet) menu.append(el('p', { class: 'csel-title' }, label));
      const items = [];
      const rows = []; // { item, head, text }
      let searchInput = null;
      const empty = el('p', { class: 'csel-empty', hidden: true }, 'Nada encontrado.');
      if (search) {
        searchInput = el('input', { type: 'search', placeholder: 'Buscar…', 'aria-label': `Buscar ${label.toLowerCase()}`, autocomplete: 'off' });
        menu.append(el('label', { class: 'csel-search' }, icon('i-search'), searchInput));
        searchInput.addEventListener('input', () => {
          const terms = norm(searchInput.value).split(' ').filter(Boolean);
          const heads = new Map();
          rows.forEach((r) => {
            const ok = terms.every((t) => r.text.includes(t));
            r.item.hidden = !ok;
            if (r.head) heads.set(r.head, heads.get(r.head) || ok);
          });
          heads.forEach((ok, h) => { h.hidden = !ok; });
          empty.hidden = rows.some((r) => !r.item.hidden);
          if (!sheet) place();
        });
        searchInput.addEventListener('keydown', (e) => {
          const vis = items.filter((i) => !i.hidden);
          if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); vis[0]?.focus(); }
          else if (e.key === 'Enter') { e.preventDefault(); vis[0]?.click(); }
          else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeOpenSelect(true); }
        });
      }
      groups.forEach((g) => {
        const head = g.label ? el('p', { class: 'csel-group' }, g.label) : null;
        if (head) menu.append(head);
        g.options.forEach((o) => {
          const item = el('button', { type: 'button', class: 'csel-opt', role: 'option', 'aria-selected': String(o === current), tabindex: '-1' },
            el('span', {}, o.label), o.meta ? el('small', {}, o.meta) : null);
          item.addEventListener('click', () => choose(o));
          items.push(item);
          rows.push({ item, head, text: norm(`${g.label || ''} ${o.label} ${o.meta || ''}`) });
          menu.append(item);
        });
      });
      if (search) menu.append(empty);
      menu.addEventListener('keydown', (e) => {
        if (e.target === searchInput) return;
        const vis = items.filter((it) => !it.hidden);
        const i = vis.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); vis[Math.min(vis.length - 1, i + 1)]?.focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0 && searchInput) searchInput.focus(); else vis[Math.max(0, i - 1)]?.focus(); }
        else if (e.key === 'Home') { e.preventDefault(); vis[0]?.focus(); }
        else if (e.key === 'End') { e.preventDefault(); vis[vis.length - 1]?.focus(); }
        else if (searchInput && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { searchInput.focus(); }
        else if (e.key === 'Escape') { e.preventDefault(); closeOpenSelect(true); }
        else if (e.key === 'Tab') closeOpenSelect(false);
      });
      let backdrop = null;
      if (sheet) {
        backdrop = el('div', { class: 'csel-backdrop' });
        backdrop.addEventListener('click', () => closeOpenSelect(true));
        document.body.append(backdrop);
      }
      document.body.append(menu);
      const place = () => {
        if (sheet) return;
        const r = trigger.getBoundingClientRect();
        menu.style.minWidth = `${r.width}px`;
        const h = menu.offsetHeight;
        const below = window.innerHeight - r.bottom;
        const top = below < h + 12 && r.top > below ? r.top - h - 6 : r.bottom + 6;
        menu.style.top = `${Math.max(8, top)}px`;
        menu.style.left = `${Math.min(r.left, window.innerWidth - menu.offsetWidth - 8)}px`;
      };
      place();
      openSelect = { trigger, menu, backdrop, place };
      trigger.setAttribute('aria-expanded', 'true');
      const sel = items[flat.indexOf(current)] || items[0];
      if (searchInput) {
        sel.scrollIntoView({ block: 'nearest' });
        if (!sheet) searchInput.focus({ preventScroll: true }); else menu.focus({ preventScroll: true });
      } else sel.focus({ preventScroll: true });
    }

    trigger.addEventListener('click', open);
    trigger.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); open(); }
    });
    return { el: trigger, get value() { return current.value; } };
  }

  /* ---------- seletor de arte do catálogo (modal) ---------- */
  function createArtPicker(onPick) {
    const d = el('dialog', { class: 'picker-dialog', 'aria-labelledby': 'picker-title' });
    d.innerHTML = `
      <header class="picker-head">
        <div><p class="eyebrow">Arte do catálogo</p><h2 id="picker-title">Escolha o modelo</h2></div>
        <button class="dialog-close" type="button" data-close aria-label="Fechar"><svg aria-hidden="true"><use href="#i-close"></use></svg></button>
      </header>
      <div class="picker-tools">
        <label class="search"><svg aria-hidden="true"><use href="#i-search"></use></svg><input type="search" placeholder="Busque por tema, cor, esporte ou código…" aria-label="Buscar arte" autocomplete="off"></label>
        <div class="chips" role="toolbar" aria-label="Categorias"></div>
      </div>
      <div class="picker-body"><p class="results-count"></p><div class="picker-grid"></div><div class="center picker-more"><button type="button" class="btn btn-ghost btn-small">Carregar mais</button></div></div>`;
    document.body.append(d);
    const input = $('input', d), chips = $('.chips', d), gridEl = $('.picker-grid', d), countEl = $('.results-count', d), more = $('.picker-more', d);
    const st = { q: '', cat: '', limit: 36 };
    const ordered = pickDiverse(catalog, catalog.length);
    const pool = ordered.concat(catalog.filter((i) => !ordered.includes(i)));
    const idx = new Map(pool.map((i) => [i, norm(`${i.name} ${(i.categories || []).join(' ')} ${code(i)}`)]));
    [['', 'Todos'], ...CATEGORY_ORDER.filter((c) => catalog.some((i) => i.categories?.includes(c))).map((c) => [c, c])]
      .forEach(([v, l]) => chips.append(el('button', { type: 'button', class: 'chip', dataset: { cat: v } }, l)));
    let selectedId = null;

    function render() {
      const terms = norm(st.q).split(' ').filter(Boolean);
      const items = pool.filter((i) => (!st.cat || i.categories?.includes(st.cat)) && terms.every((t) => idx.get(i).includes(t)));
      gridEl.replaceChildren(...items.slice(0, st.limit).map((item) => {
        const b = el('button', { type: 'button', class: 'pick', 'aria-pressed': String(item.id === selectedId) },
          productImage(item), el('span', {}, displayName(item.name)), el('small', {}, code(item)));
        b.addEventListener('click', () => { selectedId = item.id; d.close(); onPick(item); });
        return b;
      }));
      countEl.textContent = `${items.length.toLocaleString('pt-BR')} modelo${items.length === 1 ? '' : 's'}`;
      more.hidden = items.length <= st.limit;
      $$('.chip', chips).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.cat === st.cat)));
    }
    let t;
    input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { st.q = input.value.trim(); st.limit = 36; render(); }, 150); });
    chips.addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (c) { st.cat = c.dataset.cat; st.limit = 36; render(); } });
    $('button', more).addEventListener('click', () => { st.limit += 36; render(); });
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    return {
      open(currentId) { selectedId = currentId; render(); d.showModal(); $('.picker-body', d).scrollTop = 0; if (window.matchMedia('(min-width: 641px)').matches) input.focus(); },
    };
  }

  /* ---------- simulador de orçamento (arte por item) ---------- */
  const quoteForm = $('#quote-form');
  if (quoteForm) {
    const itemsBox = $('#quote-items');
    const pieces = prices.pecas.flatMap((g) => g.itens.map(([n, v]) => ({ key: `${g.grupo}|${n}`, group: g.grupo, name: n, price: v })));
    const plus = (v) => (v ? `+ ${brl(v)}` : 'incluso');
    const items = [];
    let uid = 0;
    let pickingFor = null;
    const picker = createArtPicker((art) => {
      if (!pickingFor) return;
      pickingFor.art = { mode: 'catalogo', item: art };
      pickingFor.error = false;
      paintAll();
    });

    const label = (it) => `Item ${items.indexOf(it) + 1}`;
    // resolve a arte efetiva (seguindo "mesma arte do item X")
    function resolveArt(it, seen = new Set()) {
      if (it.art.mode !== 'igual') return it;
      const ref = items.find((x) => x.id === it.art.ref);
      if (!ref || seen.has(ref.id)) return null;
      seen.add(it.id);
      return resolveArt(ref, seen);
    }

    function artSelect(it) {
      const others = items.filter((x) => x !== it && x.art.mode !== 'igual');
      const groups = [{ options: [
        { value: 'catalogo', label: 'Arte do catálogo', meta: 'sem custo' },
        { value: 'personalizada', label: 'Arte personalizada', meta: `+ ${brl(prices.criacaoArte)}` },
        ...others.map((x) => ({ value: `igual:${x.id}`, label: `Mesma arte do ${label(x)}`, meta: 'sem custo' })),
      ] }];
      const value = it.art.mode === 'igual' ? `igual:${it.art.ref}` : it.art.mode;
      return customSelect({
        label: 'Arte',
        groups,
        value,
        onChange: (v) => {
          if (v.startsWith('igual:')) it.art = { mode: 'igual', ref: Number(v.slice(6)) };
          else if (v === 'personalizada') it.art = { mode: 'personalizada', idea: it.art.idea || '' };
          else { it.art = { mode: 'catalogo', item: it.art.item || null }; if (!it.art.item) { pickingFor = it; picker.open(null); } }
          it.error = false;
          paintAll();
        },
      });
    }

    function renderItem(it) {
      const n = items.indexOf(it) + 1;
      const card = el('article', { class: `q-item${it.error ? ' has-error' : ''}`, 'aria-label': `Item ${n}` });
      const eff = resolveArt(it);

      // --- arte
      const thumb = el('button', { type: 'button', class: 'q-art-thumb', 'aria-label': 'Escolher arte do catálogo' });
      let title, sub;
      if (it.art.mode === 'personalizada') {
        thumb.append(svgIcon('i-pen')); thumb.disabled = true;
        title = 'Arte personalizada'; sub = `Criação de arte · + ${brl(prices.criacaoArte)}`;
      } else if (it.art.mode === 'igual') {
        thumb.disabled = true;
        if (eff?.art.mode === 'catalogo' && eff.art.item) thumb.append(productImage(eff.art.item));
        else if (eff?.art.mode === 'personalizada') thumb.append(svgIcon('i-pen'));
        else thumb.append(el('span', { class: 'q-plus' }, '='));
        title = `Mesma arte do ${eff ? label(eff) : 'item'}`;
        sub = eff?.art.mode === 'catalogo' && eff.art.item ? `${displayName(eff.art.item.name)} · ${code(eff.art.item)}` : eff?.art.mode === 'personalizada' ? 'Arte personalizada' : 'Escolha a arte no item de origem';
      } else if (it.art.item) {
        thumb.append(productImage(it.art.item));
        title = displayName(it.art.item.name); sub = `${code(it.art.item)} · sem custo`;
      } else {
        thumb.append(el('span', { class: 'q-plus' }, '+'));
        title = 'Escolha a arte'; sub = `${catalog.length.toLocaleString('pt-BR')} modelos no catálogo`;
      }
      thumb.addEventListener('click', () => { pickingFor = it; picker.open(it.art.item?.id); });
      const artText = el('div', { class: 'q-art-text' }, el('b', {}, title), el('small', {}, sub));
      if (it.art.mode === 'catalogo') {
        artText.append(el('button', { type: 'button', class: 'link-btn', onclick: () => { pickingFor = it; picker.open(it.art.item?.id); } }, it.art.item ? 'Trocar arte' : 'Abrir catálogo'));
      }
      const artSel = artSelect(it);
      const artRow = el('div', { class: 'q-art' }, thumb, artText, el('div', { class: 'q-art-mode' }, el('span', {}, 'Tipo de arte'), artSel.el));

      // --- peça
      const pieceSel = customSelect({
        label: 'Peça',
        search: true,
        groups: prices.pecas.map((g) => ({ label: g.grupo, options: g.itens.map(([nm, v]) => ({ value: `${g.grupo}|${nm}`, label: nm, meta: brl(v) })) })),
        value: it.piece,
        onChange: (v) => { it.piece = v; update(); },
      });
      const fabricSel = customSelect({
        label: 'Tecido',
        groups: [
          { label: 'Sem adicional', options: prices.tecidos.filter(([, v]) => !v).map(([nm, v]) => ({ value: nm, label: nm, meta: plus(v) })) },
          { label: 'Adicional por peça', options: prices.tecidos.filter(([, v]) => v).map(([nm, v]) => ({ value: nm, label: nm, meta: plus(v) })) },
        ].filter((g) => g.options.length),
        value: it.fabric,
        onChange: (v) => { it.fabric = v; update(); },
      });
      const patchSel = customSelect({
        label: 'Patch',
        groups: [{ options: [{ value: '', label: 'Sem patch', meta: '' }, ...prices.patch.map(([nm, v]) => ({ value: nm, label: nm, meta: plus(v) }))] }],
        value: it.patch,
        onChange: (v) => { it.patch = v; update(); },
      });
      const qty = el('input', { type: 'number', min: 1, value: it.qty, inputmode: 'numeric', 'aria-label': 'Quantidade' });
      qty.addEventListener('input', () => { it.qty = Math.max(1, parseInt(qty.value, 10) || 1); update(); });
      const step = (d) => el('button', { type: 'button', class: 'q-step', 'aria-label': d > 0 ? 'Mais' : 'Menos', onclick: () => { it.qty = Math.max(1, it.qty + d); qty.value = it.qty; update(); } }, d > 0 ? '+' : '−');
      const fields = el('div', { class: 'q-fields' },
        el('div', { class: 'field f-piece' }, el('span', {}, 'Peça'), pieceSel.el),
        el('div', { class: 'field' }, el('span', {}, 'Tecido'), fabricSel.el),
        el('div', { class: 'field' }, el('span', {}, 'Patch'), patchSel.el),
        el('label', { class: 'field f-qty' }, el('span', {}, 'Quantidade'), el('div', { class: 'q-qty' }, step(-1), qty, step(1))));

      const head = el('header', { class: 'q-head' },
        el('span', { class: 'q-num' }, String(n).padStart(2, '0')),
        el('h3', {}, `Item ${n}`),
        el('output', { class: 'q-sub', dataset: { sub: it.id } }),
        items.length > 1 ? el('button', { type: 'button', class: 'q-remove', 'aria-label': `Remover item ${n}`, onclick: () => removeItem(it) }, svgIcon('i-close')) : null);

      card.append(head, artRow);
      if (it.art.mode === 'personalizada') {
        const ta = el('textarea', { rows: 2, placeholder: 'Conte sua ideia: cores, escudo, nome do time, referências… (opcional)', 'aria-label': `Ideia para a arte do item ${n}` });
        ta.value = it.art.idea || '';
        ta.addEventListener('input', () => { it.art.idea = ta.value; });
        card.append(el('div', { class: 'q-idea' }, ta));
      }
      if (it.error) card.append(el('p', { class: 'q-error', role: 'alert' }, 'Escolha a arte deste item.'));
      card.append(fields);
      return card;
    }

    function paintAll() {
      // referências quebradas ("mesma arte" de um item que virou "igual" ou foi removido) voltam para catálogo
      items.forEach((it) => { if (it.art.mode === 'igual' && !resolveArt(it)) it.art = { mode: 'catalogo', item: null }; });
      itemsBox.replaceChildren(...items.map(renderItem));
      update();
    }

    function addItem(init = {}) {
      const prev = items[items.length - 1];
      const it = {
        id: ++uid,
        piece: init.piece || pieces[0].key,
        fabric: init.fabric || prev?.fabric || prices.tecidos[0][0],
        patch: init.patch ?? prev?.patch ?? '',
        qty: init.qty || prev?.qty || 10,
        art: init.art || { mode: 'catalogo', item: null },
        error: false,
      };
      items.push(it);
      paintAll();
      return it;
    }

    function removeItem(it) {
      items.splice(items.indexOf(it), 1);
      paintAll();
    }

    function compute() {
      let total = 0;
      const lines = items.map((it) => {
        const p = pieces.find((x) => x.key === it.piece);
        const f = prices.tecidos.find(([nm]) => nm === it.fabric);
        const pt = prices.patch.find(([nm]) => nm === it.patch);
        const unit = p.price + (f ? f[1] : 0) + (pt ? pt[1] : 0);
        const artFee = it.art.mode === 'personalizada' ? prices.criacaoArte : 0;
        const sub = unit * it.qty;
        total += sub + artFee;
        return { it, p, fabric: f?.[0], patch: pt?.[0], unit, sub, artFee };
      });
      return { lines, total };
    }

    function update() {
      const { lines, total } = compute();
      const list = $('#sum-list');
      list.replaceChildren(...lines.flatMap((l) => {
        const n = items.indexOf(l.it) + 1;
        const rows = [el('li', {}, el('span', {}, el('b', {}, `${n}.`), ` ${l.it.qty}× ${l.p.name}`, el('small', {}, [l.fabric, l.patch].filter(Boolean).join(' · '))), el('em', {}, brl(l.sub)))];
        if (l.artFee) rows.push(el('li', { class: 'sum-art' }, el('span', {}, `Criação de arte · item ${n}`), el('em', {}, brl(l.artFee))));
        return rows;
      }));
      lines.forEach((l) => { const o = $(`[data-sub="${l.it.id}"]`, itemsBox); if (o) o.textContent = `${l.it.qty} × ${brl(l.unit)} = ${brl(l.sub)}`; });
      $('#quote-total').textContent = brl(total);
      $('#quote-error').hidden = true;
      return { lines, total };
    }

    $('#quote-add').addEventListener('click', () => {
      const it = addItem();
      requestAnimationFrame(() => itemsBox.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return it;
    });

    quoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const missing = items.filter((it) => { const eff = resolveArt(it); return !eff || (eff.art.mode === 'catalogo' && !eff.art.item); });
      if (missing.length) {
        missing.forEach((it) => { it.error = true; });
        paintAll();
        const err = $('#quote-error');
        err.textContent = missing.length === 1 ? `Falta escolher a arte do ${label(missing[0])}.` : `Falta escolher a arte de ${missing.length} itens.`;
        err.hidden = false;
        $('.q-item.has-error', itemsBox)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const { lines, total } = compute();
      const artText = (it) => {
        const eff = resolveArt(it);
        if (it.art.mode === 'igual') return `mesma arte do ${label(eff)}`;
        if (it.art.mode === 'personalizada') return `arte personalizada (criação ${brl(prices.criacaoArte)})${it.art.idea?.trim() ? ` — ideia: ${it.art.idea.trim()}` : ''}`;
        return `${displayName(it.art.item.name)} (${code(it.art.item)})`;
      };
      const txt = ['Olá! Montei este orçamento no site da Obsidian:', '']
        .concat(lines.flatMap((l) => {
          const n = items.indexOf(l.it) + 1;
          return [
            `*Item ${n}* — ${l.it.qty}x ${l.p.name} (${l.p.group})`,
            `Arte: ${artText(l.it)}`,
            `Tecido: ${l.fabric}${l.patch ? ` · Patch: ${l.patch}` : ''}`,
            `Subtotal: ${brl(l.sub + l.artFee)}`,
            '',
          ];
        }))
        .concat([`*Total estimado: ${brl(total)}*`]).join('\n');
      window.open(whatsappUrl(txt), '_blank', 'noopener');
    });

    // API usada pelos cartões de preço
    window.OBSIDIAN_QUOTE = {
      addPiece(key) {
        const only = items.length === 1 && items[0];
        const fresh = only && only.art.mode === 'catalogo' && !only.art.item;
        let target;
        if (fresh) { only.piece = key; paintAll(); target = itemsBox.firstElementChild; }
        else { addItem({ piece: key }); target = itemsBox.lastElementChild; }
        $('#orcamento').scrollIntoView({ behavior: 'smooth' });
        target?.classList.add('flash');
        setTimeout(() => target?.classList.remove('flash'), 1400);
      },
    };

    // pré-seleção vinda do catálogo: ?arte=ID ou ?artes=ID1,ID2
    const q = new URLSearchParams(location.search);
    const ids = [...(q.get('artes') || '').split(','), q.get('arte') || ''].map((x) => x.trim()).filter(Boolean);
    const preset = [...new Set(ids)].map((id) => catalog.find((i) => i.id === id)).filter(Boolean);
    if (preset.length) {
      preset.forEach((art) => addItem({ art: { mode: 'catalogo', item: art } }));
      requestAnimationFrame(() => $('#orcamento')?.scrollIntoView({ behavior: 'smooth' }));
    } else addItem();
  }

  /* ---------- CATÁLOGO ---------- */
  const grid = $('#catalog-grid');
  if (grid) {
    const pageSize = Number(config.catalogPageSize) || 24;
    const params = new URLSearchParams(location.search);
    const state = {
      query: params.get('busca') || '',
      cat: params.get('categoria') || '',
      limit: pageSize,
    };
    const selected = new Map();
    const searchInput = $('#catalog-search-input');
    const chipsBox = $('#catalog-chips');
    const count = $('#catalog-result-count');
    const empty = $('#catalog-empty');
    const moreWrap = $('#catalog-load-more-wrap');
    const bar = $('#selection-bar');
    const dialog = $('#product-dialog');
    let current = null;
    $('#catalog-total').textContent = catalog.length.toLocaleString('pt-BR');
    searchInput.value = state.query;

    const ordered = pickDiverse(catalog, catalog.length);
    const leftovers = catalog.filter((i) => !ordered.includes(i));
    const base = ordered.concat(leftovers);
    const index = new Map(base.map((i) => [i, norm(`${i.name} ${(i.categories || []).join(' ')} ${code(i)}`)]));

    const cats = [['', 'Todos'], ...CATEGORY_ORDER.filter((c) => catalog.some((i) => i.categories?.includes(c))).map((c) => [c, c])];
    cats.forEach(([value, label]) => chipsBox.append(el('button', { type: 'button', class: 'chip', dataset: { cat: value } }, label)));

    function syncUrl() {
      const p = new URLSearchParams();
      if (state.query) p.set('busca', state.query);
      if (state.cat) p.set('categoria', state.cat);
      history.replaceState(null, '', `${location.pathname}${p.toString() ? `?${p}` : ''}`);
    }

    const isSel = (i) => selected.has(i.id);
    const toggle = (i) => { isSel(i) ? selected.delete(i.id) : selected.set(i.id, i); renderBar(); };

    function filtered() {
      const terms = norm(state.query).split(' ').filter(Boolean);
      return base.filter((i) => (!state.cat || i.categories?.includes(state.cat))
        && terms.every((t) => index.get(i).includes(t)));
    }

    function render() {
      const items = filtered();
      grid.replaceChildren(...items.slice(0, state.limit).map((i) => productCard(i, { onOpen: openDialog, selectable: true, isSelected: isSel, onToggle: toggle })));
      reveal(grid);
      $$('.chip', chipsBox).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.cat === state.cat)));
      count.textContent = `${items.length.toLocaleString('pt-BR')} modelo${items.length === 1 ? '' : 's'}${state.cat ? ` em ${state.cat}` : ''}`;
      empty.hidden = items.length > 0;
      moreWrap.hidden = items.length <= state.limit;
      syncUrl();
    }

    function renderBar() {
      bar.hidden = selected.size === 0;
      $('#selection-count').textContent = selected.size;
      const list = [...selected.values()].map((i) => `• ${displayName(i.name)} (${code(i)})`).join('\n');
      const qs = $('#selection-quote');
      if (qs) qs.href = `index.html?artes=${[...selected.keys()].join(',')}#orcamento`;
      $('#selection-send').href = whatsappUrl(`Olá! Selecionei estes modelos no site da Obsidian:\n\n${list}\n\nGostaria de um orçamento.`);
      if (current) $('#dialog-select').textContent = isSel(current) ? 'Remover da seleção' : 'Adicionar à seleção';
    }

    function openDialog(item) {
      current = item;
      const img = $('#dialog-image');
      img.src = item.image;
      img.alt = displayName(item.name);
      const thumbs = $('#dialog-thumbs');
      const all = [item.image, ...(item.gallery || [])];
      thumbs.replaceChildren(...(all.length > 1 ? all.map((src, n) => {
        const b = el('button', { type: 'button', 'aria-label': `Imagem ${n + 1}`, 'aria-pressed': String(n === 0) }, el('img', { src, alt: '', loading: 'lazy' }));
        b.addEventListener('click', () => { img.src = src; $$('button', thumbs).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); });
        return b;
      }) : []));
      $('#dialog-category').textContent = (item.categories || []).join(' · ');
      $('#dialog-title').textContent = displayName(item.name);
      $('#dialog-code').textContent = `Código ${code(item)}`;
      $('#dialog-whatsapp').href = whatsappUrl(modelMessage(item));
      $('#dialog-quote').href = `index.html?arte=${encodeURIComponent(item.id)}#orcamento`;
      renderBar();
      dialog.showModal();
    }

    $('#dialog-select').addEventListener('click', () => { if (current) { toggle(current); render(); } });
    dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target.closest('[data-close]')) dialog.close(); });

    let t;
    searchInput.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { state.query = searchInput.value.trim(); state.limit = pageSize; render(); }, 160); });
    $('#catalog-search').addEventListener('submit', (e) => { e.preventDefault(); searchInput.blur(); });
    chipsBox.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      state.cat = chip.dataset.cat; state.limit = pageSize; render();
    });
    $('#catalog-load-more').addEventListener('click', () => { state.limit += pageSize; render(); });
    $('#selection-clear').addEventListener('click', () => { selected.clear(); renderBar(); render(); });

    render();
    renderBar();

    const deepModel = params.get('modelo');
    const deepItem = deepModel && catalog.find((i) => i.id === deepModel);
    if (deepItem) openDialog(deepItem);
    dialog.addEventListener('close', () => {
      if (new URLSearchParams(location.search).has('modelo')) syncUrl();
    });
  }

  reveal();
})();
