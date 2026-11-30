# Obsidian — Uniformes personalizados

Site estático da Obsidian: catálogo com mais de mil modelos, tabela de preços, simulador de orçamento e pedidos pelo WhatsApp.

## Visualizar localmente

```bash
node tools/local-server.mjs
```

Acesse `http://127.0.0.1:4173`.

## Configurar

Tudo fica em `config.js`:

- `whatsapp`: número com DDI + DDD, só dígitos (ex.: `5511999999999`). Vazio = o WhatsApp abre para escolher o contato.
- `OBSIDIAN_PRICES`: tabela de preços. A tabela do site e o simulador de orçamento são gerados a partir dela.

## Atualizar o catálogo (imagens da Janete Artes)

```bash
npm install
node tools/sync-catalog.mjs
```

O script lê a primeira página de cada categoria configurada em `SOURCES` no próprio arquivo e mantém só peças de vestuário. As imagens são **baixadas, comprimidas e hospedadas no próprio site** (`assets/modelos/<id>/`), porque o servidor da Janete Artes não exibe imagens dentro de outros sites. O resultado é gravado em `catalog-data.js`. Para ter mais modelos, acrescente categorias (slugs de `janeteartes.com/shop/...`) em `SOURCES`.

Se a sua rede usa proxy, rode com `NODE_USE_ENV_PROXY=1`.

## Publicação

O site é publicado pelo GitHub Pages a partir da branch `main` (raiz).
