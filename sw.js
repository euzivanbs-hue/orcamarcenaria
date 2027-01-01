/*
  OrçaMarcenaria — service worker v1.
  Não armazena páginas, sessões, respostas da API, dados de clientes,
  documentos, informações de pagamento ou licenças no Cache Storage.
  Somente a navegação principal é tratada, sempre pela rede.
*/
"use strict";
self.addEventListener("install", function (evento) {
  evento.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", function (evento) {
  evento.waitUntil(self.clients.claim());
});

const ESCOPO = new URL(self.registration.scope);
const INDEX = new URL("index.html", ESCOPO).pathname;
const OFFLINE = `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#111111"><title>OrçaMarcenaria — Sem conexão</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:24px;min-height:100vh;display:grid;place-items:center;background:#111;color:#f5f5f5;font:16px Arial,sans-serif}.painel{max-width:440px;width:100%;padding:28px;background:#1c1c1c;border:1px solid #444;border-radius:12px}h1{margin:0 0 16px;color:#d4af37;font-size:24px}h2{font-size:19px}p{line-height:1.6;color:#ccc}button{margin-top:12px;border:0;border-radius:7px;background:#d4af37;color:#111;font-weight:bold;font-size:16px;padding:13px 18px;cursor:pointer;width:100%}
</style></head>
<body><main class="painel"><h1>✦ OrçaMarcenaria</h1><h2>Não foi possível conectar</h2>
<p>Confira a sua conexão com a internet. Para proteger seus registros, o aplicativo não exibe dados desatualizados quando está sem conexão.</p>
<button type="button" onclick="location.reload()">Tentar novamente</button></main></body></html>`;

self.addEventListener("fetch", function (evento) {
  const req = evento.request;
  if (req.method !== "GET" || req.mode !== "navigate") return;
  const url = new URL(req.url);
  if (url.origin !== ESCOPO.origin || (url.pathname !== ESCOPO.pathname && url.pathname !== INDEX)) return;

  // Mantém a URL e seus parâmetros originais (inclusive retornos do checkout).
  // Não faz cache do HTML, para não misturar versões nem exibir dados antigos.
  evento.respondWith(fetch(req, {cache: "no-store"}).catch(function () {
    return new Response(OFFLINE, {
      status: 503,
      statusText: "Service Unavailable",
      headers: {"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}
    });
  }));
});
