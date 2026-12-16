// Service worker mínimo (16/12/2026): só torna o LifeTree instalável como app. Não guarda
// nada em cache — os dados continuam só no localStorage do aparelho, e o app sempre vem
// da rede (evita ficar preso numa versão antiga depois de cada publicação).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
