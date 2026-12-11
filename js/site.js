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

  /* ---------- Galeria do carro ----------
     A foto grande vem do servidor da Altimus (~250 KB). Para a troca ser fluida: a próxima e a anterior já ficam baixadas e
     decodificadas, a troca só acontece com a foto pronta e, se demorar, a miniatura local aparece desfocada no lugar. */
  const gal = document.getElementById("vitrine");
  if (gal) {
    const minis = [...document.querySelectorAll(".g-mini")], n = minis.length, fila = document.querySelector(".g-fila");
    const urls = minis.map((m) => m.dataset.g), thumbs = minis.map((m) => m.querySelector("img").src);
    const foto = gal.querySelector(".g-foto"), fundo = gal.querySelector(".g-fundo"), num = gal.querySelector(".g-n b");
    const nome = foto.alt.replace(/, foto \d+ de \d+$/, "");
    const luz = document.getElementById("luzbox"), lp = luz.querySelector(".luz-palco"), lf = luz.querySelector(".luz-foto"),
      lfundo = luz.querySelector(".luz-fundo"), ln = luz.querySelector(".luz-n"), bz = luz.querySelector(".luz-zoom");
    const cache = new Map();
    const carrega = (i) => {
      i = (i + n) % n;
      if (!cache.has(i)) { const im = new Image(); im.decoding = "async"; im.src = urls[i]; cache.set(i, im.decode().catch(() => {})); }
      return cache.get(i);
    };
    const centraliza = (caixa, el) => {
      if (caixa.scrollWidth <= caixa.clientWidth) return;
      caixa.scrollTo({ left: el.offsetLeft - (caixa.clientWidth - el.offsetWidth) / 2, behavior: reduz ? "auto" : "smooth" });
    };
    let atual = 0, pedido = 0;
    const mostra = (i, lado = 1) => {
      i = (i + n) % n; if (i === atual) return;
      const meu = ++pedido;
      minis[atual].removeAttribute("aria-current"); minis[i].setAttribute("aria-current", "true");
      atual = i; num.textContent = i + 1;
      centraliza(fila, minis[i].parentElement);
      if (!luz.hidden) luzMostra();
      let pronto = false;
      const espera = setTimeout(() => { if (!pronto && meu === pedido) { fundo.src = thumbs[i]; gal.classList.add("carregando"); } }, 120);
      carrega(i).then(() => {
        pronto = true; clearTimeout(espera);
        if (meu !== pedido) return;
        foto.style.setProperty("--lado", reduz ? 0 : lado);
        foto.classList.add("entra");
        foto.src = urls[i]; foto.alt = `${nome}, foto ${i + 1} de ${n}`;
        gal.classList.remove("carregando");
        requestAnimationFrame(() => requestAnimationFrame(() => foto.classList.remove("entra")));
        carrega(i + 1); carrega(i - 1);
      });
    };
    const passa = (d) => mostra(atual + d, d);
    cache.set(0, foto.decode().catch(() => {}));
    addEventListener("load", () => { carrega(1); carrega(n - 1); });

    gal.querySelector(".g-ant").addEventListener("click", (e) => { e.stopPropagation(); passa(-1); });
    gal.querySelector(".g-prox").addEventListener("click", (e) => { e.stopPropagation(); passa(1); });
    gal.querySelector(".g-ampliar").addEventListener("click", (e) => { e.stopPropagation(); abre(); });
    minis.forEach((m, k) => m.addEventListener("click", () => mostra(k, k > atual ? 1 : -1)));
    let x0 = null, dx = 0;
    gal.addEventListener("pointerdown", (e) => { x0 = e.clientX; dx = 0; });
    gal.addEventListener("pointermove", (e) => { if (x0 !== null) dx = e.clientX - x0; });
    gal.addEventListener("pointerup", (e) => { if (x0 !== null && e.pointerType !== "mouse" && Math.abs(dx) > 50) passa(dx < 0 ? 1 : -1); x0 = null; });
    gal.addEventListener("pointercancel", () => { x0 = null; });
    gal.addEventListener("click", (e) => { if (Math.abs(dx) < 8 && !e.target.closest("button")) abre(); });
    gal.addEventListener("keydown", (e) => {
      if (e.target !== gal) return;
      if (e.key === "ArrowRight") passa(1);
      if (e.key === "ArrowLeft") passa(-1);
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abre(); }
    });

    /* Tela cheia com zoom. Escala s e deslocamento (tx, ty) aplicados na foto; o limite usa o retângulo real da foto
       (object-fit: contain), para não arrastar para o vazio. */
    let s = 1, tx = 0, ty = 0, voltaPara = null;
    const caixa = () => {
      const W = lp.clientWidth, H = lp.clientHeight, nw = lf.naturalWidth || 4, nh = lf.naturalHeight || 3, r = Math.min(W / nw, H / nh);
      return { W, H, dw: nw * r, dh: nh * r, ox: (W - nw * r) / 2, oy: (H - nh * r) / 2 };
    };
    const limita = () => {
      const { W, H, dw, dh, ox, oy } = caixa();
      tx = dw * s <= W ? (W - dw * s) / 2 - ox * s : Math.min(-ox * s, Math.max(W - (ox + dw) * s, tx));
      ty = dh * s <= H ? (H - dh * s) / 2 - oy * s : Math.min(-oy * s, Math.max(H - (oy + dh) * s, ty));
    };
    const aplica = (anima) => {
      lf.classList.toggle("anima", !!anima && !reduz);
      lf.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
      luz.classList.toggle("perto", s > 1.01);
      bz.setAttribute("aria-pressed", s > 1.01); bz.setAttribute("aria-label", s > 1.01 ? "Afastar" : "Aproximar");
    };
    // o limite do zoom depende do tamanho real da foto: algumas fotos da loja têm só 400 px e ficariam pixeladas
    const teto = () => { const { dw } = caixa(); return Math.min(4, Math.max(1.5, (lf.naturalWidth / dw) * 2.2)); };
    const zoom = (s2, px, py, anima) => {
      s2 = Math.min(teto(), Math.max(1, s2));
      tx = px - (px - tx) * (s2 / s); ty = py - (py - ty) * (s2 / s); s = s2;
      limita(); aplica(anima);
    };
    const alterna = (px, py) => (s > 1.01 ? zoom(1, px, py, true) : zoom(Math.min(2.5, teto()), px, py, true));
    const ponto = (e) => { const r = lp.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const luzMostra = () => {
      s = 1; tx = 0; ty = 0; aplica(false);
      const i = atual;
      luz.classList.add("carregando"); lfundo.src = thumbs[i];
      lf.src = urls[i]; lf.alt = `${nome}, foto ${i + 1} de ${n}`;
      ln.textContent = `${i + 1} / ${n}`;
      carrega(i).then(() => { if (i === atual) luz.classList.remove("carregando"); carrega(i + 1); carrega(i - 1); });
    };
    const abre = () => {
      voltaPara = document.activeElement;
      luz.hidden = false; document.body.style.overflow = "hidden";
      luzMostra(); luz.querySelector(".luz-fechar").focus();
    };
    const fecha = () => { luz.hidden = true; document.body.style.overflow = ""; (voltaPara || gal).focus(); };
    luz.querySelector(".luz-fechar").addEventListener("click", fecha);
    luz.querySelector(".luz-ant").addEventListener("click", () => passa(-1));
    luz.querySelector(".luz-prox").addEventListener("click", () => passa(1));
    bz.addEventListener("click", () => { const { W, H } = caixa(); alterna(W / 2, H / 2); });
    lp.addEventListener("wheel", (e) => { e.preventDefault(); const [x, y] = ponto(e); zoom(s * Math.exp(-e.deltaY * 0.0025), x, y, false); }, { passive: false });
    lf.addEventListener("load", () => { limita(); aplica(false); });
    addEventListener("resize", () => { if (!luz.hidden) { s = 1; limita(); aplica(false); } });

    // ponteiros: 1 dedo/mouse arrasta (com zoom) ou passa a foto (sem zoom); 2 dedos fazem a pinça
    const toques = new Map();
    let ini = null, pinca = null, ultimoToque = 0;
    lp.addEventListener("pointerdown", (e) => {
      lp.setPointerCapture(e.pointerId); toques.set(e.pointerId, ponto(e));
      if (toques.size === 1) { ini = { p: ponto(e), tx, ty, mexeu: false }; luz.classList.add("arrastando"); }
      if (toques.size === 2) {
        const [a, b] = [...toques.values()];
        pinca = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s }; ini = null;
      }
    });
    lp.addEventListener("pointermove", (e) => {
      if (!toques.has(e.pointerId)) return;
      toques.set(e.pointerId, ponto(e));
      if (pinca && toques.size === 2) {
        const [a, b] = [...toques.values()];
        zoom(pinca.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinca.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, false);
      } else if (ini) {
        const [x, y] = ponto(e), ddx = x - ini.p[0], ddy = y - ini.p[1];
        if (Math.abs(ddx) + Math.abs(ddy) > 6) ini.mexeu = true;
        if (s > 1.01) { tx = ini.tx + ddx; ty = ini.ty + ddy; limita(); aplica(false); }
      }
    });
    const solta = (e) => {
      if (!toques.has(e.pointerId)) return;
      toques.delete(e.pointerId); luz.classList.remove("arrastando");
      if (toques.size < 2) pinca = null;
      if (!ini || e.type === "pointercancel") { ini = null; return; }
      const [x, y] = ponto(e), ddx = x - ini.p[0];
      if (!ini.mexeu) {
        if (e.pointerType === "mouse") alterna(x, y);
        else { const agora = performance.now(); if (agora - ultimoToque < 320) { alterna(x, y); ultimoToque = 0; } else ultimoToque = agora; }
      } else if (s <= 1.01 && Math.abs(ddx) > 60) passa(ddx < 0 ? 1 : -1);
      ini = null;
    };
    lp.addEventListener("pointerup", solta);
    lp.addEventListener("pointercancel", solta);

    document.addEventListener("keydown", (e) => {
      if (luz.hidden) return;
      if (e.key === "Escape") fecha();
      if (e.key === "ArrowRight" && s <= 1.01) passa(1);
      if (e.key === "ArrowLeft" && s <= 1.01) passa(-1);
      if (e.key === "+" || e.key === "=") { const { W, H } = caixa(); zoom(s * 1.5, W / 2, H / 2, true); }
      if (e.key === "-") { const { W, H } = caixa(); zoom(s / 1.5, W / 2, H / 2, true); }
      if (e.key === "Tab") { // mantém o foco dentro da tela cheia
        const bts = [...luz.querySelectorAll("button")].filter((b) => getComputedStyle(b).pointerEvents !== "none");
        const i = bts.indexOf(document.activeElement);
        e.preventDefault(); bts[(i + (e.shiftKey ? -1 : 1) + bts.length) % bts.length].focus();
      }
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
