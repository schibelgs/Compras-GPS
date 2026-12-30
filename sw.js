/* Service worker do Controle de Despesas — GitHub Pages e hospedagem HTTPS. */
/* Os arquivos do próprio site são sempre buscados na rede quando há conexão
   (o cache é só reserva para uso offline). Por isso uma versão nova publicada
   aparece sem precisar trocar CACHE_VERSION; troque-o apenas se mudar a lista
   APP_SHELL ou quiser forçar a limpeza do cache antigo. */
const CACHE_VERSION = 'controle-despesas-mobile-v25';
/* O leitor de comprovantes (~15 MB na rede) fica num cache próprio, para não ser
   baixado de novo a cada versão do app. Troque o número só se trocar os arquivos. */
const CACHE_LEITOR = 'leitor-comprovantes-v1';
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './logomarca.png',
  './vendor/manrope/manrope-latin-500-normal.woff2', './vendor/manrope/manrope-latin-700-normal.woff2',
  './vendor/manrope/manrope-latin-800-normal.woff2', './vendor/leaflet/leaflet.css', './vendor/leaflet/leaflet.js', './vendor/chartjs/chart.umd.min.js',
  './vendor/leaflet/images/marker-icon.png', './vendor/leaflet/images/marker-icon-2x.png',
  './vendor/leaflet/images/marker-shadow.png', './vendor/leaflet/images/layers.png', './vendor/leaflet/images/layers-2x.png'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => (key.startsWith('controle-despesas-') && key !== CACHE_VERSION)
      || (key.startsWith('leitor-comprovantes-') && key !== CACHE_LEITOR))
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (request.mode === 'navigate') {
      event.respondWith((async () => {
        const cache = await caches.open(CACHE_VERSION);
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            cache.put('./index.html', response.clone());
            return response;
          }
        } catch (error) {
          /* Sem conexão: tenta a página já armazenada. */
        }
        return (await cache.match(request)) || (await cache.match('./index.html')) || Response.error();
      })());
    } else if (url.pathname.includes('/vendor/')) {
      /* Bibliotecas em vendor/ não mudam entre publicações: cache primeiro. */
      event.respondWith((async () => {
        const cache = await caches.open(url.pathname.includes('/vendor/paddleocr/') ? CACHE_LEITOR : CACHE_VERSION);
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.ok) cache.put(request, response.clone());
          return response;
        } catch (error) {
          return Response.error();
        }
      })());
    } else {
      /* Rede primeiro; se estiver offline, usa a cópia guardada. */
      event.respondWith((async () => {
        const cache = await caches.open(CACHE_VERSION);
        try {
          const response = await fetch(request);
          if (response && response.ok) cache.put(request, response.clone());
          return response;
        } catch (error) {
          return (await cache.match(request)) || Response.error();
        }
      })());
    }
    return;
  }

  /* Cache sob demanda de bibliotecas, folhas de estilo e imagens externas. */
  if (['script', 'style', 'image', 'font'].includes(request.destination)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_VERSION);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === 'opaque')) cache.put(request, response.clone());
        return response;
      } catch (error) {
        return Response.error();
      }
    })());
  }
});
