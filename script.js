(() => {
  'use strict';

  const config = window.OBSIDIAN_CONFIG || {};
  const prices = window.OBSIDIAN_PRICES || { pecas: [], tecidos: [], patch: [] };
  const catalog = Array.isArray(window.OBSIDIAN_CATALOG) ? window.OBSIDIAN_CATALOG : [];
  const deep = new URLSearchParams(location.search).get('ver3d');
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

  /* ---------- visualizador 3D (no próprio site) ---------- */
  let viewer = null;
  let viewerItem = null;
  let viewerDialog = null;
  let viewerModule = null;

  function setUrlParam(key, value) {
    const p = new URLSearchParams(location.search);
    if (value == null) p.delete(key); else p.set(key, value);
    history.replaceState(null, '', `${location.pathname}${p.toString() ? `?${p}` : ''}${location.hash}`);
  }

  function buildViewerDialog() {
    const d = el('dialog', { class: 'viewer-dialog', id: 'viewer-dialog', 'aria-labelledby': 'viewer-title' });
    d.innerHTML = `
      <div class="viewer-stage" id="viewer-stage">
        <div class="viewer-loading" id="viewer-loading"><span class="spinner" aria-hidden="true"></span><span>Carregando 3D…</span></div>
      </div>
      <header class="viewer-top">
        <div><p class="eyebrow">Visualização 3D</p><h2 id="viewer-title"></h2><p class="muted small" id="viewer-code"></p></div>
        <button class="dialog-close" type="button" data-close aria-label="Fechar"><svg aria-hidden="true"><use href="#i-close"></use></svg></button>
      </header>
      <div class="viewer-bar">
        <div class="seg" role="group" aria-label="Vista">
          <button type="button" data-view="frente">Frente</button>
          <button type="button" data-view="lado">Lado</button>
          <button type="button" data-view="costas">Costas</button>
        </div>
        <button type="button" class="seg-btn" id="viewer-rotate" aria-pressed="true"><svg aria-hidden="true"><use href="#i-rotate"></use></svg> Girar</button>
        <a class="btn btn-primary btn-small" id="viewer-whatsapp" href="#" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-whatsapp"></use></svg> Quero este modelo</a>
      </div>
      <p class="viewer-hint">Arraste para girar · role ou use a pinça para aproximar</p>`;
    document.body.append(d);
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    d.addEventListener('close', () => { viewer?.stop(); setUrlParam('ver3d', null); });
    d.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => viewer?.view(b.dataset.view)));
    $('#viewer-rotate', d).addEventListener('click', (e) => {
      const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
      e.currentTarget.setAttribute('aria-pressed', String(on));
      viewer?.setAutoRotate(on);
    });
    return d;
  }

  async function open3d(item) {
    viewerItem = item;
    viewerDialog ||= buildViewerDialog();
    const d = viewerDialog;
    $('#viewer-title', d).textContent = displayName(item.name);
    $('#viewer-code', d).textContent = `Código ${code(item)}`;
    $('#viewer-whatsapp', d).href = whatsappUrl(modelMessage(item));
    const loading = $('#viewer-loading', d);
    loading.hidden = false;
    loading.lastElementChild.textContent = 'Carregando 3D…';
    if (!d.open) {
      $$('dialog[open]').forEach((o) => { if (o !== d) o.close(); });
      d.showModal();
    }
    setUrlParam('ver3d', item.id);
    try {
      viewerModule ||= await import('./viewer3d.js');
      viewer ||= viewerModule.createViewer($('#viewer-stage', d));
      viewer.start();
      await viewer.load(`assets/3d/${item.id}/`);
      if (viewerItem === item) loading.hidden = true;
    } catch (err) {
      console.error(err);
      loading.lastElementChild.textContent = 'Não foi possível carregar o 3D neste navegador.';
    }
  }

  /* ---------- itens globais ---------- */
  $$('.js-whatsapp').forEach((a) => { a.href = whatsappUrl(); a.target = '_blank'; a.rel = 'noopener'; });
  $$('.js-year').forEach((n) => { n.textContent = new Date().getFullYear(); });
  $$('.js-total').forEach((n) => { n.textContent = catalog.length.toLocaleString('pt-BR'); });
  $$('.js-total-3d').forEach((n) => { n.textContent = catalog.filter((i) => i.v3d).length.toLocaleString('pt-BR'); });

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
    media.addEventListener('click', () => (onOpen ? onOpen(item) : open3d(item)));
    if (item.gallery?.[0]) {
      const alt = el('img', { src: item.gallery[0], alt: '', loading: 'lazy', decoding: 'async', class: 'alt', width: 600, height: 600 });
      alt.addEventListener('error', () => alt.remove(), { once: true });
      media.append(alt);
    }
    if (item.v3d) media.append(el('span', { class: 'tag-3d' }, icon('i-cube'), '3D'));
    card.append(media);

    const body = el('div', { class: 'product-body' },
      el('p', { class: 'product-cat' }, category(item)),
      el('h3', {}, displayName(item.name)),
    );
    const actions = el('div', { class: 'product-actions' });
    if (item.v3d) {
      actions.append(el('button', { type: 'button', class: 'mini-btn', onclick: () => open3d(item), 'aria-label': `Girar ${displayName(item.name)} em 3D` }, icon('i-cube'), 'Girar em 3D'));
    }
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
    const picks = pickDiverse(catalog.filter((i) => i.v3d), 3);
    picks.forEach((item, idx) => {
      const card = el('figure', { class: `hero-card hero-card-${idx + 1}` },
        el('button', { type: 'button', onclick: () => open3d(item), 'aria-label': `Girar ${displayName(item.name)} em 3D` }, productImage(item)),
        el('figcaption', {}, el('span', {}, category(item)), el('b', {}, icon('i-cube'), ' 3D')));
      heroVisual.append(card);
    });
  }

  const categoryGrid = $('#category-grid');
  if (categoryGrid) {
    CATEGORY_ORDER.forEach((c) => {
      const items = catalog.filter((i) => (i.categories || []).includes(c));
      if (!items.length) return;
      const cover = items.find((i) => i.v3d) || items[0];
      categoryGrid.append(el('a', { class: 'category-card reveal', href: `catalogo.html?categoria=${encodeURIComponent(c)}` },
        productImage(cover),
        el('span', { class: 'category-info' }, el('b', {}, c), el('small', {}, `${items.length} modelos`))));
    });
  }

  const grid3d = $('#grid-3d');
  if (grid3d) pickDiverse(catalog.filter((i) => i.v3d), 8).forEach((item) => grid3d.append(productCard(item)));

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

  /* ---------- simulador de orçamento ---------- */
  const quoteForm = $('#quote-form');
  if (quoteForm) {
    const linesBox = $('#quote-lines');
    const pieces = prices.pecas.flatMap((g) => g.itens.map(([n, v]) => ({ group: g.grupo, name: n, price: v })));
    $('#quote-art-price').textContent = brl(prices.criacaoArte);

    const opt = (value, label) => el('option', { value }, label);
    function addLine() {
      const piece = el('select', { 'aria-label': 'Peça' });
      prices.pecas.forEach((g) => {
        const og = el('optgroup', { label: g.grupo });
        g.itens.forEach(([n, v]) => og.append(opt(`${g.grupo}|${n}`, `${n} — ${brl(v)}`)));
        piece.append(og);
      });
      const fabric = el('select', { 'aria-label': 'Tecido' }, prices.tecidos.map(([n, v]) => opt(n, `${n}${v ? ` (+${brl(v)})` : ''}`)));
      const patch = el('select', { 'aria-label': 'Patch' }, opt('', 'Sem patch'), prices.patch.map(([n, v]) => opt(n, `${n} (+${brl(v)})`)));
      const qty = el('input', { type: 'number', min: 1, value: 10, inputmode: 'numeric', 'aria-label': 'Quantidade' });
      const sub = el('output', { class: 'line-sub' });
      const remove = el('button', { type: 'button', class: 'line-remove', 'aria-label': 'Remover peça' }, '×');
      const line = el('div', { class: 'quote-line' },
        el('label', {}, el('span', {}, 'Peça'), piece),
        el('label', {}, el('span', {}, 'Tecido'), fabric),
        el('label', {}, el('span', {}, 'Patch'), patch),
        el('label', { class: 'qty' }, el('span', {}, 'Qtd.'), qty),
        sub, remove);
      remove.addEventListener('click', () => { if (linesBox.children.length > 1) { line.remove(); update(); } });
      line.addEventListener('input', update);
      linesBox.append(line);
      update();
    }

    function readLines() {
      return $$('.quote-line', linesBox).map((line) => {
        const [piece, fabric, patch] = $$('select', line);
        const [group, name] = piece.value.split('|');
        const p = pieces.find((x) => x.group === group && x.name === name);
        const f = prices.tecidos.find(([n]) => n === fabric.value);
        const pt = prices.patch.find(([n]) => n === patch.value);
        const qty = Math.max(1, parseInt($('input', line).value, 10) || 1);
        const unit = p.price + (f ? f[1] : 0) + (pt ? pt[1] : 0);
        return { line, piece: p, fabric: f?.[0], patch: pt?.[0], qty, unit, total: unit * qty };
      });
    }

    function update() {
      const lines = readLines();
      lines.forEach((l) => { $('.line-sub', l.line).textContent = `${l.qty} × ${brl(l.unit)} = ${brl(l.total)}`; });
      const total = lines.reduce((s, l) => s + l.total, 0) + ($('#quote-art').checked ? prices.criacaoArte : 0);
      $('#quote-total').textContent = brl(total);
      return { lines, total };
    }

    $('#quote-add').addEventListener('click', addLine);
    $('#quote-art').addEventListener('change', update);
    quoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const { lines, total } = update();
      const txt = ['Olá! Fiz uma simulação no site da Obsidian:', '']
        .concat(lines.map((l) => `• ${l.qty}x ${l.piece.name} (${l.piece.group}) — tecido ${l.fabric}${l.patch ? `, ${l.patch}` : ''} — ${brl(l.total)}`))
        .concat($('#quote-art').checked ? [`• Criação de arte — ${brl(prices.criacaoArte)}`] : [])
        .concat(['', `Total estimado: ${brl(total)}`]).join('\n');
      window.open(whatsappUrl(txt), '_blank', 'noopener');
    });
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
      only3d: params.get('3d') === '1',
      limit: pageSize,
    };
    const selected = new Map();
    const searchInput = $('#catalog-search-input');
    const chipsBox = $('#catalog-chips');
    const only3d = $('#only-3d');
    const count = $('#catalog-result-count');
    const empty = $('#catalog-empty');
    const moreWrap = $('#catalog-load-more-wrap');
    const bar = $('#selection-bar');
    const dialog = $('#product-dialog');
    let current = null;
    $('#catalog-total').textContent = catalog.length.toLocaleString('pt-BR');
    searchInput.value = state.query;
    only3d.checked = state.only3d;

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
      if (state.only3d) p.set('3d', '1');
      const v = new URLSearchParams(location.search).get('ver3d');
      if (v) p.set('ver3d', v);
      history.replaceState(null, '', `${location.pathname}${p.toString() ? `?${p}` : ''}`);
    }

    const isSel = (i) => selected.has(i.id);
    const toggle = (i) => { isSel(i) ? selected.delete(i.id) : selected.set(i.id, i); renderBar(); };

    function filtered() {
      const terms = norm(state.query).split(' ').filter(Boolean);
      return base.filter((i) => (!state.cat || i.categories?.includes(state.cat))
        && (!state.only3d || i.v3d)
        && terms.every((t) => index.get(i).includes(t)));
    }

    function render() {
      const items = filtered();
      grid.replaceChildren(...items.slice(0, state.limit).map((i) => productCard(i, { onOpen: openDialog, selectable: true, isSelected: isSel, onToggle: toggle })));
      reveal(grid);
      $$('.chip', chipsBox).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.cat === state.cat)));
      count.textContent = `${items.length.toLocaleString('pt-BR')} modelo${items.length === 1 ? '' : 's'}${state.cat ? ` em ${state.cat}` : ''}${state.only3d ? ' com 3D' : ''}`;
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
      $('#dialog-3d').hidden = !item.v3d;
      renderBar();
      dialog.showModal();
    }

    $('#dialog-3d').addEventListener('click', () => current && open3d(current));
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
    only3d.addEventListener('change', () => { state.only3d = only3d.checked; state.limit = pageSize; render(); });
    $('#catalog-load-more').addEventListener('click', () => { state.limit += pageSize; render(); });
    $('#selection-clear').addEventListener('click', () => { selected.clear(); renderBar(); render(); });

    render();
    renderBar();
  }

  if (deep) { const it = catalog.find((i) => i.id === deep && i.v3d); if (it) open3d(it); }

  reveal();
})();
