/* =========================================================
   infinite scroll · lógica e interacción
   - Lenis (scroll suave) sincronizado con GSAP ScrollTrigger
   - Animaciones de scroll: timelines, pin + scrub y toggleActions
   - Captcha de entrada, menú responsive, cuestionario y cálculo de km
   ========================================================= */

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fmt = (n, dec = 0) => new Intl.NumberFormat("es-ES", { maximumFractionDigits: dec, minimumFractionDigits: dec, useGrouping: "always" }).format(n);
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ---------------------------------------------------------
   1. Lenis + ScrollTrigger
   --------------------------------------------------------- */
let lenis = null;
if (!reduceMotion) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop(); // bloqueado hasta marcar el captcha
}

function irA(destino, opciones = {}) {
  const el = typeof destino === "string" ? $(destino) : destino;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.4, ...opciones });
  else el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
}

/* ---------------------------------------------------------
   2. Entrada · captcha «I'm a scroller»
   --------------------------------------------------------- */
const entrada = $("#entrada");
const casillaBtn = $("#captcha-casilla");
const casilla = $(".captcha__casilla", casillaBtn);
let entrando = false;

casillaBtn.addEventListener("click", () => {
  if (entrando) return; // evita lanzar la entrada dos veces con clics repetidos
  entrando = true;
  casilla.classList.add("is-ok");
  casillaBtn.setAttribute("aria-pressed", "true");
  entrarAlHero(); // sin esperas: el confeti arranca con el clic
});

function entrarAlHero() {
  document.body.classList.remove("bloqueado");
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo(0, 0);
  $("#inicio").focus({ preventScroll: true });
  gsap.to(entrada, {
    autoAlpha: 0, duration: reduceMotion ? 0 : 0.35, ease: "power2.out",
    onComplete: () => { entrada.hidden = true; lenis?.start(); ScrollTrigger.refresh(); },
  });
  animarHero();
}

/* ---------------------------------------------------------
   3. Menú responsive + anclas con Lenis + item activo
   --------------------------------------------------------- */
const menuBoton = $("#menu-boton");
const menuLista = $("#menu-lista");
menuBoton.addEventListener("click", () => {
  const abierto = menuBoton.getAttribute("aria-expanded") === "true";
  menuBoton.setAttribute("aria-expanded", String(!abierto));
  menuLista.classList.toggle("hidden", abierto);
  menuLista.classList.toggle("flex", !abierto);
});

$$('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    const destino = $(id);
    if (!destino || destino.hidden) return;
    e.preventDefault();
    irA(destino);
    if (window.innerWidth < 768) { menuBoton.setAttribute("aria-expanded", "false"); menuLista.classList.add("hidden"); menuLista.classList.remove("flex"); }
  });
});

function marcarMenu(clave) {
  const mapa = { inicio: "#inicio", contexto: "#contexto", datos: "#datos", cuestionario: "#cuestionario", resultado: "#cuestionario" };
  $$(".menu__link[href]").forEach((l) => l.setAttribute("aria-current", String(l.getAttribute("href") === mapa[clave])));
}
function vigilarSecciones() {
  $$("[data-seccion]").forEach((sec) => {
    if (sec.hidden || sec.dataset.vigilada) return;
    sec.dataset.vigilada = "1";
    ScrollTrigger.create({
      trigger: sec, start: "top 50%", end: "bottom 50%", refreshPriority: -1,
      onToggle: (self) => self.isActive && marcarMenu(sec.dataset.seccion),
    });
  });
}
vigilarSecciones();
marcarMenu("inicio");

/* ---------------------------------------------------------
   4. Animaciones de la introducción
   --------------------------------------------------------- */
// Fondo de puntos: se desvanece a medida que bajas
gsap.to(".fondo-puntos", {
  opacity: 0.12, ease: "none",
  scrollTrigger: { trigger: "#contexto", start: "top bottom", end: "bottom top", scrub: true },
});

function animarHero() {
  if (reduceMotion) return;
  gsap.timeline()
    .from(".hero-titulo span", { yPercent: 110, opacity: 0, duration: 0.9, stagger: 0.12, ease: "power4.out" })
    .from("#inicio .cuerpo, #inicio .glass, #inicio .burbuja", { y: 30, opacity: 0, duration: 0.6, stagger: 0.08 }, "-=0.5")
    .add(confeti, 0); // a la vez que el título, desde el primer instante
}

// Los emojis y pegatinas del hero caen como confeti desde arriba hasta su sitio, girando y creciendo
function confeti() {
  const tl = gsap.timeline();
  $$("#inicio .deco").forEach((d, i) => {
    const salida = d.getBoundingClientRect().bottom + gsap.utils.random(60, 240); // hasta quedar fuera por arriba
    const t = i * 0.07 + gsap.utils.random(0, 0.3), dur = gsap.utils.random(1.3, 2.1);
    tl.from(d, { y: -salida, duration: dur, ease: "back.out(1.1)" }, t)
      .from(d, { x: gsap.utils.random(-180, 180), duration: dur, ease: "sine.out" }, t)
      .from(d, { rotation: gsap.utils.random(-540, 540), duration: dur, ease: "power2.out" }, t)
      .from(d, { scale: 0.2, duration: dur * 0.6, ease: "back.out(2)" }, t)
      .from(d, { opacity: 0, duration: 0.2 }, t);
  });
  return tl;
}

// Modo oscuro: --noche va de 0 (claro) a 1 (oscuro) y tiñe el fondo; el menú cambia a mitad de camino
const raiz = document.documentElement;
const menuNoche = (p) => document.body.classList.toggle("es-noche", p > 0.5);
function ponerNoche(p) {
  raiz.style.setProperty("--noche", p);
  menuNoche(p);
}

const mm = gsap.matchMedia();
mm.add({ escritorio: "(min-width: 1024px)", movil: "(max-width: 1023px)", reducir: "(prefers-reduced-motion: reduce)" }, (ctx) => {
  const { escritorio, reducir } = ctx.conditions;
  if (reducir) {
    // Sin animación: el modo oscuro cambia de golpe al llegar al cuestionario
    ScrollTrigger.create({
      trigger: "#cuestionario", start: "top 60%",
      onEnter: () => ponerNoche(1), onLeaveBack: () => ponerNoche(0),
    });
    return;
  }

  // Hero: el título se aleja con el scroll (scrub)
  gsap.to(".hero-titulo", {
    yPercent: -30, scale: 0.92, opacity: 0.2, ease: "none",
    scrollTrigger: { trigger: "#inicio", start: "top top", end: "bottom top", scrub: true },
  });

  // 01 Contexto: timeline con SCRUB. Las ventanas entran y el chat se escribe solo
  const tlContexto = gsap.timeline({
    scrollTrigger: { trigger: "#contexto", start: "top 75%", end: escritorio ? "center 45%" : "bottom 70%", scrub: 1 },
  });
  tlContexto
    .from(".ventana-a", { x: 200, y: 120, rotate: 18, opacity: 0, ease: "power2.out" })
    .from(".ventana-b", { x: 260, y: 200, rotate: -16, opacity: 0, ease: "power2.out" }, "<0.2")
    .from(".chat__msg", { y: 30, opacity: 0, stagger: 0.3 }, "<0.1")
    .from("#contexto .deco", { scale: 0, opacity: 0, stagger: 0.1 }, "<");

  // 02 Quiénes somos: la selección de texto crece con el scroll (scrub)
  gsap.timeline({
    scrollTrigger: { trigger: "#quienes", start: "top 70%", end: "top 20%", scrub: 1 },
  })
    .from(".seleccion__fondo", { scaleX: 0, ease: "none" })
    .from(".seleccion__tirador", { opacity: 0 }, "<")
    .from(".copiar-pegar", { y: 20, opacity: 0, scale: 0.6 }, ">-0.1");

  gsap.from("#quienes .carpeta", {
    y: 60, opacity: 0, rotate: () => gsap.utils.random(-12, 12), stagger: 0.12, duration: 0.7, ease: "back.out(1.6)",
    scrollTrigger: { trigger: ".carpetas", start: "top 85%", toggleActions: "play none none reverse" },
  });

  // 03 Cómo usar: TOGGLE ACTIONS
  gsap.from(".paso", {
    y: 80, opacity: 0, rotate: 6, stagger: 0.18, duration: 0.8, ease: "power3.out",
    scrollTrigger: { trigger: ".pasos", start: "top 80%", toggleActions: "play none none reverse" },
  });

  // 04 Datos: scroll HORIZONTAL con pin (solo escritorio)
  if (escritorio) {
    const pista = $(".datos-pista");
    const distancia = () => pista.scrollWidth - window.innerWidth;
    gsap.to(pista, {
      x: () => -distancia(), ease: "none",
      scrollTrigger: {
        trigger: "#datos", start: "top top", end: () => "+=" + distancia(), pin: true, scrub: 1, invalidateOnRefresh: true,
        onUpdate: (self) => gsap.set(".datos-progreso", { scaleX: self.progress }),
      },
    });
  } else {
    gsap.utils.toArray(".dato").forEach((d) =>
      gsap.from(d, { y: 60, opacity: 0, duration: 0.6, scrollTrigger: { trigger: d, start: "top 85%", toggleActions: "play none none reverse" } }));
  }

  // Datos → cuestionario: el fondo se oscurece con el scroll (scrub) mientras se va el botón de los datos y aparece el formulario.
  // Va después del pin de los datos para que ScrollTrigger cuente su espacio extra.
  const tlNoche = gsap.timeline({
    scrollTrigger: { trigger: "#cuestionario", start: "top 85%", end: "top 25%", scrub: true },
    onUpdate: () => menuNoche(tlNoche.progress()),
  });
  tlNoche
    .fromTo(raiz, { "--noche": 0 }, { "--noche": 1, duration: 1, ease: "sine.inOut" })
    .to(".datos-cta", { opacity: 0, duration: 0.45, ease: "none" }, 0)
    .from("#calculadora, #cuestionario .deco", { opacity: 0, duration: 0.6, ease: "none" }, 0.4);

  // Emojis: pequeño parallax en todas las secciones
  gsap.utils.toArray("section .deco").forEach((d) => {
    gsap.to(d, { yPercent: gsap.utils.random(-60, -20), ease: "none", scrollTrigger: { trigger: d.closest("section"), start: "top bottom", end: "bottom top", scrub: true } });
  });

  // Bordes del viewport: al entrar por abajo y salir por arriba, los bloques crecen/encogen y se desenfocan (scrub)
  // Fuera el hero, los datos (scroll horizontal con pin), el cuestionario y la carga; fuera también las piezas con
  // transform o filter propios en CSS (botones glass, carné) para no pisar su hover ni su sombra.
  const BORDE = "main h2, main h3, main .cuerpo, main .nota, main .chat, main .ventana:not(.dato), main .carpetas, main .barras, main .escalera, main .km-gigante";
  const oculto = { scale: 0.88, filter: "blur(14px)" }, visible = { scale: 1, filter: "blur(0px)" };
  gsap.utils.toArray(BORDE).filter((el) => !el.closest("#inicio, #datos, #cuestionario, #carga")).forEach((el) => {
    gsap.fromTo(el, oculto, { ...visible, ease: "power2.out", scrollTrigger: { trigger: el, start: "top bottom", end: "top 65%", scrub: true } });
    gsap.fromTo(el, visible, { ...oculto, ease: "power2.in", immediateRender: false, scrollTrigger: { trigger: el, start: "bottom 35%", end: "bottom top", scrub: true } });
  });

  // SplitText: los titulares suben línea a línea desde una máscara; los párrafos de lectura se iluminan palabra a palabra con el scroll
  gsap.utils.toArray("#contexto h2, #como-usar h2").forEach((h) => {
    SplitText.create(h, {
      type: "lines", mask: "lines", autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, {
        yPercent: 110, duration: 0.9, stagger: 0.12, ease: "power4.out",
        scrollTrigger: { trigger: h, start: "top 85%", toggleActions: "play none none reverse" },
      }),
    });
  });
  gsap.utils.toArray(".lectura").forEach((p) => {
    SplitText.create(p, {
      type: "words", autoSplit: true,
      onSplit: (self) => gsap.from(self.words, {
        opacity: 0.2, stagger: 0.1, ease: "none",
        scrollTrigger: { trigger: p, start: "top 80%", end: "bottom 55%", scrub: true },
      }),
    });
  });
});

/* ---------------------------------------------------------
   5. Cuestionario (nudo)
   --------------------------------------------------------- */
const form = $("#calculadora");
const preguntas = $$(".pregunta", form);
const contador = $("#cuestionario-contador");
const atras = $("#cuestionario-atras");
const progreso = $("#cuestionario-progreso");
const respuestas = {};
let paso = 0;

preguntas.forEach(() => {
  const b = document.createElement("span");
  b.className = "progreso-pregunta";
  progreso.append(b);
});

function mostrarPregunta(i, dir = 1) {
  const actual = preguntas[paso];
  const nueva = preguntas[i];
  const cambiar = () => {
    actual.hidden = true;
    nueva.hidden = false;
    paso = i;
    contador.textContent = `pregunta ${i + 1} de ${preguntas.length}`;
    atras.hidden = i === 0;
    $$(".progreso-pregunta", progreso).forEach((b, k) => b.classList.toggle("is-hecha", k <= i));
    if (!reduceMotion) gsap.from(nueva, { x: 60 * dir, opacity: 0, duration: 0.4, ease: "power2.out" });
    $("button", nueva)?.focus({ preventScroll: true });
  };
  if (actual === nueva || reduceMotion) return cambiar();
  gsap.to(actual, { x: -60 * dir, opacity: 0, duration: 0.25, onComplete: () => { gsap.set(actual, { clearProps: "all" }); cambiar(); } });
}

preguntas.forEach((fs, i) => {
  const clave = fs.dataset.pregunta;
  const multiple = fs.dataset.tipo === "multiple";
  const siguiente = $("[data-siguiente]", fs);
  $$(".glass--opcion", fs).forEach((op) => {
    op.addEventListener("click", () => {
      if (multiple) {
        op.setAttribute("aria-pressed", String(op.getAttribute("aria-pressed") !== "true"));
        const sel = $$('.glass--opcion[aria-pressed="true"]', fs);
        respuestas[clave] = sel.map((s) => ({ valor: parseFloat(s.dataset.valor), app: s.dataset.app }));
        siguiente.disabled = sel.length === 0;
        return;
      }
      $$(".glass--opcion", fs).forEach((o) => o.setAttribute("aria-pressed", "false"));
      op.setAttribute("aria-pressed", "true");
      respuestas[clave] = parseFloat(op.dataset.valor);
      setTimeout(() => avanzar(i), reduceMotion ? 0 : 280);
    });
  });
  siguiente?.addEventListener("click", () => avanzar(i));
});
atras.addEventListener("click", () => paso > 0 && mostrarPregunta(paso - 1, -1));
mostrarPregunta(0);

function avanzar(i) {
  if (i < preguntas.length - 1) mostrarPregunta(i + 1);
  else empezarCarga();
}

/* ---------------------------------------------------------
   6. Cálculo (fórmula de «PREGUNTAS PARA LA CALCULADORA»)
   --------------------------------------------------------- */
const MEDIA_KM_ANO = 57;     // Sensor Tower 90 min/día × fórmula (R2)
const ANDADO_KM_ANO = 1376;  // Althoff 2017: 4.961 pasos × 0,76 m × 365 (R3)
const LUNA_KM = 384400;
const ESCALERA = [
  { km: 8.8, txt: "el Everest", frase: "escalar el Everest (8.849 m)… con el pulgar", ref: 13 },
  { km: 67, txt: "Madrid–Toledo", frase: "de Madrid a Toledo" },
  { km: 303, txt: "Madrid–Valencia", frase: "de Madrid a Valencia" },
  { km: 505, txt: "Madrid–Barcelona", frase: "de Madrid a Barcelona" },
  { km: 1053, txt: "Madrid–París", frase: "de Madrid a París" },
  { km: 1869, txt: "Madrid–Berlín", frase: "de Madrid a Berlín" },
  { km: 3440, txt: "Madrid–Moscú", frase: "de Madrid a Moscú" },
  { km: 5768, txt: "Madrid–Nueva York (cruzando el Atlántico a nado, con el dedo)", frase: "de Madrid a Nueva York" },
  { km: 10762, txt: "Madrid–Tokio", frase: "de Madrid a Tokio" },
  { km: 40075, txt: "La vuelta a la Tierra por el ecuador", frase: "dar la vuelta a la Tierra", ref: 14 },
  { km: LUNA_KM, txt: "De la Tierra a la Luna", frase: "a la Luna", ref: 12 },
];

function calcular(r) {
  const apps = r.apps?.length ? r.apps : [{ valor: 1, app: "TikTok" }];
  const factorApp = apps.reduce((s, a) => s + a.valor, 0) / apps.length;
  const contenidosDia = (r.horas * 3600) / r.segundos;
  const cmDia = contenidosDia * r.movil * factorApp;
  const kmAno = (cmDia * (r.semana ?? 1) * 365) / 100000;
  const N = r.anos;
  const X = N < 1 ? kmAno * N : kmAno + kmAno * (N - 1) * (r.antes ?? 1);
  const M = MEDIA_KM_ANO * N;
  const A = ANDADO_KM_ANO * N;
  return { X, N, D: cmDia / 100, K: kmAno, M, A, P: Math.abs(X / M - 1) * 100, Q: (X / A) * 100, contenidosDia };
}

function nivel(X) {
  if (X < 50) return "Scroller de domingo";
  if (X < 250) return "Scroller de fondo";
  if (X < 1000) return "Maratoniano del feed";
  return "Leyenda del infinite scroll";
}

const textoAnos = (N) => (N < 1 ? "unos meses" : N === 1 ? "1 año" : `${fmt(N, N % 1 ? 1 : 0)} años`);

/* ---------------------------------------------------------
   7. Pantalla de carga
   --------------------------------------------------------- */
const MENSAJES = ["sumando pulgares · restando dignidad", "midiendo tu pantalla en centímetros", "contando vídeos de gatos", "convirtiendo excusas en kilómetros", "casi… (eso dijiste ayer)"];
function empezarCarga() {
  const carga = $("#carga");
  carga.hidden = false;
  document.body.classList.add("cargando");
  ScrollTrigger.refresh();
  vigilarSecciones();
  irA(carga, { duration: 1 });

  const estado = { p: 0 };
  let m = 0;
  const rotar = setInterval(() => { m = (m + 1) % MENSAJES.length; $("#carga-mensaje").textContent = MENSAJES[m]; }, 900);
  gsap.to(estado, {
    p: 100, duration: reduceMotion ? 0.3 : 4.2, ease: "power1.inOut", delay: reduceMotion ? 0 : 0.8,
    onUpdate: () => {
      $("#carga-progreso").style.width = `${estado.p}%`;
      $("#carga-barra").setAttribute("aria-valuenow", Math.round(estado.p));
    },
    onComplete: () => {
      clearInterval(rotar);
      document.body.classList.remove("cargando");
      mostrarResultado(calcular(respuestas));
    },
  });
}

/* ---------------------------------------------------------
   8. Desenlace: pinta el resultado y sus animaciones
   --------------------------------------------------------- */
function mostrarResultado(r) {
  const secciones = ["#resultado", "#mundo", "#piernas", "#mapa"].map((s) => $(s));
  secciones.forEach((s) => (s.hidden = false));

  const Xr = Math.round(r.X);
  $$(".r-x-texto").forEach((e) => (e.textContent = fmt(Xr)));
  $$(".r-n").forEach((e) => (e.textContent = textoAnos(r.N)));
  $("#r-d").textContent = fmt(Math.round(r.D));
  $("#r-desde").textContent = Math.round(new Date().getFullYear() - r.N);
  $("#r-nivel").textContent = nivel(r.X);

  // R2
  const Pr = Math.round(r.P);
  $("#r-mundo-titular").textContent =
    r.X > r.M * 1.1 ? `Has scrolleado un ${fmt(Pr)} % más que la media.`
    : r.X < r.M * 0.9 ? `Has scrolleado un ${fmt(Pr)} % menos que la media.`
    : "Scrolleas como la media.";
  $("#r-m").textContent = fmt(Math.round(r.M));
  $("#r-m2").textContent = fmt(Math.round(r.M));

  // R3
  $("#r-a").textContent = fmt(Math.round(r.A));
  const Qtxt = r.Q < 10 ? fmt(r.Q, 1) : fmt(Math.round(r.Q));
  $("#r-q").textContent = `${Qtxt} km`;
  $(".r-q2").textContent = Qtxt;
  $("#r-piernas-cierre").textContent =
    r.Q < 10 ? "Tus piernas siguen ganando." : r.Q <= 50 ? "Tu pulgar ya les pisa los talones." : "Tu pulgar va a adelantar a tus piernas.";

  // R4 · escalera de distancias
  let idx = -1;
  ESCALERA.forEach((d, i) => { if (r.X >= d.km) idx = i; });
  const sig = ESCALERA[idx + 1];
  $("#r-destino").textContent = idx >= 0 ? (idx === 0 ? `a ${ESCALERA[0].frase}` : ESCALERA[idx].frase) : "casi hasta la cima del Everest (y sin oxígeno)";
  if (sig) {
    const ant = idx >= 0 ? ESCALERA[idx].km : 0;
    const pct = Math.round(((r.X - ant) / (sig.km - ant)) * 100);
    $("#r-siguiente").textContent = `Y ya vas por el ${pct} % del camino ${sig.frase.startsWith("de ") ? "hasta " + sig.frase.replace(/^de Madrid a /, "") : "para " + sig.frase}.`;
  }
  $("#r-k").textContent = fmt(r.K, r.K < 10 ? 1 : 0);
  $("#r-luna").textContent = r.K > 0 ? Math.round(new Date().getFullYear() + (LUNA_KM - r.X) / r.K) : "∞";

  const escalera = $("#escalera");
  escalera.innerHTML = "";
  ESCALERA.forEach((d, i) => {
    const li = document.createElement("li");
    li.className = "escalera__fila" + (i <= idx ? " is-superado" : i === idx + 1 ? " is-siguiente" : " is-lejos");
    const km = document.createElement("span");
    km.className = "font-medium text-azul-scroll";
    km.textContent = `${fmt(d.km, d.km < 10 ? 1 : 0)} km`;
    const txt = document.createElement("span");
    txt.textContent = `${i <= idx ? "✓ " : ""}${d.txt}${d.ref ? ` [${d.ref}]` : ""}`;
    li.append(km, txt);
    escalera.append(li);
  });

  ScrollTrigger.refresh();
  vigilarSecciones();
  animarResultado(r);
  animarGlobo(r, idx);
  irA("#resultado", { duration: 1.2 });
  // en adelante el cuestionario y la carga no hacen falta para volver a bajar
}

/* ---------------------------------------------------------
   9. Globo 3D: un trazo sale de Madrid y llega hasta donde ha llegado tu pulgar
   models/globo.glb trae una animación «rutas» con un tramo por escalón de ESCALERA (lo genera tools/generar_globo.js);
   en vez de reproducirla, movemos su currentTime con GSAP para dar un ease-out fuerte.
   --------------------------------------------------------- */
const globo = $("#globo");
const rutasGlobo = fetch("models/rutas.json").then((res) => res.json());
globo.addEventListener("progress", (e) => { $("#globo-porcentaje").textContent = `${Math.round(e.detail.totalProgress * 100)} %`; });
globo.addEventListener("load", () => ($("#globo-carga").hidden = true));
globo.addEventListener("error", () => { $("#globo-carga").textContent = "No se ha podido cargar el globo."; });

// punto medio (lon, lat) entre dos puntos de la esfera, para centrar la cámara en la ruta
function puntoMedio([lon1, lat1], [lon2, lat2]) {
  const v = (lon, lat) => [Math.cos(lat * Math.PI / 180) * Math.sin(lon * Math.PI / 180), Math.sin(lat * Math.PI / 180), Math.cos(lat * Math.PI / 180) * Math.cos(lon * Math.PI / 180)];
  const [a, b] = [v(lon1, lat1), v(lon2, lat2)], m = a.map((x, i) => x + b[i]);
  return [Math.atan2(m[0], m[2]) * 180 / Math.PI, Math.atan2(m[1], Math.hypot(m[0], m[2])) * 180 / Math.PI];
}

async function animarGlobo(r, idx) {
  const datos = await rutasGlobo;
  if (!globo.loaded) await new Promise((ok) => globo.addEventListener("load", ok, { once: true }));
  // idx = último escalón superado: 1-8 → Toledo…Tokio (rutas 0-7), 9-10 → vuelta al mundo (ruta 8); antes de Toledo, tramo parcial hacia Toledo
  const parcial = idx < 1;
  const ruta = datos.rutas[parcial ? 0 : Math.min(idx, 9) - 1];
  const p = parcial ? Math.min(1, r.X / ESCALERA[1].km) : 1;
  const medio = ruta.nombre === "La vuelta al mundo" ? [datos.madrid[0], 15] : puntoMedio(datos.madrid, [ruta.lon, ruta.lat]);
  const [lon, lat] = [medio[0], medio[1] * 0.6]; // mirar menos «desde arriba» para que se vean los dos extremos
  // con fov 30° el globo (radio 1) y el trazo elevado (hasta 1,2) caben desde ~5 m; más cerca se corta por arriba y abajo
  const distancia = ruta.largo < 0.12 ? 4.6 : ruta.largo < 0.7 ? 5 : 5.4;
  $("#globo-pie").textContent = `Madrid → ${ruta.nombre}${parcial ? ` (${Math.round(p * 100)} %)` : ""} · arrástralo para girarlo.`;

  globo.animationName = "rutas";
  await globo.updateComplete; // sin esto la animación aún no existe y currentTime no hace nada
  globo.pause();
  const fin = ruta.ini + datos.duracion * p, cam = { th: 0, ph: 75, d: 4.6 };
  const ponerCamara = () => (globo.cameraOrbit = `${cam.th}deg ${cam.ph}deg ${cam.d}m`);
  const arrancar = () => {
    if (reduceMotion) { Object.assign(cam, { th: lon, ph: 90 - lat, d: distancia }); ponerCamara(); globo.currentTime = fin; return; }
    globo.currentTime = ruta.ini - 0.03; // todo el trazo aún apagado
    gsap.to(cam, { th: lon, ph: 90 - lat, d: distancia, duration: 1.8, ease: "power3.inOut", onUpdate: ponerCamara });
    const t = { v: ruta.ini - 0.03 };
    // expo.out: el trazo sale disparado y frena al llegar
    gsap.to(t, {
      v: fin, duration: 2.6, delay: 0.5, ease: "expo.out", onUpdate: () => (globo.currentTime = t.v),
      // con el trazo completo, un destello recorre la ruta una y otra vez
      onComplete: () => {
        if (parcial) return;
        const u = { v: fin };
        gsap.to(u, { v: fin + datos.destello, duration: 2.4, ease: "power1.inOut", repeat: -1, repeatDelay: 0.8, onUpdate: () => (globo.currentTime = u.v) });
      },
    });
  };
  ScrollTrigger.create({ trigger: globo, start: "top 75%", once: true, onEnter: arrancar });
}

function animarResultado(r) {
  const Xr = Math.round(r.X);
  const cifra = $("#r-x");
  if (reduceMotion) { cifra.textContent = fmt(Xr); }
  else {
    const o = { v: 0 };
    gsap.to(o, { v: Xr, duration: 2.4, ease: "power3.out", delay: 1, onUpdate: () => (cifra.textContent = fmt(Math.round(o.v))) });
  }
  const max = Math.max(r.X, r.M);
  gsap.set("#barra-tu", { width: `${(r.X / max) * 100}%` });
  gsap.set("#barra-media", { width: `${(r.M / max) * 100}%` });
  gsap.set("#barra-pulgar", { width: `${Math.min(r.Q, 100)}%` });
  if (reduceMotion) return;

  // Barras «Tú» vs «Media mundial» crecen con el scroll (scrub)
  gsap.from("#barra-tu, #barra-media", {
    scaleX: 0, stagger: 0.2, ease: "none",
    scrollTrigger: { trigger: "#mundo .barras", start: "top 85%", end: "top 40%", scrub: 1 },
  });
  gsap.from("#barra-pulgar, #piernas .barra-comparacion--media", {
    scaleX: 0, ease: "power2.out", duration: 1, stagger: 0.2,
    scrollTrigger: { trigger: "#piernas", start: "top 60%", toggleActions: "play none none reverse" },
  });
  gsap.fromTo(".escalera__fila", { x: -40, opacity: 0 }, {
    x: 0, opacity: 1, stagger: 0.06, duration: 0.5,
    scrollTrigger: { trigger: "#escalera", start: "top 80%", toggleActions: "play none none reverse" },
  });
  gsap.from("#resultado .carne", {
    rotate: -25, y: 120, opacity: 0, duration: 1, ease: "back.out(1.4)",
    scrollTrigger: { trigger: "#resultado .carne", start: "top 90%", toggleActions: "play none none reverse" },
  });
}

/* ---------------------------------------------------------
   9. Compartir
   --------------------------------------------------------- */
$("#compartir").addEventListener("click", async () => {
  const texto = `Mi pulgar ha scrolleado ${$("#r-x").textContent} km. ¿Y el tuyo? · infinite scroll`;
  try {
    if (navigator.share) await navigator.share({ title: "infinite scroll", text: texto, url: location.href });
    else { await navigator.clipboard.writeText(`${texto} ${location.href}`); $("#compartir").textContent = "¡Copiado! ✓"; }
  } catch { /* el usuario canceló */ }
});

window.addEventListener("load", () => ScrollTrigger.refresh());
