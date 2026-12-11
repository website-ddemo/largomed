(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement, body = document.body;

  // шапка: прозрачная на градиенте, белая после прокрутки
  const onScroll = () => body.classList.toggle("solid", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // меню по Dentaplan: выпадает под шапкой
  const btn = document.getElementById("menuBtn");
  const find = document.getElementById("find");
  const links = [...document.querySelectorAll(".mega-big a, .mega-side a")];
  const setMenu = (open, search = false) => {
    body.classList.toggle("menu-open", open);
    body.classList.toggle("searching", open && search);
    btn.setAttribute("aria-expanded", open);
    if (!open) { find.value = ""; links.forEach(l => l.classList.remove("hide")); }
    if (open && search) setTimeout(() => find.focus(), 50);
  };
  btn.onclick = () => setMenu(!body.classList.contains("menu-open"));
  document.getElementById("searchBtn").onclick = () => setMenu(!body.classList.contains("searching"), true);
  document.getElementById("megaX").onclick = () => setMenu(false);
  document.getElementById("scrim").onclick = () => setMenu(false);
  document.querySelectorAll(".mega a").forEach(a => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", ev => ev.key === "Escape" && setMenu(false));
  // поиск: фильтрует разделы меню по введённому слову
  find.oninput = () => {
    const q = find.value.trim().toLowerCase();
    links.forEach(l => l.classList.toggle("hide", q && !l.textContent.toLowerCase().includes(q)));
  };

  // переливающийся градиент: холст 24×24 красится «плазмой» между двумя цветами и растягивается на весь экран
  const flow = document.getElementById("flow");
  if (flow) {
    const ctx = flow.getContext("2d"), N = 24;
    const hex = h => { h = h.trim().replace("#", ""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
    let c1 = [0, 0, 0], c2 = [0, 0, 0], frame = 0, last = 0;
    const copies = [...document.querySelectorAll("canvas.flow")].filter(c => c !== flow).map(c => c.getContext("2d"));
    const readColors = () => { const cs = getComputedStyle(root); c1 = hex(cs.getPropertyValue("--g1")); c2 = hex(cs.getPropertyValue("--g2")); };
    const draw = ts => {
      if (frame++ % 30 === 0) readColors();            // подхватывает смену цвета в полосе сверху
      const t = ts * 0.001, rot = Math.sin(t * 0.04) * 2, cr = Math.cos(rot), sr = Math.sin(rot);
      const k = 0.01 + Math.sin(t * 0.1) * 0.005;
      for (let x = 0; x <= N; x++) for (let y = 0; y <= N; y++) {
        const a = x * cr - y * sr, b = x * sr + y * cr;
        const h = Math.sin(a * b * k + t * 0.4) * 0.5;   // от -0.5 до 0.5
        const col = c1.map((v, i) => Math.round((v + c2[i]) / 2 + (c2[i] - v) * h));
        ctx.fillStyle = `rgb(${col})`;
        ctx.fillRect(x, y, 1, 1);
      }
      copies.forEach(c => c.drawImage(flow, 0, 0));   // тот же перелив в других секциях (Направления)
    };
    const loop = ts => { if (ts - last > 33) { draw(ts); last = ts; } requestAnimationFrame(loop); };
    still ? (readColors(), draw(0)) : requestAnimationFrame(loop);
  }

  // версия для слабовидящих: крупнее и контрастнее, запоминается
  const a11y = document.getElementById("a11y");
  if (localStorage.getItem("a11y") === "1") root.classList.add("a11y");
  a11y.onclick = () => localStorage.setItem("a11y", root.classList.toggle("a11y") ? "1" : "0");

  // полоса выбора цвета: готовые градиенты или свой цвет, выбор запоминается
  const tune = document.getElementById("tune");
  if (tune) {
    const hex = h => h.match(/\w\w/g).map(x => parseInt(x, 16));
    const mix = (h, t, k) => "#" + hex(h).map((c, i) => Math.round(c + (hex(t)[i] - c) * k).toString(16).padStart(2, "0")).join("");
    const apply = (c, save = true) => {
      const [acc, g1, g2, soft] = c.split(",");
      [["--acc", acc], ["--g1", g1], ["--g2", g2], ["--soft", soft]].forEach(([k, v]) => root.style.setProperty(k, v));
      tune.querySelectorAll(".sw[data-c]").forEach(b => b.classList.toggle("on", b.dataset.c === c));
      if (save) localStorage.setItem("tune-color", c);
    };
    tune.querySelectorAll(".sw[data-c]").forEach(b => b.onclick = () => apply(b.dataset.c));
    document.getElementById("pick").oninput = ev => {
      const c = ev.target.value;
      apply([c, mix(c, "#000000", .12), mix(c, "#ffffff", .38), mix(c, "#ffffff", .92)].join(","));
    };
    const saved = localStorage.getItem("tune-color");
    if (saved) apply(saved, false);
    // без сохранённого цвета подсвечен акцент клиники, его ставит сборщик
    document.getElementById("tuneX").onclick = () => { tune.remove(); body.classList.remove("has-tune"); };
  }

  // название клиники: максимально крупно в одну строку, длинное переносится на две
  const title = document.getElementById("title");
  function fit() {
    const box = title.clientWidth, cap = Math.min(innerWidth * 0.15, 220);
    const fits = (fs, wrap) => {
      title.style.fontSize = fs + "px";
      title.style.whiteSpace = wrap ? "normal" : "nowrap";
      return title.scrollWidth <= box + 1 && (!wrap || title.offsetHeight <= fs * 0.86 * 2 + 4);
    };
    const search = wrap => { let lo = 32, hi = cap; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; fits(m, wrap) ? lo = m : hi = m; } return lo; };
    const one = search(false);
    if (one >= Math.min(96, cap * 0.6)) fits(one, false); else fits(search(true), true);
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
  addEventListener("resize", fit);

  // пациенты на градиенте сменяют друг друга
  const pats = [...document.querySelectorAll(".pat")];
  let cur = 0;
  if (pats.length > 1 && !still) setInterval(() => {
    pats[cur].classList.remove("on");
    cur = (cur + 1) % pats.length;
    pats[cur].classList.add("on");
  }, 4500);

  // врачи в белой плашке: лента аватарок сдвигается по одному
  const track = document.getElementById("avaTrack");
  if (track && track.children.length > 1 && !still) {
    const orig = [...track.children];
    while (track.children.length < 6) orig.forEach(n => track.appendChild(n.cloneNode()));
    setInterval(() => {
      const [a, b] = track.children;
      track.style.transform = `translateX(${a.getBoundingClientRect().left - b.getBoundingClientRect().left}px)`;
      track.addEventListener("transitionend", function done() {
        track.removeEventListener("transitionend", done);
        track.style.transition = "none";
        track.appendChild(track.children[0]);
        track.style.transform = "none";
        void track.offsetWidth;
        track.style.transition = "";
      });
    }, 2200);
  }

  // «Направления»: аккордеон как у Миллидента (несколько открытых сразу), высота анимируется
  document.querySelectorAll(".dcat").forEach(cat => {
    const head = cat.querySelector(".dcat-h"), body = cat.querySelector(".dcat-b");
    head.addEventListener("click", () => {
      const open = !cat.classList.contains("opened");
      head.setAttribute("aria-expanded", open);
      if (open) {
        cat.classList.add("opened");
        body.style.height = body.scrollHeight + "px";
        body.addEventListener("transitionend", () => { if (cat.classList.contains("opened")) body.style.height = "auto"; }, { once: true });
      } else {
        body.style.height = body.scrollHeight + "px";
        requestAnimationFrame(() => requestAnimationFrame(() => { cat.classList.remove("opened"); body.style.height = "0px"; }));
      }
    });
  });

  // картинка за курсором при наведении на строку направления (как у Дентаплана);
  // при переходе на другую строку картинка переворачивается (flip по Y) и показывает новую
  const fl = document.getElementById("dfloat");
  if (fl && matchMedia("(hover:hover)").matches && !still) {
    let tx = 0, ty = 0, x = 0, y = 0, s = 0, ts = 0, run = false, flip = null;
    const FLIP = 520;
    const tick = now => {
      x += (tx - x) * .14; y += (ty - y) * .14; s += (ts - s) * .16;
      let ry = 0;
      if (flip) {
        const p = Math.min(1, (now - flip.t0) / FLIP), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        if (p >= .5 && !flip.swapped) { fl.src = flip.src; flip.swapped = true; }
        ry = e < .5 ? e * 180 : e * 180 - 180;          // 0 → 90 (ребро), подмена, -90 → 0
        if (p >= 1) flip = null;
      }
      const tilt = Math.max(-12, Math.min(12, (tx - x) * .06));
      fl.style.transform = `translate3d(${x - 100}px,${y - 100}px,0) perspective(700px) rotateY(${ry}deg) rotate(${tilt}deg) scale(${.55 + .45 * s})`;
      fl.style.opacity = s.toFixed(3);
      if (ts || s > .01 || flip) requestAnimationFrame(tick); else { run = false; fl.style.opacity = 0; }
    };
    const go = () => { if (!run) { run = true; requestAnimationFrame(tick); } };
    document.querySelectorAll(".dcat").forEach(cat => {
      const head = cat.querySelector(".dcat-h"), img = cat.dataset.img;
      if (!img) return;
      head.addEventListener("mouseenter", ev => {
        const cur = flip ? flip.src : fl.getAttribute("src");
        if (s < .05) { fl.src = img; flip = null; x = tx = ev.clientX; y = ty = ev.clientY; }
        else if (cur !== img) flip = { src: img, t0: performance.now(), swapped: false };
        ts = 1; go();
      });
      head.addEventListener("mousemove", ev => { tx = ev.clientX; ty = ev.clientY; });
      head.addEventListener("mouseleave", ev => {
        const to = ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest(".dcat-h");
        if (!to) ts = 0;                                 // ушли не на соседнюю строку: прячем
      });
    });
    // предзагрузка, чтобы при перевороте не мигало пустым
    document.querySelectorAll(".dcat[data-img]").forEach(c => { const i = new Image(); i.src = c.dataset.img; });
  }

  // появление как у Миллидента: первый экран сразу, остальное при входе в экран
  const show = el => {
    el.classList.add("in");
    if (el.classList.contains("fade"))                    // после появления возвращаем элементу его собственные переходы
      el.addEventListener("transitionend", function done(ev) {
        if (ev.target !== el || ev.propertyName !== "transform") return;
        el.removeEventListener("transitionend", done); el.classList.remove("fade", "in");
      });
  };
  const hero = document.querySelector(".hero");
  requestAnimationFrame(() => requestAnimationFrame(() => hero && hero.querySelectorAll(".fade,.rv").forEach(show)));
  const rest = [...document.querySelectorAll(".fade,.rv")].filter(el => !hero || !hero.contains(el));
  if (still || !("IntersectionObserver" in window)) rest.forEach(show);
  else {
    const io = new IntersectionObserver(entries => {
      let k = 0;
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        if (en.target.classList.contains("dcat")) en.target.style.setProperty("--d", (k++ * .08) + "s");
        show(en.target); io.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0 });
    rest.forEach(el => io.observe(el));
  }

  // параллакс как у Миллидента: секция, на которую наезжает следующая, уезжает медленнее (0.3);
  const dirS = document.querySelector(".dir"), visit = document.querySelector(".visit");
  const chain = [...document.querySelectorAll(".dir, .visit")];   // замедление только там, где блок наезжает: «Первый приём» на «Направления»
  if (!still) {
    let ticking = false;
    const par = () => {
      const y = scrollY, vh = innerHeight;
      if (hero) hero.style.transform = y < vh * 1.5 ? `translate3d(0,${(y * .3).toFixed(1)}px,0)` : "";
      for (let i = 0; i < chain.length - 1; i++) {     // секция тормозит, пока на неё наезжает следующая
        const top = chain[i + 1].getBoundingClientRect().top;
        const k = Math.max(0, Math.min(vh, vh - top));
        chain[i].style.transform = k ? `translate3d(0,${(k * .3).toFixed(1)}px,0)` : "";
      }
      ticking = false;
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(par); } }, { passive: true });
    addEventListener("resize", par);
    par();
  }

  // форма записи: маска телефона, проверка, заявка уходит в WhatsApp клиники уже набранным сообщением
  const vf = document.getElementById("vform");
  if (vf) {
    const ph = vf.elements.phone, nm = vf.elements.name, ag = vf.elements.agree;
    // номер без +7; первая набранная 8 или 7 это код страны («8 916…», «+7 916…»), её отбрасываем
    let nat = "";
    const fmt = v => {
      let d = v.replace(/\D/g, "");
      if (v.trim().startsWith("+7")) d = d.slice(1);
      if (!nat && /^[78]/.test(d) && (d.length === 1 || d.length === 11)) d = d.slice(1);
      nat = d = d.slice(0, 10);
      const p = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)];
      return "+7 " + (p[0] ? `(${p[0]}` : "") + (p[1] ? `) ${p[1]}` : "") + (p[2] ? `-${p[2]}` : "") + (p[3] ? `-${p[3]}` : "");
    };
    ph.addEventListener("input", () => { ph.value = fmt(ph.value); });
    ph.addEventListener("focus", () => { if (!ph.value) ph.value = "+7 "; });
    ph.addEventListener("blur", () => { if (ph.value.replace(/\D/g, "").length <= 1) { ph.value = ""; nat = ""; } });
    const flag = (el, bad) => {
      const box = el.closest(".fld, .agree");
      box.classList.remove("bad");
      if (bad) { void box.offsetWidth; box.classList.add("bad"); }
      return bad;
    };
    [nm, ph, ag].forEach(el => el.addEventListener(el === ag ? "change" : "input", () => el.closest(".fld, .agree").classList.remove("bad")));
    vf.addEventListener("submit", ev => {
      ev.preventDefault();
      const bad = [flag(nm, !nm.value.trim()), flag(ph, ph.value.replace(/\D/g, "").length !== 11), flag(ag, !ag.checked)];
      if (bad.some(Boolean)) { (bad[0] ? nm : bad[1] ? ph : ag).focus(); return; }
      const what = (vf.querySelector("[name=what]:checked") || {}).value;
      const msg = ["Здравствуйте! Хочу записаться на приём.", `Имя: ${nm.value.trim()}`, `Телефон: ${ph.value}`]
        .concat(what ? [`Беспокоит: ${what.toLowerCase()}`] : []).join("\n");
      window.open(`https://wa.me/${vf.dataset.wa}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      vf.classList.add("done");
    });
    vf.querySelector(".vagain").onclick = () => { vf.reset(); nat = ""; vf.classList.remove("done"); };
  }

  // «Цены»: вкладки категорий, «показать все», поиск по всему прайсу; строка открывает WhatsApp с названием услуги
  const pr = document.querySelector(".prices");
  if (pr) {
    const tabs = [...pr.querySelectorAll(".pr-tab")], cats = [...pr.querySelectorAll(".pr-cat")];
    const list = pr.querySelector(".pr-list"), q = document.getElementById("prFind");
    const pick = k => {
      tabs.forEach(t => t.classList.toggle("on", t.dataset.k === k));
      cats.forEach(c => c.classList.toggle("on", c.dataset.k === k));
      const nav = pr.querySelector(".pr-nav"), t = tabs.find(t => t.dataset.k === k);
      if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: t.offsetLeft - 16, behavior: "smooth" });
      const top = list.getBoundingClientRect().top - (innerWidth > 900 ? 140 : 160);
      if (top < 0) scrollBy({ top, behavior: "smooth" });   // длинная категория была прокручена: возвращаем к началу списка
    };
    tabs.forEach(t => t.onclick = () => { q.value = ""; search(); pick(t.dataset.k); });
    pr.querySelectorAll(".pr-all").forEach(b => b.onclick = () => {
      const c = b.closest(".pr-cat"), open = c.classList.toggle("open");
      b.textContent = open ? "Свернуть" : b.dataset.more;
      if (!open) c.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    const search = () => {
      const s = q.value.trim().toLowerCase();
      pr.classList.toggle("searching-pr", !!s);
      let any = false;
      cats.forEach(c => {
        let n = 0;
        c.querySelectorAll(".pr-row").forEach(r => { const hit = !s || r.textContent.toLowerCase().includes(s); r.classList.toggle("hide", !hit); n += hit; });
        c.style.display = s ? (n ? "block" : "none") : "";
        any = any || n > 0;
      });
      list.classList.toggle("none", !!s && !any);
    };
    q.addEventListener("input", search);
    pr.addEventListener("click", ev => {
      const a = ev.target.closest(".pr-row a");
      if (!a) return;
      ev.preventDefault();
      window.open(`https://wa.me/${pr.dataset.wa}?text=${encodeURIComponent(`Здравствуйте! Хочу записаться: ${a.dataset.s.toLowerCase()}.`)}`, "_blank", "noopener");
    });
  }

  // «Врачи»: листание стрелками и свайпом; карточка с отзывом переворачивается, имя выезжает новое
  const st = document.querySelector(".dc-stage");
  if (st) {
    const slides = [...st.querySelectorAll(".dc-slide")], card = st.querySelector(".dc-card"), face = st.querySelector(".dc-face-v");
    const cur = document.getElementById("dcCur");
    let i = 0, busy = false;
    const fill = k => { face.replaceChildren(slides[k].querySelector("template").content.cloneNode(true)); };
    fill(0);
    const go = k => {
      if (busy || slides.length < 2) return;
      k = (k + slides.length) % slides.length;
      if (k === i) return;
      busy = true;
      const dir = k > i || (i === slides.length - 1 && k === 0) ? 1 : -1;
      slides[i].classList.remove("on");
      cur.textContent = String(k + 1).padStart(2, "0");
      i = k;
      const swap = () => {
        fill(k); slides[k].classList.add("on");
        card.classList.add("in"); card.style.transition = "none"; card.style.setProperty("--ry", `${-90 * dir}deg`);
        void card.offsetWidth; card.style.transition = "";
        card.style.setProperty("--ry", "0deg");
        setTimeout(() => { card.classList.remove("in"); busy = false; }, 420);
      };
      if (still) { fill(k); slides[k].classList.add("on"); busy = false; return; }
      card.style.setProperty("--ry", `${90 * dir}deg`);
      setTimeout(swap, 320);
    };
    document.getElementById("dcPrev").onclick = () => go(i - 1);
    document.getElementById("dcNext").onclick = () => go(i + 1);
    let x0 = null;
    card.addEventListener("touchstart", ev => { x0 = ev.touches[0].clientX; }, { passive: true });
    card.addEventListener("touchend", ev => {
      if (x0 === null) return;
      const dx = ev.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
    });
  }

  // «Отзывы»: слайдер листается стрелками, свайпом и мышью; полоска показывает, где мы; длинные отзывы раскрываются
  const tr = document.getElementById("rsTrack");
  if (tr) {
    const bar = document.getElementById("rsBar");
    const upd = () => {
      const w = tr.scrollWidth - tr.clientWidth, part = tr.clientWidth / tr.scrollWidth;
      bar.style.width = (part * 100) + "%";
      bar.style.left = (w > 0 ? tr.scrollLeft / w * (1 - part) * 100 : 0) + "%";
    };
    tr.addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); upd();
    const step = () => (tr.querySelector(".rc").offsetWidth + 8);
    document.getElementById("rsPrev").onclick = () => tr.scrollBy({ left: -step(), behavior: "smooth" });
    document.getElementById("rsNext").onclick = () => tr.scrollBy({ left: step(), behavior: "smooth" });
    let sx = 0, sl = 0, down = false, moved = false;
    tr.addEventListener("pointerdown", ev => { if (ev.pointerType !== "mouse") return; down = true; moved = false; sx = ev.clientX; sl = tr.scrollLeft; });
    addEventListener("pointermove", ev => {
      if (!down) return;
      const dx = ev.clientX - sx;
      if (Math.abs(dx) > 4) { moved = true; tr.classList.add("drag"); }
      if (moved) tr.scrollLeft = sl - dx;
    });
    addEventListener("pointerup", () => {
      if (!down) return; down = false;
      if (moved) { tr.classList.remove("drag"); const s = step(); tr.scrollTo({ left: Math.round(tr.scrollLeft / s) * s, behavior: "smooth" }); }
    });
    tr.addEventListener("click", ev => { if (moved) { ev.preventDefault(); ev.stopPropagation(); moved = false; } }, true);
    const fit = () => tr.querySelectorAll(".rc").forEach(c => {
      if (c.classList.contains("open")) return;
      const t = c.querySelector(".rc-t");
      c.querySelector(".rc-more").hidden = t.scrollHeight <= t.clientHeight + 2 && !c.querySelector(".rc-rep");
    });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit); addEventListener("resize", fit);
    tr.querySelectorAll(".rc-more").forEach(b => {
      const more = b.textContent;
      b.onclick = () => { const open = b.closest(".rc").classList.toggle("open"); b.textContent = open ? b.dataset.less : more; };
    });
  }

  // часы работы: статус «открыто / закрыто» по московскому времени, из тех же часов, что на Картах
  const now = document.getElementById("ctNow");
  if (now) {
    let H = []; try { H = JSON.parse(now.dataset.h); } catch (_) {}
    const days = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
    const span = d => { const h = H.find(x => x[0] === days[d]); const m = h && h[1].match(/(\d+):(\d+)\D+(\d+):(\d+)/); return m ? [m[1] * 60 + +m[2], m[3] * 60 + +m[4], `${+m[1]}:${m[2]}`] : null; };
    const tick = () => {
      const t = new Date(Date.now() + 3 * 3600e3), d = t.getUTCDay(), min = t.getUTCHours() * 60 + t.getUTCMinutes(), s = span(d);
      if (!H.length) return;
      if (s && min >= s[0] && min < s[1]) { now.className = "ct-now open"; now.textContent = "Сейчас открыто"; }
      else {
        let k = s && min < s[0] ? 0 : 1, n = span((d + k) % 7);
        while (!n && k < 7) n = span((d + ++k) % 7);
        now.className = "ct-now";
        now.textContent = n ? `Сейчас закрыто, откроемся ${k === 0 ? "сегодня" : k === 1 ? "завтра" : days[(d + k) % 7].toLowerCase()} в ${n[2]}` : "Сейчас закрыто";
      }
      now.hidden = false;
    };
    tick(); setInterval(tick, 60e3);
  }

  // подвал выезжает из-под контактов, если помещается в экран; иначе обычный
  const foot = document.getElementById("foot");
  if (foot) {
    const fit = () => foot.classList.toggle("stick", foot.offsetHeight < innerHeight - 40);
    fit(); addEventListener("resize", fit);
  }

  // карта контактов: серые тайлы Esri (без ключа, русские подписи) вокруг клиники, булавка по центру; клик открывает Яндекс Карты
  const map = document.getElementById("ctMap");
  if (map) {
    const [lat, lon] = map.dataset.ll.split(",").map(Number), Z = 16, T = 256;
    const wx = (lon + 180) / 360 * T * 2 ** Z;
    const s = Math.sin(lat * Math.PI / 180), wy = (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * T * 2 ** Z;
    const draw = () => {
      const W = map.clientWidth, H = map.clientHeight, x0 = wx - W / 2, y0 = wy - H / 2 + 40;   // клиника чуть ниже центра, над ней булавка
      const frag = document.createDocumentFragment();
      for (let tx = Math.floor(x0 / T); tx * T < x0 + W; tx++) for (let ty = Math.floor(y0 / T); ty * T < y0 + H; ty++) {
        const im = new Image(); im.alt = ""; im.draggable = false;
        im.src = `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/${Z}/${ty}/${tx}`;
        im.style.left = (tx * T - x0).toFixed(0) + "px"; im.style.top = (ty * T - y0).toFixed(0) + "px";
        frag.appendChild(im);
      }
      map.replaceChildren(frag);
      const pin = map.parentNode.querySelector(".ct-pin");
      if (pin) pin.style.top = (H / 2 - 40) + "px";
    };
    draw(); let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(draw, 150); });
  }

  // «Вопросы»: аккордеон, открыт один ответ за раз; «Показать ещё» раскрывает остальные вопросы
  document.querySelectorAll(".fq-q").forEach(q => q.addEventListener("click", () => {
    const it = q.closest(".fq-it"), open = !it.classList.contains("open");
    document.querySelectorAll(".fq-it.open").forEach(o => { o.classList.remove("open"); o.querySelector(".fq-q").setAttribute("aria-expanded", "false"); });
    it.classList.toggle("open", open); q.setAttribute("aria-expanded", open);
  }));
  const fqMore = document.querySelector(".fq-more");
  if (fqMore) fqMore.onclick = () => {
    const list = fqMore.closest(".fq-list"); list.classList.add("all");
    list.querySelectorAll(".fq-it.more").forEach(el => el.classList.remove("fade"));
  };

  // ссылки на вопросы из меню («Рассрочка», «Гарантии», «Оплата»): открывают нужный ответ, даже если он среди скрытых
  document.addEventListener("click", ev => {
    const a = ev.target.closest && ev.target.closest('a[href^="#"]');
    const it = a && a.getAttribute("href").length > 1 && document.getElementById(a.getAttribute("href").slice(1));
    if (!it || !it.classList.contains("fq-it")) return;
    ev.preventDefault();
    const list = it.closest(".fq-list");
    if (it.classList.contains("more")) { list.classList.add("all"); list.querySelectorAll(".fq-it.more").forEach(el => el.classList.remove("fade")); }
    it.classList.remove("fade");
    if (!it.classList.contains("open")) it.querySelector(".fq-q").click();
    setTimeout(() => it.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  });

  // плавающая кнопка записи на телефоне
  const mcta = document.getElementById("mcta");
  if (mcta) {
    const seen = new Set();
    const watch = [document.getElementById("vform"), document.getElementById("foot")].filter(Boolean);
    const upd = () => mcta.classList.toggle("on", scrollY > innerHeight * .8 && !seen.size);
    if ("IntersectionObserver" in window) {
      const io2 = new IntersectionObserver(es => { es.forEach(en => en.isIntersecting ? seen.add(en.target) : seen.delete(en.target)); upd(); });
      watch.forEach(w => io2.observe(w));
    }
    addEventListener("scroll", upd, { passive: true }); upd();
  }
})();
