const config = window.OBSIDIAN_CONFIG || {};
const menuButton = document.querySelector('.menu-button');
const nav = document.querySelector('.main-nav');
menuButton?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
});
nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));

document.getElementById('year').textContent = new Date().getFullYear();

function whatsappUrl(model = '', customText = '') {
  const number = String(config.whatsapp || '').replace(/\D/g, '');
  const text = customText || (model
    ? `Olá! Vi o modelo ${model} no site da Obsidian e gostaria de solicitar um orçamento.`
    : 'Olá! Acessei o site da Obsidian e gostaria de solicitar um orçamento para roupas personalizadas.');
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : '#contato';
}

document.querySelectorAll('.js-whatsapp').forEach(link => {
  link.href = whatsappUrl(link.dataset.model || '');
  if (String(config.whatsapp || '').replace(/\D/g, '')) {
    link.target = '_blank'; link.rel = 'noopener';
  }
});




const catalogSearch = document.getElementById('catalog-search');
const catalogSearchInput = document.getElementById('catalog-search-input');
const catalogExternal = document.getElementById('catalog-external');
const catalogBaseUrl = 'https://www.janeteartes.com/catalogo.php';
const catalogGrid = document.getElementById('catalog-product-grid');
const catalogEmpty = document.getElementById('catalog-empty');
const catalogItems = Array.isArray(window.OBSIDIAN_CATALOG) ? window.OBSIDIAN_CATALOG : [];
const selectedModels = new Set();

function catalogUrl(query = '') {
  const params = new URLSearchParams({ busca: query, limite: '52', pagina: '1' });
  return `${catalogBaseUrl}?${params.toString()}`;
}

function loadCatalog(query = '') {
  const normalizeText = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('pt-BR');
  const normalized = normalizeText(query);
  const visibleItems = catalogItems.filter(item => normalizeText(`${item.name} ${(item.categories || []).join(' ')}`).includes(normalized));
  if (catalogGrid) {
    catalogGrid.replaceChildren(...visibleItems.map(createCatalogCard));
  }
  if (catalogEmpty) catalogEmpty.hidden = visibleItems.length > 0;
  const nextUrl = catalogUrl(query);
  if (catalogExternal) catalogExternal.href = nextUrl;
}

function createCatalogCard(item) {
  const button = document.createElement('button');
  button.className = 'catalog-product-card';
  button.type = 'button';
  button.dataset.selected = String(selectedModels.has(item.name));
  button.setAttribute('aria-pressed', String(selectedModels.has(item.name)));
  button.innerHTML = `<span class="catalog-card-check" aria-hidden="true">✓</span><img src="${item.image}" alt="${item.name}" loading="lazy"><strong>${item.name}</strong><small>${selectedModels.has(item.name) ? 'Selecionada' : 'Selecionar camiseta'}</small>`;
  button.addEventListener('click', () => {
    if (selectedModels.has(item.name)) selectedModels.delete(item.name);
    else selectedModels.add(item.name);
    button.dataset.selected = String(selectedModels.has(item.name));
    button.setAttribute('aria-pressed', String(selectedModels.has(item.name)));
    button.querySelector('small').textContent = selectedModels.has(item.name) ? 'Selecionada' : 'Selecionar camiseta';
    updateSelection();
  });
  return button;
}

function updateSelection() {
  const count = selectedModels.size;
  const label = document.getElementById('selection-count');
  const sendButton = document.getElementById('send-selection');
  if (label) label.textContent = count ? `${count} camiseta${count === 1 ? '' : 's'} selecionada${count === 1 ? '' : 's'}` : 'Nenhuma camiseta selecionada';
  if (sendButton) sendButton.disabled = count === 0;
}

document.querySelectorAll('.catalog-tab').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.catalog-tab').forEach(tab => tab.classList.remove('active'));
    button.classList.add('active');
    const query = button.dataset.catalogQuery || '';
    if (catalogSearchInput) catalogSearchInput.value = query;
    loadCatalog(query);
  });
});

catalogSearch?.addEventListener('submit', event => {
  event.preventDefault();
  document.querySelectorAll('.catalog-tab').forEach(tab => tab.classList.remove('active'));
  loadCatalog(catalogSearchInput?.value || '');
});

document.getElementById('send-selection')?.addEventListener('click', () => {
  if (!selectedModels.size) return;
  const models = [...selectedModels].map((model, index) => `${index + 1}. ${model}`).join('\n');
  const text = `Olá! Selecionei estas camisetas no catálogo da Obsidian:\n\n${models}\n\nGostaria de conversar sobre a personalização e os valores.`;
  const url = whatsappUrl('', text);
  if (url.startsWith('https://')) window.open(url, '_blank', 'noopener');
  else document.getElementById('contato')?.scrollIntoView({ behavior: 'smooth' });
});

loadCatalog();

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add('visible'); });
}, { threshold: .08 });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
