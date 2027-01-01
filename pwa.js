/* OrçaMarcenaria — instalação PWA.
   Separado do código de autenticação, checkout e módulos. */
(function () {
  "use strict";
  let instalacaoPendente = null;
  let instalando = false;
  let instaladoNestaSessao = false;
  const modoInstalado = window.matchMedia("(display-mode: standalone)");

  function estaInstalado() {
    return instaladoNestaSessao || modoInstalado.matches || navigator.standalone === true;
  }

  function atualizarBotao() {
    const botao = document.getElementById("pwaInstallButton");
    if (!botao) return;
    botao.classList.toggle("hidden", estaInstalado());
    botao.disabled = instalando;
  }

  function fecharAjuda() {
    const dialog = document.getElementById("pwaHelpDialog");
    if (!dialog) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }

  function mostrarAjuda() {
    const dialog = document.getElementById("pwaHelpDialog");
    const intro = document.getElementById("pwaHelpIntro");
    const lista = document.getElementById("pwaHelpSteps");
    if (!dialog || !intro || !lista) return;
    const ua = navigator.userAgent || "";
    const android = /Android/i.test(ua);
    const apple = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    let etapas;
    if (android) {
      intro.textContent = "Se esta página estiver aberta dentro do WhatsApp ou outro aplicativo, abra o endereço no Google Chrome.";
      etapas = [
        "No Chrome, toque nos três pontos (menu) no canto superior direito.",
        "Escolha Instalar app ou Adicionar à tela inicial, conforme a opção disponível.",
        "Confirme e procure o ícone preto e dourado na tela inicial."
      ];
    } else if (apple) {
      intro.textContent = "Abra este endereço no Safari.";
      etapas = [
        "Toque no botão Compartilhar.",
        "Escolha Adicionar à Tela de Início.",
        "Confirme a adição do OrçaMarcenaria."
      ];
    } else {
      intro.textContent = "Você pode instalar o OrçaMarcenaria em um navegador compatível.";
      etapas = [
        "No Chrome ou Edge, procure o ícone de instalação na barra de endereços ou a opção de instalação no menu.",
        "Se a opção não aparecer, use um navegador atualizado ou continue pelo site normalmente."
      ];
    }
    lista.textContent = "";
    etapas.forEach(function (etapa) {
      const li = document.createElement("li");
      li.textContent = etapa;
      lista.appendChild(li);
    });
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else dialog.setAttribute("open", "");
  }

  async function instalar() {
    if (estaInstalado() || instalando) return;
    if (!instalacaoPendente) {
      mostrarAjuda();
      return;
    }
    const evento = instalacaoPendente;
    instalacaoPendente = null; // Um evento de instalação só pode ser consumido uma vez.
    instalando = true;
    atualizarBotao();
    try {
      // A chamada ocorre diretamente no clique do usuário.
      await evento.prompt();
      const escolha = await evento.userChoice;
      if (escolha && escolha.outcome === "accepted") {
        // appinstalled ou display-mode confirmam a instalação, não só o clique.
        fecharAjuda();
      }
    } catch (_) {
      if (!estaInstalado()) mostrarAjuda();
    } finally {
      instalando = false;
      atualizarBotao();
    }
  }

  window.addEventListener("beforeinstallprompt", function (evento) {
    evento.preventDefault();
    instalacaoPendente = evento;
    atualizarBotao();
  });

  window.addEventListener("appinstalled", function () {
    instaladoNestaSessao = true;
    instalacaoPendente = null;
    fecharAjuda();
    atualizarBotao();
  });

  if (modoInstalado.addEventListener) modoInstalado.addEventListener("change", atualizarBotao);
  else if (modoInstalado.addListener) modoInstalado.addListener(atualizarBotao);

  function iniciarInterface() {
    const botao = document.getElementById("pwaInstallButton");
    const fechar = document.getElementById("pwaHelpClose");
    if (botao) botao.addEventListener("click", instalar);
    if (fechar) fechar.addEventListener("click", fecharAjuda);
    atualizarBotao();
  }

  function registrarWorker() {
    if (!window.isSecureContext || !("serviceWorker" in navigator)) return;
    // A falha de registro não impede o uso do site normal.
    navigator.serviceWorker.register("./sw.js", {scope: "./", updateViaCache: "none"})
      .catch(function (erro) { console.warn("OrçaMarcenaria: instalação indisponível no momento.", erro); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciarInterface, {once: true});
  else iniciarInterface();
  if (document.readyState === "complete") registrarWorker();
  else window.addEventListener("load", registrarWorker, {once: true});
})();
