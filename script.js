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

  const priceBoard = $('#price-board');
  if (priceBoard) {
    const row = (name, value, plus) => el('li', {}, el('span', {}, name), el('i', { 'aria-hidden': 'true' }), el('b', {}, `${plus && value ? '+ ' : ''}${brl(value)}`));
    const block = (title, rows, note, plus) => el('div', { class: 'price-block' },
      el('h3', {}, title, note ? el('small', {}, note) : null),
      el('ul', {}, rows.map(([n, v]) => row(n, v, plus))));
    const cols = el('div', { class: 'price-cols' });
    prices.pecas.forEach((g) => cols.append(block(g.grupo, g.itens)));
    const extras = el('div', { class: 'price-cols price-extras' },
      block('Tecidos', prices.tecidos, 'adicional por peça', true),
      el('div', {}, block('Patch', prices.patch, 'adicional por peça', true),
        el('div', { class: 'price-art' }, el('span', {}, 'Criação de arte'), el('b', {}, brl(prices.criacaoArte)))));
    priceBoard.append(cols, extras, el('p', { class: 'price-foot' }, prices.prazo));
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
  function customSelect({ label, groups, value, onChange }) {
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
      groups.forEach((g) => {
        if (g.label) menu.append(el('p', { class: 'csel-group' }, g.label));
        g.options.forEach((o) => {
          const item = el('button', { type: 'button', class: 'csel-opt', role: 'option', 'aria-selected': String(o === current), tabindex: '-1' },
            el('span', {}, o.label), o.meta ? el('small', {}, o.meta) : null);
          item.addEventListener('click', () => choose(o));
          items.push(item);
          menu.append(item);
        });
      });
      menu.addEventListener('keydown', (e) => {
        const i = items.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); items[Math.min(items.length - 1, i + 1)].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); items[Math.max(0, i - 1)].focus(); }
        else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
        else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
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
      (items[flat.indexOf(current)] || items[0]).focus({ preventScroll: true });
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

  /* ---------- simulador de orçamento ---------- */
  const quoteForm = $('#quote-form');
  if (quoteForm) {
    const linesBox = $('#quote-lines');
    const pieces = prices.pecas.flatMap((g) => g.itens.map(([n, v]) => ({ group: g.grupo, name: n, price: v })));
    const art = { mode: 'catalogo', item: null };
    const plus = (v) => (v ? `+ ${brl(v)}` : 'incluso');

    $('#art-custom-price').textContent = `+ ${brl(prices.criacaoArte)}`;
    $('#art-catalog-count').textContent = catalog.length.toLocaleString('pt-BR');

    const picker = createArtPicker((item) => { art.mode = 'catalogo'; art.item = item; paintArt(); update(); });

    function paintArt() {
      $$('.art-opt', quoteForm).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === art.mode)));
      const thumb = $('#art-thumb');
      const title = $('#art-catalog-title');
      const sub = $('#art-catalog-sub');
      if (art.item) {
        thumb.replaceChildren(productImage(art.item));
        title.textContent = displayName(art.item.name);
        sub.textContent = `${code(art.item)} · trocar arte`;
      } else {
        thumb.replaceChildren(el('span', { class: 'art-thumb-empty', 'aria-hidden': 'true' }, '+'));
        title.textContent = 'Arte do catálogo';
        sub.innerHTML = `Escolha entre <b>${catalog.length.toLocaleString('pt-BR')}</b> modelos`;
      }
      $('#art-custom-box').hidden = art.mode !== 'personalizada';
      $('#art-error').hidden = true;
    }

    $('#art-opt-catalogo').addEventListener('click', () => {
      art.mode = 'catalogo';
      paintArt(); update();
      picker.open(art.item?.id);
    });
    $('#art-opt-personalizada').addEventListener('click', () => { art.mode = 'personalizada'; paintArt(); update(); $('#art-idea').focus(); });

    function addLine() {
      const line = el('div', { class: 'quote-line' });
      const pieceSel = customSelect({
        label: 'Peça',
        groups: prices.pecas.map((g) => ({ label: g.grupo, options: g.itens.map(([n, v]) => ({ value: `${g.grupo}|${n}`, label: n, meta: brl(v) })) })),
        onChange: update,
      });
      const fabricSel = customSelect({
        label: 'Tecido',
        groups: [
          { label: 'Sem adicional', options: prices.tecidos.filter(([, v]) => !v).map(([n, v]) => ({ value: n, label: n, meta: plus(v) })) },
          { label: 'Adicional por peça', options: prices.tecidos.filter(([, v]) => v).map(([n, v]) => ({ value: n, label: n, meta: plus(v) })) },
        ].filter((g) => g.options.length),
        onChange: update,
      });
      const patchSel = customSelect({
        label: 'Patch',
        groups: [{ options: [{ value: '', label: 'Sem patch', meta: '' }, ...prices.patch.map(([n, v]) => ({ value: n, label: n, meta: plus(v) }))] }],
        onChange: update,
      });
      const qty = el('input', { type: 'number', min: 1, value: 10, inputmode: 'numeric', 'aria-label': 'Quantidade' });
      const sub = el('output', { class: 'line-sub' });
      const remove = el('button', { type: 'button', class: 'line-remove', 'aria-label': 'Remover peça' }, '×');
      line.append(
        el('div', { class: 'field' }, el('span', {}, 'Peça'), pieceSel.el),
        el('div', { class: 'field' }, el('span', {}, 'Tecido'), fabricSel.el),
        el('div', { class: 'field' }, el('span', {}, 'Patch'), patchSel.el),
        el('label', { class: 'field qty' }, el('span', {}, 'Qtd.'), qty),
        sub, remove);
      line._sel = { piece: pieceSel, fabric: fabricSel, patch: patchSel, qty };
      remove.addEventListener('click', () => { if (linesBox.children.length > 1) { line.remove(); update(); } });
      qty.addEventListener('input', update);
      linesBox.append(line);
      update();
    }

    function readLines() {
      return $$('.quote-line', linesBox).map((line) => {
        const s = line._sel;
        const [group, name] = s.piece.value.split('|');
        const p = pieces.find((x) => x.group === group && x.name === name);
        const f = prices.tecidos.find(([n]) => n === s.fabric.value);
        const pt = prices.patch.find(([n]) => n === s.patch.value);
        const qty = Math.max(1, parseInt(s.qty.value, 10) || 1);
        const unit = p.price + (f ? f[1] : 0) + (pt ? pt[1] : 0);
        return { line, piece: p, fabric: f?.[0], patch: pt?.[0], qty, unit, total: unit * qty };
      });
    }

    function update() {
      const lines = readLines();
      lines.forEach((l) => { $('.line-sub', l.line).textContent = `${l.qty} × ${brl(l.unit)} = ${brl(l.total)}`; });
      const artFee = art.mode === 'personalizada' ? prices.criacaoArte : 0;
      const total = lines.reduce((s, l) => s + l.total, 0) + artFee;
      $('#quote-total').textContent = brl(total);
      $('#quote-art-line').textContent = artFee ? `inclui criação de arte (${brl(artFee)})` : '';
      return { lines, total, artFee };
    }

    $('#quote-add').addEventListener('click', addLine);
    quoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (art.mode === 'catalogo' && !art.item) {
        $('#art-error').hidden = false;
        picker.open(null);
        return;
      }
      const { lines, total, artFee } = update();
      const idea = $('#art-idea').value.trim();
      const artLines = art.mode === 'catalogo'
        ? [`Arte: ${displayName(art.item.name)} (${code(art.item)})`]
        : [`Arte: personalizada — criação de arte ${brl(artFee)}`].concat(idea ? [`Ideia: ${idea}`] : []);
      const txt = ['Olá! Fiz uma simulação no site da Obsidian:', '', ...artLines, '']
        .concat(lines.map((l) => `• ${l.qty}x ${l.piece.name} (${l.piece.group}) — tecido ${l.fabric}${l.patch ? `, ${l.patch}` : ''} — ${brl(l.total)}`))
        .concat(['', `Total estimado: ${brl(total)}`]).join('\n');
      window.open(whatsappUrl(txt), '_blank', 'noopener');
    });

    const preset = new URLSearchParams(location.search).get('arte');
    const presetItem = preset && catalog.find((i) => i.id === preset);
    if (presetItem) {
      art.item = presetItem;
      requestAnimationFrame(() => $('#orcamento')?.scrollIntoView({ behavior: 'smooth' }));
    }
    paintArt();
    addLine();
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
