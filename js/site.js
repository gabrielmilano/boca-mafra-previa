(() => {
  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Menu do celular ---------- */
  const btMenu = document.querySelector(".bt-menu"), menu = document.getElementById("menu");
  if (btMenu) {
    const fecha = () => { menu.classList.remove("aberto"); btMenu.setAttribute("aria-expanded", "false"); btMenu.setAttribute("aria-label", "Abrir menu"); };
    btMenu.addEventListener("click", () => {
      const abre = !menu.classList.contains("aberto");
      menu.classList.toggle("aberto", abre); btMenu.setAttribute("aria-expanded", abre); btMenu.setAttribute("aria-label", abre ? "Fechar menu" : "Abrir menu");
    });
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) fecha(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") fecha(); });
  }

  /* ---------- Cenas do topo: passam sozinhas a cada 6,5 s; param com o mouse, o teclado, a aba escondida ou a pausa ---------- */
  const caixa = document.getElementById("cenas");
  if (caixa) {
    const cenas = [...caixa.querySelectorAll(".cena")], n = cenas.length, sec = caixa.closest(".palco");
    const btP = document.getElementById("cena-pausa"), trilho = document.getElementById("trilho"), minis = [...trilho.querySelectorAll(".mini")];
    let barra = minis[0].querySelector("b");
    const DUR = 6500;
    let atual = 0, pausado = false, segurando = false, timer = 0, ini = 0, resta = DUR, x0 = null, dx = 0;
    const vai = (i) => {
      i = (i + n) % n; if (i === atual) return;
      const de = cenas[atual], para = cenas[i];
      de.classList.remove("on"); de.setAttribute("aria-hidden", "true"); de.querySelectorAll("a.bt").forEach((a) => (a.tabIndex = -1));
      para.querySelectorAll("img").forEach((im) => (im.loading = "eager"));
      para.classList.add("on"); para.removeAttribute("aria-hidden"); para.querySelectorAll("a.bt").forEach((a) => a.removeAttribute("tabindex"));
      minis[atual].removeAttribute("aria-current"); minis[i].setAttribute("aria-current", "true");
      barra = minis[i].querySelector("b");
      atual = i;
      // traz a miniatura da vez para dentro da fila (no celular a fila rola de lado); não mexe na rolagem da página
      const m = minis[i].parentElement, alvo = m.offsetLeft - (trilho.clientWidth - m.offsetWidth) / 2;
      if (trilho.scrollWidth > trilho.clientWidth) trilho.scrollTo({ left: alvo, behavior: reduz ? "auto" : "smooth" });
      cenas[(i + 1) % n].querySelectorAll("img").forEach((im) => (im.loading = "eager")); // já baixa a próxima
      resta = DUR; agenda();
    };
    const agenda = () => {
      clearTimeout(timer); barra.style.transition = "none"; barra.style.transform = `scaleX(${1 - resta / DUR})`;
      if (pausado || segurando || document.hidden) return;
      void barra.offsetWidth; barra.style.transition = `transform ${resta}ms linear`; barra.style.transform = "scaleX(1)";
      ini = performance.now(); timer = setTimeout(() => vai(atual + 1), resta);
    };
    const segura = (s) => {
      if (s === segurando) return;
      if (s && !pausado) resta = Math.max(0, resta - (performance.now() - ini));
      segurando = s; agenda();
    };
    minis.forEach((m, k) => m.addEventListener("click", () => vai(k)));
    btP.addEventListener("click", () => {
      pausado = !pausado; btP.setAttribute("aria-pressed", pausado); btP.querySelector("span").textContent = pausado ? "Continuar" : "Pausar";
      if (pausado) resta = Math.max(0, resta - (performance.now() - ini));
      agenda();
    });
    sec.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") segura(true); });
    sec.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") segura(false); });
    sec.addEventListener("focusin", () => segura(true));
    sec.addEventListener("focusout", (e) => { if (!sec.contains(e.relatedTarget)) segura(false); });
    sec.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") vai(atual + 1);
      if (e.key === "ArrowLeft") vai(atual - 1);
    });
    document.addEventListener("visibilitychange", () => { if (document.hidden) segura(true); else { segurando = false; agenda(); } });
    caixa.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") { x0 = e.clientX; dx = 0; } });
    caixa.addEventListener("pointermove", (e) => { if (x0 !== null) dx = e.clientX - x0; });
    caixa.addEventListener("pointerup", () => { if (x0 !== null && Math.abs(dx) > 50) vai(atual + (dx < 0 ? 1 : -1)); x0 = null; });
    caixa.addEventListener("pointercancel", () => { x0 = null; });
    agenda();
  }

  /* ---------- Estoque: filtros pela marca, preço, condição e ordem (também pelo endereço: ?marca=, ?tipo=zero) ---------- */
  const lista = document.getElementById("lista");
  if (lista) {
    const itens = [...lista.children], q = new URLSearchParams(location.search);
    const fM = document.getElementById("f-marca"), fF = document.getElementById("f-faixa"), fT = document.getElementById("f-tipo"), fO = document.getElementById("f-ordem");
    const chips = [...document.querySelectorAll(".chips .chip")], nRes = document.getElementById("n-res"), mais = document.getElementById("mais"), vazio = document.getElementById("vazio");
    const EXO = new Set(window.EXOTICAS || []);
    let mostrar = 24;
    fM.value = q.get("marca") || ""; fT.value = q.get("tipo") || ""; fF.value = q.get("faixa") || "";
    if (fM.value && ![...fM.options].some((o) => o.value === fM.value)) fM.value = "";
    const desenha = () => {
      const m = fM.value, fx = window.FAIXAS[fF.value], t = fT.value, o = fO.value;
      const ok = itens.filter((li) => {
        const d = li.dataset, p = +d.preco;
        if (m === "exoticas" ? !EXO.has(d.marca) : m && d.marca !== m) return false;
        if (fx && !(p >= fx[0] && p < fx[1])) return false;
        if (t === "zero" && d.zero !== "1") return false;
        if (t === "usado" && d.zero === "1") return false;
        return true;
      });
      const chave = { "preco-desc": (a, b) => b.dataset.preco - a.dataset.preco, "preco-asc": (a, b) => a.dataset.preco - b.dataset.preco,
        novo: (a, b) => b.dataset.ano - a.dataset.ano || b.dataset.preco - a.dataset.preco, km: (a, b) => a.dataset.km - b.dataset.km }[o];
      ok.sort(chave);
      itens.forEach((li) => li.classList.add("esconde"));
      ok.forEach((li, i) => { lista.appendChild(li); li.classList.toggle("esconde", i >= mostrar); });
      nRes.textContent = ok.length; vazio.hidden = ok.length > 0;
      mais.hidden = ok.length <= mostrar; mais.textContent = `Mostrar mais ${Math.min(24, ok.length - mostrar)} de ${ok.length - mostrar}`;
      chips.forEach((c) => c.setAttribute("aria-pressed", c.dataset.m === m));
    };
    chips.forEach((c) => c.addEventListener("click", () => { fM.value = c.dataset.m; mostrar = 24; desenha(); }));
    [fM, fF, fT, fO].forEach((s) => s.addEventListener("change", () => { mostrar = 24; desenha(); }));
    mais.addEventListener("click", () => { mostrar += 24; desenha(); });
    desenha();
    const escolhido = document.querySelector('.chips .chip[aria-pressed="true"]');
    if (escolhido && fM.value) escolhido.parentElement.scrollLeft = escolhido.offsetLeft - 40;
  }

  /* ---------- Galeria do carro: setas, teclado, arrastar; grade de fotos e tela cheia ---------- */
  const vit = document.getElementById("vitrine");
  if (vit) {
    const fotos = [...vit.querySelectorAll("img")], n = fotos.length, num = document.getElementById("g-n");
    const luz = document.getElementById("luzbox"), luzImg = luz.querySelector("img"), luzN = luz.querySelector(".luz-n");
    let atual = 0, x0 = null, dx = 0;
    const mostra = (i) => {
      i = (i + n) % n;
      fotos[atual].hidden = true; fotos[atual].classList.remove("on");
      fotos[i].hidden = false; fotos[i].loading = "eager"; fotos[i].classList.add("on");
      fotos[(i + 1) % n].loading = "eager";
      minis[atual].removeAttribute("aria-current"); minis[i].setAttribute("aria-current", "true");
      barra = minis[i].querySelector("b");
      atual = i;
      // traz a miniatura da vez para dentro da fila (no celular a fila rola de lado); não mexe na rolagem da página
      const m = minis[i].parentElement, alvo = m.offsetLeft - (trilho.clientWidth - m.offsetWidth) / 2;
      if (trilho.scrollWidth > trilho.clientWidth) trilho.scrollTo({ left: alvo, behavior: reduz ? "auto" : "smooth" });
      if (!luz.hidden) { luzImg.src = fotos[i].src; luzImg.alt = fotos[i].alt; luzN.textContent = `${i + 1} de ${n}`; }
    };
    const abre = (i) => { mostra(i); luz.hidden = false; luzImg.src = fotos[atual].src; luzImg.alt = fotos[atual].alt; luzN.textContent = `${atual + 1} de ${n}`; luz.querySelector(".luz-fechar").focus(); document.body.style.overflow = "hidden"; };
    const fecha = () => { luz.hidden = true; document.body.style.overflow = ""; };
    document.getElementById("g-ant").addEventListener("click", () => mostra(atual - 1));
    document.getElementById("g-prox").addEventListener("click", () => mostra(atual + 1));
    document.getElementById("g-tela").addEventListener("click", () => abre(atual));
    vit.addEventListener("click", () => { if (Math.abs(dx) < 8) abre(atual); });
    vit.addEventListener("pointerdown", (e) => { x0 = e.clientX; dx = 0; });
    vit.addEventListener("pointermove", (e) => { if (x0 !== null) dx = e.clientX - x0; });
    vit.addEventListener("pointerup", () => { if (x0 !== null && Math.abs(dx) > 50) mostra(atual + (dx < 0 ? 1 : -1)); x0 = null; });
    document.querySelectorAll(".grade-fotos button").forEach((b) => b.addEventListener("click", () => abre(+b.dataset.i)));
    luz.querySelector(".luz-fechar").addEventListener("click", fecha);
    luz.querySelector(".luz-ant").addEventListener("click", () => mostra(atual - 1));
    luz.querySelector(".luz-prox").addEventListener("click", () => mostra(atual + 1));
    luz.addEventListener("click", (e) => { if (e.target === luz) fecha(); });
    document.addEventListener("keydown", (e) => {
      if (!luz.hidden && e.key === "Escape") fecha();
      if (e.key === "ArrowRight" && (!luz.hidden || document.activeElement.closest(".galeria"))) mostra(atual + 1);
      if (e.key === "ArrowLeft" && (!luz.hidden || document.activeElement.closest(".galeria"))) mostra(atual - 1);
    });
  }

  /* ---------- Formulários: viram mensagem no WhatsApp da loja (nada é guardado) ---------- */
  document.querySelectorAll("form.form-zap").forEach((f) => {
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!f.reportValidity()) return;
      const linhas = [`*${f.dataset.assunto}* (pelo site)`];
      f.querySelectorAll("input, select, textarea").forEach((c) => {
        const v = c.value.trim(); if (!v) return;
        const rot = c.closest("label").querySelector("span").textContent;
        linhas.push(`${rot}: ${v}`);
      });
      window.open(`https://wa.me/${f.dataset.zap}?text=${encodeURIComponent(linhas.join("\n"))}`, "_blank", "noopener");
    });
  });
})();
