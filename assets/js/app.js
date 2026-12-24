(() => {
  // Адрес, куда уходит заявка. Пусто = предпросмотр: форма проверяет поля, но ничего не отправляет.
  const FORM_ENDPOINT = "";

  const SRC = new URL(document.currentScript.src), V = SRC.search;      // номер версии: новые файлы не берутся из памяти браузера
  const BASE = new URL("../../", SRC).href;                             // корень сайта: страницы товаров лежат в папке catalog
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 760px)");
  document.documentElement.classList.add("js");

  /* объявления */
  const msgs = $$(".bar__msg");
  if (!calm) {
    let m = 0;
    setInterval(() => { msgs[m].classList.remove("is-on"); m = (m + 1) % msgs.length; msgs[m].classList.add("is-on"); }, 5000);
  }

  /* меню на телефоне */
  const burger = $(".hd__burger"), nav = $("#nav");
  const menu = open => { burger.setAttribute("aria-expanded", open); document.body.classList.toggle("menu", open); };
  burger.addEventListener("click", () => menu(burger.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", e => e.target.closest("a") && menu(false));
  addEventListener("keydown", e => e.key === "Escape" && menu(false));

  /* слайдер */
  const hero = $(".hero");
  if (hero) {
  const slides = $$("[data-slide]"), dots = $$("[data-go]"), pause = $("[data-pause]");
  const DUR = 8000;
  let cur = 0, t0 = 0, held = calm, seen = true, spent = 0;
  // AV1 2560x1440, если браузер его играет, иначе H.264
  const av1 = !!document.createElement("video").canPlayType('video/mp4; codecs="av01.0.12M.10"');
  const load = v => {
    if (v.src) return;
    const f = `assets/video/${v.dataset.v}${small.matches ? "-m" : ""}`;
    if (av1) v.addEventListener("error", () => { v.src = f + ".mp4" + V; if (slides[cur].contains(v)) play(v); }, { once: true });
    v.src = f + (av1 ? ".av1.mp4" : ".mp4") + V;
  };
  const play = v => { if (calm) return; load(v); v.play().catch(() => {}); };
  function go(n) {
    if (n === cur) return;
    hero.classList.add("is-live");
    const a = slides[cur], b = slides[n];
    slides.forEach(s => s.classList.remove("is-out"));
    a.classList.remove("is-on"); a.classList.add("is-out");
    b.classList.add("is-on");
    // прошлый слайд лежит под новым до следующего переключения, поэтому пустоты не видно
    setTimeout(() => { if (slides[cur] !== a) $("video", a).pause(); }, 1400);
    dots.forEach((d, i) => { d.classList.toggle("is-on", i === n); d.style.setProperty("--p", 0); });
    hero.dataset.tone = n;
    cur = n; spent = 0; play($("video", b));
    slides.forEach((s, i) => s.inert = i !== n);
  }
  hero.dataset.tone = 0;
  slides.forEach((s, i) => s.inert = i !== 0);
  dots.forEach((d, i) => d.addEventListener("click", () => go(i)));
  const setHeld = v => { held = v; pause.classList.toggle("is-paused", v); pause.setAttribute("aria-label", v ? "Продолжить показ" : "Остановить показ"); const vd = $("video", slides[cur]); v ? vd.pause() : play(vd); };
  pause.addEventListener("click", () => setHeld(!held));
  if (calm) setHeld(true); else play($("video", slides[0]));
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!held) { const v = $("video", slides[cur]); seen ? play(v) : v.pause(); } }, { threshold: .15 }).observe(hero);
  function tick(t) {
    const dt = Math.min(1000, t - t0); t0 = t;
    if (!held && seen && !document.hidden && !hero.contains(document.activeElement?.closest?.(".sl__cta"))) {
      spent += dt;
      dots[cur].style.setProperty("--p", Math.min(1, spent / DUR));
      if (spent >= DUR) go((cur + 1) % slides.length);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  setTimeout(() => !calm && slides.slice(1).forEach(s => load($("video", s))), 3500);
  let sx = null;
  hero.addEventListener("touchstart", e => sx = e.touches[0].clientX, { passive: true });
  hero.addEventListener("touchend", e => { if (sx === null) return; const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) go((cur + (d < 0 ? 1 : slides.length - 1)) % slides.length); sx = null; }, { passive: true });
  }

  /* заголовок, который проявляется при прокрутке */
  const fill = $("[data-fill]");
  if (fill && !calm) fill.innerHTML = fill.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(" ");
  const words = fill ? $$("span", fill) : [];

  /* товары */
  const badge = $("[data-count]"), all = window.YK, by = id => all.find(p => p.id === id);
  const url = p => `${BASE}catalog/${p.key}.html`, pic = f => `${BASE}assets/img/products/${f}.webp${V}`;
  // корзина живёт в браузере покупателя: i модель, c номер цвета, q количество
  let cart = []; try { cart = JSON.parse(localStorage.yk || "[]").map(x => typeof x === "string" ? { i: x, c: 0, q: 1 } : x).filter(x => by(x.i)?.img[x.c]); } catch {}
  const line = (i, c) => cart.find(x => x.i === i && x.c === c), color = el => +(el.closest("[data-id]")?.dataset.c || 0);
  const card = p => `<article class="card" data-id="${p.id}">
    <a class="card__im" href="${url(p)}" tabindex="-1" aria-hidden="true"><img src="${pic(p.img[0][1])}" width="900" height="900" loading="lazy" alt="${p.name}, ${p.sub.toLowerCase()}, ${p.img[0][2]}"></a>
    <div class="card__b"><h3><a href="${url(p)}">${p.name}</a></h3><p>${p.sub}</p>
      <div class="card__sw">${swatch(p)}</div>
      <button class="card__add" type="button" data-add="${p.id}"></button></div>
    <dl class="card__sp">${p.spec.map(s => `<div><dd>${s[0]}</dd><dt>${s[1]}</dt></div>`).join("")}</dl></article>`;
  const swatch = p => p.img.length > 1 ? p.img.map((c, i) => `<button type="button" style="--c:${c[0]}" data-im="${c[1]}" data-ci="${i}" aria-label="Цвет: ${c[2]}" aria-pressed="${i === 0}"></button>`).join("") : "";
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-im]"); if (!b) return;
    const c = b.closest("[data-id]"), im = $(".card__im img", c), nm = b.getAttribute("aria-label").replace("Цвет: ", "");
    $$("[data-im]", c).forEach(x => x.setAttribute("aria-pressed", x === b));
    c.dataset.c = b.dataset.ci;
    if (im) { im.src = pic(b.dataset.im); im.alt = im.alt.replace(/, [^,]+$/, ", " + nm); }
    const cn = $("[data-color]", c); if (cn) { cn.textContent = nm; view($(`[data-pic*="/${b.dataset.im}.webp"]`, c)); }
    paint();
  });

  /* вкладки на главной */
  const grid = $("#grid"), tabs = $$(".tabs [role=tab]");
  function show(k) {
    tabs.forEach(t => { const on = t.dataset.t === k; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
    grid.innerHTML = window.YK_HOME[k].map(i => card(by(i))).join("");
    grid.classList.remove("in"); void grid.offsetWidth; grid.classList.add("in");
    paint();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => show(t.dataset.t));
    t.addEventListener("keydown", e => { const s = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (s) { const n = tabs[(i + s + tabs.length) % tabs.length]; n.focus(); show(n.dataset.t); } });
  });

  /* каталог */
  const list = $("#list");
  if (list) {
    const cats = window.YK_CATS, bar = $("#cats"), sub = $("#sub"), find = $("#find");
    const PROMO = {
      audio: ["H60", "assets/seq/d/084.webp", "H60 носят как клипсу", "Смотреть H60", "is-dark"],
      power: ["YO130", "assets/img/3d/cat-power.webp", "30 000 мА·ч в&nbsp;одном корпусе", "Смотреть YO130", ""],
      cable: ["CB119", "assets/img/3d/cat-cable.webp", "Витой кабель не&nbsp;путается", "Смотреть CB119", ""],
      car: ["PC33", "assets/img/feed/pc33.webp", "Два телефона в дороге", "Смотреть PC33", "is-dark is-photo"],
      desk: ["KI90", "assets/img/3d/cat-charge.webp", "Зарядки для дома", "Смотреть зарядки", ""]
    };
    let cat = "", tag = "";
    const promo = k => { const m = PROMO[k]; return m ? `<a class="promo ${m[4]}" data-promo href="${k === "desk" ? "#charge" : url(by(m[0]))}"><img src="${m[1]}${V}" loading="lazy" alt=""><b>${m[2]}</b><span>${m[3]}</span></a>` : ""; };
    // хвост последнего ряда закрывает цветная плитка
    const fit = () => $$(".grid", list).forEach(g => {
      const pr = $("[data-promo]", g); if (!pr) return;
      const c = getComputedStyle(g).gridTemplateColumns.split(" ").length, n = g.children.length - 1, free = (c - n % c) % c;
      pr.hidden = !free && c > 1; pr.style.gridColumn = `span ${free || 1}`; pr.dataset.span = free || 1;
    });
    const render = () => {
      const q = find.value.trim().toLowerCase(), hit = p => !q || `${p.id} ${p.sub} ${p.t || ""} ${p.spec.flat().join(" ")} ${p.img.map(i => i[2]).join(" ")}`.toLowerCase().includes(q);
      $$("button", bar).forEach(b => b.setAttribute("aria-pressed", b.dataset.c === cat));
      const cur = cats.find(c => c.k === cat);
      sub.innerHTML = cur && cur.t.length ? ["", ...cur.t].map(t => `<button type="button" data-tg="${t}" aria-pressed="${t === tag}">${t || "Все"}</button>`).join("") : "";
      const out = cats.filter(c => !cat || c.k === cat).map(c => {
        const it = all.filter(p => p.c === c.k && (!tag || p.t === tag) && hit(p)); if (!it.length) return "";
        return `<section class="cl" aria-label="${c.n}"><h2>${c.n} <sup>${it.length}</sup></h2><div class="grid in">${it.map(card).join("")}${q || tag ? "" : promo(c.k)}</div></section>`;
      }).join("");
      list.innerHTML = out || `<div class="cl__no"><b>Ничего не нашли</b><p>Проверьте название модели или напишите нам, подскажем.</p><a class="btn btn--blue" href="#contact">Написать</a></div>`;
      $("#more").hidden = !!(cat || q);
      fit(); paint();
    };
    bar.innerHTML = [{ k: "", n: "Все" }, ...cats].map(c => `<button type="button" data-c="${c.k}">${c.im ? `<img src="${pic(c.im)}" width="44" height="44" alt="">` : ""}${c.n}<sup>${c.k ? all.filter(p => p.c === c.k).length : all.length}</sup></button>`).join("");
    const pick = (k, jump) => { cat = k; tag = ""; find.value = ""; render(); if (jump) { const t = $(".ctop"), y = t.getBoundingClientRect().bottom + scrollY - 76; if (scrollY > y) scrollTo({ top: y, behavior: "instant" }); $(`[data-c="${k}"]`, bar).scrollIntoView({ block: "nearest", inline: "center" }); } };
    bar.addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (b) { history.replaceState(null, "", b.dataset.c ? "#" + b.dataset.c : location.pathname + location.search); pick(b.dataset.c, true); } });
    sub.addEventListener("click", e => { const b = e.target.closest("[data-tg]"); if (b) { tag = b.dataset.tg; render(); } });
    find.addEventListener("input", render);
    const hash = () => { const k = location.hash.slice(1); if (cats.some(c => c.k === k)) pick(k, true); else if (k === "more") { pick(""); $("#more").scrollIntoView(); } };
    addEventListener("hashchange", hash); addEventListener("resize", fit);
    render(); hash();
  }

  /* страница товара: снимки */
  const pd = $("#pd"), thumbs = pd ? $$("[data-pic]", pd) : [];
  function view(t) {
    if (!t) return;
    const im = $(".pd__im img", pd), box = $(".pd__im", pd);
    thumbs.forEach(x => x.setAttribute("aria-current", x === t));
    im.src = t.dataset.pic; im.alt = t.dataset.alt; box.classList.toggle("is-scene", "scene" in t.dataset);
    const row = t.parentElement; row.scrollTo({ left: t.offsetLeft - row.clientWidth / 2 + t.clientWidth / 2, behavior: calm ? "auto" : "smooth" });
  }
  if (pd) {
    thumbs.forEach(t => t.addEventListener("click", () => { const sw = $(`[data-im][data-ci="${t.dataset.k}"]`, pd); t.dataset.k && sw ? sw.click() : view(t); }));
    let x0 = null; const box = $(".pd__im", pd);
    box.addEventListener("touchstart", e => x0 = e.touches[0].clientX, { passive: true });
    box.addEventListener("touchend", e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0, i = thumbs.findIndex(t => t.getAttribute("aria-current") === "true"); if (Math.abs(d) > 45) thumbs[(i + (d < 0 ? 1 : thumbs.length - 1)) % thumbs.length].click(); x0 = null; }, { passive: true });
    const me = by(pd.dataset.id), near = [...all.filter(x => x.c === me.c && x !== me), ...all.filter(x => x.c !== me.c)].slice(0, 4);
    $("#near").innerHTML = near.map(card).join("");
  }

  /* корзина */
  const qty = q => `<div class="qty"><button type="button" data-q="-1" aria-label="Меньше">−</button><input type="text" inputmode="numeric" maxlength="5" value="${q}" aria-label="Количество"><button type="button" data-q="1" aria-label="Больше">+</button></div>`;
  const num = v => Math.max(1, Math.min(99999, parseInt(String(v).replace(/\D/g, ""), 10) || 1));
  const word = (n, a, b, c) => { const d = n % 100, e = n % 10; return d > 10 && d < 20 ? c : e === 1 ? a : e > 1 && e < 5 ? b : c; };
  const buy = $("[data-buy]"), bag = $("#bag"), toast = document.body.appendChild(Object.assign(document.createElement("div"), { className: "toast", role: "status" }));
  if (buy) buy.insertAdjacentHTML("afterbegin", qty(1));
  function say(x) {
    const p = by(x.i); clearTimeout(say.t);
    toast.innerHTML = `<img src="${pic(p.img[x.c][1])}" width="52" height="52" alt=""><span><b>${p.name}</b> в корзине</span><a href="${BASE}cart.html">Оформить заказ</a>`;
    toast.classList.add("is-on"); say.t = setTimeout(() => toast.classList.remove("is-on"), 4500);
  }
  function paint() {
    try { localStorage.yk = JSON.stringify(cart); } catch {}
    badge.hidden = !cart.length; badge.textContent = cart.length;
    $$("[data-add]").forEach(b => {
      const on = !!line(b.dataset.add, color(b)); b.setAttribute("aria-pressed", on); b.textContent = on ? "В корзине" : "В корзину";
      if (b.closest("[data-buy]")) { b.textContent = on ? "Перейти в корзину" : "В корзину"; $(".qty input", buy).value = on ? line(b.dataset.add, color(b)).q : num($(".qty input", buy).value); }
    });
  }
  function rows() {
    if (!bag) return;
    const n = cart.length; document.body.classList.toggle("is-empty", !n);
    $("[data-sum]").textContent = n ? `${n} ${word(n, "модель", "модели", "моделей")}, ${cart.reduce((a, x) => a + x.q, 0).toLocaleString("ru")} шт.` : "";
    bag.innerHTML = cart.map(x => { const p = by(x.i), c = p.img[x.c]; return `<li data-line="${x.i}|${x.c}"><a class="bag__im" href="${url(p)}" tabindex="-1" aria-hidden="true"><img src="${pic(c[1])}" width="160" height="160" alt=""></a><div class="bag__t"><a href="${url(p)}">${p.name}</a><p>${p.sub}${p.img.length > 1 ? `, ${c[2]}` : ""}</p></div>${qty(x.q)}<button class="bag__rm" type="button" data-rm aria-label="Убрать ${p.name}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></li>`; }).join("");
  }
  document.addEventListener("click", e => {
    const a = e.target.closest("[data-add]"), r = e.target.closest("[data-rm]"), q = e.target.closest("[data-q]"), t = e.target.closest("[data-topic]");
    if (a) {
      const i = a.dataset.add, c = color(a);
      if (line(i, c)) { location.href = BASE + "cart.html"; return; }
      const x = { i, c, q: a.closest("[data-buy]") ? num($(".qty input", buy).value) : 1 }; cart.push(x); paint(); say(x);
    }
    if (r) { const [i, c] = r.closest("[data-line]").dataset.line.split("|"); cart = cart.filter(x => !(x.i === i && x.c === +c)); paint(); rows(); }
    if (q) { const f = q.parentElement.querySelector("input"); f.value = num(num(f.value) + +q.dataset.q); f.dispatchEvent(new Event("change", { bubbles: true })); }
    if (t) { const i = $(`input[name=topic][value="${t.dataset.topic}"]`); if (i) i.checked = true; }
  });
  document.addEventListener("change", e => {
    const f = e.target.closest(".qty input"); if (!f) return;
    f.value = num(f.value);
    const l = f.closest("[data-line]"), b = f.closest("[data-buy]");
    const x = l ? line(l.dataset.line.split("|")[0], +l.dataset.line.split("|")[1]) : b ? line($("[data-add]", b).dataset.add, color(b)) : null;
    if (x) { x.q = +f.value; paint(); if (l) $("[data-sum]").textContent = $("[data-sum]").textContent.replace(/, .*/, `, ${cart.reduce((a, y) => a + y.q, 0).toLocaleString("ru")} шт.`); }
  });
  const topic0 = document.body.dataset.topic && $(`input[name=topic][value="${document.body.dataset.topic}"]`); if (topic0) topic0.checked = true;
  if (grid) show("audio"); else paint();
  rows();

  /* H60: кадры 3D-анимации по прокрутке */
  const h60 = $("#h60"); let scene = () => {};
  if (h60) {
  const cv = $("canvas", h60), cx = cv.getContext("2d"), caps = $$(".h60__cap", h60);
  const FR = 84, step = small.matches ? 2 : 1, dir = small.matches ? "m" : innerWidth * devicePixelRatio > 2100 ? "x" : "d";
  const N = Math.floor((FR - 1) / step) + 1, imgs = new Array(N); let want = 0, drawn = -1, asked = false;
  const near = i => { for (let k = 0; k < N; k++) { if (imgs[i - k]?.ok) return i - k; if (imgs[i + k]?.ok) return i + k; } return -1; };
  function draw(force) {
    const i = near(want); if (i < 0 || (i === drawn && !force)) return;
    const im = imgs[i], w = cv.width, h = cv.height, s = Math.max(w / im.width, h / im.height);
    cx.drawImage(im, (w - im.width * s) / 2, (h - im.height * s) * .85, im.width * s, im.height * s); drawn = i;
  }
  function size() { const d = Math.min(devicePixelRatio || 1, small.matches ? 3 : 2); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; cx.imageSmoothingQuality = "high"; draw(true); }
  function ask() {
    if (asked) return; asked = true;
    const order = [...Array(N).keys()].sort((a, b) => (a % 8 ? 1 : 0) - (b % 8 ? 1 : 0));
    order.forEach(i => { const im = new Image(); im.src = `${BASE}assets/seq/${dir}/${String(i * step + 1).padStart(3, "0")}.webp${V}`; imgs[i] = im; im.decode().then(() => { im.ok = true; draw(near(want) !== drawn); }).catch(() => {}); });
  }
  new IntersectionObserver((e, o) => e[0].isIntersecting && (ask(), o.disconnect()), { root: document, rootMargin: "1200px" }).observe(h60);
  addEventListener("resize", size); size();
  scene = vh => {
    const r = h60.getBoundingClientRect(), p = calm ? 1 : Math.max(0, Math.min(1, -r.top / (r.height - vh)));
    want = Math.round(p * (N - 1)); draw();
    const c = calm ? 2 : p < .3 ? 0 : p < .64 ? 1 : 2;
    caps.forEach((x, i) => { x.classList.toggle("is-on", i === c); x.inert = i !== c; });
  };
  }

  function onScroll() {
    const vh = innerHeight;
    if (words.length) { const r = fill.getBoundingClientRect(), q = (vh * .92 - r.top) / (vh * .55); words.forEach((w, i) => w.style.setProperty("--o", Math.max(.14, Math.min(1, q * words.length - i)))); }
    scene(vh);
  }
  let q = false;
  addEventListener("scroll", () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; onScroll(); }); } }, { passive: true });
  onScroll();

  /* лента */
  const row = $(".feed__row");
  $$("[data-feed]").forEach(b => b.addEventListener("click", () => row.scrollBy({ left: b.dataset.feed * row.clientWidth * .7, behavior: calm ? "auto" : "smooth" })));

  /* форма */
  const form = $("#form");
  if (form) {
  const st = $(".form__st"), tel = $("#f-tel");
  tel.addEventListener("input", () => {
    let d = tel.value.replace(/\D/g, ""); if (!d) { tel.value = ""; return; }
    if (d[0] === "8") d = "7" + d.slice(1); if (d[0] !== "7") d = "7" + d; d = d.slice(0, 11);
    tel.value = "+7" + (d.length > 1 ? " " + d.slice(1, 4) : "") + (d.length > 4 ? " " + d.slice(4, 7) : "") + (d.length > 7 ? "-" + d.slice(7, 9) : "") + (d.length > 9 ? "-" + d.slice(9, 11) : "");
  });
  // связь может оборваться на первом подключении, поэтому повторяем; rid не даёт приёмнику записать заказ дважды
  const post = async d => {
    for (let i = 0; ; i++) {
      try {
        const r = await fetch(FORM_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d), signal: AbortSignal.timeout(12000) });
        if (r.status < 500 || i > 2) return r;
      } catch (e) { if (i > 2) throw e; }
      await new Promise(f => setTimeout(f, [300, 1200, 3000][i]));
    }
  };
  const err = (n, m) => { $("#e-" + n).textContent = m; const i = form.elements[n]; i.setAttribute("aria-invalid", !!m); i.setAttribute("aria-describedby", "e-" + n); return !!m; };
  form.addEventListener("submit", async e => {
    e.preventDefault(); st.textContent = ""; st.className = "form__st";
    const f = form.elements;
    const bad = [err("name", f.name.value.trim() ? "" : "Напишите, как к вам обращаться"), err("tel", f.tel.value.replace(/\D/g, "").length === 11 ? "" : "Нужен номер из 11 цифр"), err("agree", f.agree.checked ? "" : "Без согласия мы не можем принять заявку")];
    if (bad.some(Boolean)) { $("[aria-invalid=true]", form).focus(); return; }
    const order = !!bag;
    if (!FORM_ENDPOINT) { st.classList.add("is-note"); st.textContent = `Это предпросмотр сайта, ${order ? "заказ" : "заявка"} пока не отправляется. Позвоните нам: +7 999 670-75-16.`; return; }
    const b = $("button[type=submit]", form); b.disabled = true; st.textContent = "Отправляем…";
    try {
      const r = await post({ rid: [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, "0")).join(""), kind: order ? "order" : "request", topic: order ? "Заказ" : f.topic.value, name: f.name.value, tel: f.tel.value, msg: f.msg.value, site: f.site.value, page: location.pathname, items: order ? cart.map(x => ({ id: x.i, color: by(x.i).img[x.c][2], q: x.q })) : [] });
      if (!r.ok) throw 0;
      form.reset(); st.classList.add("is-ok"); st.textContent = "Заявка отправлена. Менеджер свяжется с вами.";
      if (order) { cart = []; paint(); rows(); document.body.classList.add("is-done"); scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); }
    } catch { st.classList.add("is-bad"); st.textContent = "Не получилось отправить. Позвоните нам: +7 999 670-75-16."; }
    b.disabled = false;
  });
  }
})();
