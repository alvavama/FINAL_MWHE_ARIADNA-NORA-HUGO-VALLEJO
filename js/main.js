gsap.registerPlugin(ScrollTrigger, SplitText);

const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;
const fmt = (n, dec = 0) =>
  new Intl.NumberFormat("es-ES", {
    maximumFractionDigits: dec,
    minimumFractionDigits: dec,
    useGrouping: "always",
  }).format(n);
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

let lenis = null;
if (!reduceMotion) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}

function irA(destino, opciones = {}) {
  const el = typeof destino === "string" ? $(destino) : destino;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.4, ...opciones });
  else el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
}

const entrada = $("#entrada");
const casillaBtn = $("#captcha-casilla");
const casilla = $(".captcha__casilla", casillaBtn);
let entrando = false;

casillaBtn.addEventListener("click", () => {
  if (entrando) return;
  entrando = true;
  casilla.classList.add("is-ok");
  casillaBtn.setAttribute("aria-pressed", "true");
  entrarAlHero();
});

function entrarAlHero() {
  document.body.classList.remove("bloqueado");
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo(0, 0);
  $("#inicio").focus({ preventScroll: true });
  gsap.to(entrada, {
    autoAlpha: 0,
    duration: reduceMotion ? 0 : 0.35,
    ease: "power2.out",
    onComplete: () => {
      entrada.hidden = true;
      lenis?.start();
      ScrollTrigger.refresh();
    },
  });
  animarHero();
}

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
    if (window.innerWidth < 768) {
      menuBoton.setAttribute("aria-expanded", "false");
      menuLista.classList.add("hidden");
      menuLista.classList.remove("flex");
    }
  });
});

function marcarMenu(clave) {
  const mapa = {
    inicio: "#inicio",
    contexto: "#contexto",
    datos: "#datos",
    cuestionario: "#cuestionario",
    resultado: "#cuestionario",
  };
  $$(".menu__link[href]").forEach((l) =>
    l.setAttribute(
      "aria-current",
      String(l.getAttribute("href") === mapa[clave])
    )
  );
}
function vigilarSecciones() {
  $$("[data-seccion]").forEach((sec) => {
    if (sec.hidden || sec.dataset.vigilada) return;
    sec.dataset.vigilada = "1";
    ScrollTrigger.create({
      trigger: sec,
      start: "top 50%",
      end: "bottom 50%",
      refreshPriority: -1,
      onToggle: (self) => self.isActive && marcarMenu(sec.dataset.seccion),
    });
  });
}
vigilarSecciones();
marcarMenu("inicio");

gsap.to(".fondo-puntos", {
  opacity: 0.12,
  ease: "none",
  scrollTrigger: {
    trigger: "#contexto",
    start: "top bottom",
    end: "bottom top",
    scrub: true,
  },
});

function animarHero() {
  if (reduceMotion) return;
  gsap
    .timeline()
    .from(".hero-titulo span", {
      yPercent: 110,
      opacity: 0,
      duration: 0.9,
      stagger: 0.12,
      ease: "power4.out",
    })
    .from(
      "#inicio .cuerpo, #inicio .glass, #inicio .burbuja",
      { y: 30, opacity: 0, duration: 0.6, stagger: 0.08 },
      "-=0.5"
    )
    .add(confeti, 0);
}

function confeti() {
  const tl = gsap.timeline();
  $$("#inicio .deco").forEach((d, i) => {
    const salida =
      d.getBoundingClientRect().bottom + gsap.utils.random(60, 240);
    const t = i * 0.07 + gsap.utils.random(0, 0.3),
      dur = gsap.utils.random(1.3, 2.1);
    tl.from(d, { y: -salida, duration: dur, ease: "back.out(1.1)" }, t)
      .from(
        d,
        { x: gsap.utils.random(-180, 180), duration: dur, ease: "sine.out" },
        t
      )
      .from(
        d,
        {
          rotation: gsap.utils.random(-540, 540),
          duration: dur,
          ease: "power2.out",
        },
        t
      )
      .from(d, { scale: 0.2, duration: dur * 0.6, ease: "back.out(2)" }, t)
      .from(d, { opacity: 0, duration: 0.2 }, t);
  });
  return tl;
}

const raiz = document.documentElement;
const menuNoche = (p) => document.body.classList.toggle("es-noche", p > 0.5);
function ponerNoche(p) {
  raiz.style.setProperty("--noche", p);
  menuNoche(p);
}

const mm = gsap.matchMedia();
mm.add(
  {
    escritorio: "(min-width: 1024px)",
    movil: "(max-width: 1023px)",
    reducir: "(prefers-reduced-motion: reduce)",
  },
  (ctx) => {
    const { escritorio, reducir } = ctx.conditions;
    if (reducir) {
      ScrollTrigger.create({
        trigger: "#cuestionario",
        start: "top 60%",
        onEnter: () => ponerNoche(1),
        onLeaveBack: () => ponerNoche(0),
      });
      return;
    }

    gsap.to(".hero-titulo", {
      yPercent: -30,
      scale: 0.92,
      opacity: 0.2,
      ease: "none",
      scrollTrigger: {
        trigger: "#inicio",
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
    });

    const tlContexto = gsap.timeline({
      scrollTrigger: {
        trigger: "#contexto",
        start: "top 75%",
        end: escritorio ? "center 45%" : "bottom 70%",
        scrub: 1,
      },
    });
    tlContexto
      .from(".ventana-a", {
        x: 200,
        y: 120,
        rotate: 18,
        opacity: 0,
        ease: "power2.out",
      })
      .from(".chat__msg", { y: 30, opacity: 0, stagger: 0.3 }, "<0.1")
      .from("#contexto .deco", { scale: 0, opacity: 0, stagger: 0.1 }, "<");

    gsap
      .timeline({
        scrollTrigger: {
          trigger: "#quienes",
          start: "top 70%",
          end: "top 20%",
          scrub: 1,
        },
      })
      .from(".seleccion__fondo", { scaleX: 0, ease: "none" })
      .from(".seleccion__tirador", { opacity: 0 }, "<")
      .from(".copiar-pegar", { y: 20, opacity: 0, scale: 0.6 }, ">-0.1");

    gsap.from("#quienes .carpeta", {
      y: 60,
      opacity: 0,
      rotate: () => gsap.utils.random(-12, 12),
      stagger: 0.12,
      duration: 0.7,
      ease: "back.out(1.6)",
      scrollTrigger: {
        trigger: ".carpetas",
        start: "top 85%",
        toggleActions: "play none none reverse",
      },
    });

    gsap.from(".paso", {
      y: 80,
      opacity: 0,
      rotate: 6,
      stagger: 0.18,
      duration: 0.8,
      ease: "power3.out",
      scrollTrigger: {
        trigger: ".pasos",
        start: "top 80%",
        toggleActions: "play none none reverse",
      },
    });

    if (escritorio) {
      const pista = $(".datos-pista");
      const distancia = () => pista.scrollWidth - window.innerWidth;
      gsap.to(pista, {
        x: () => -distancia(),
        ease: "none",
        scrollTrigger: {
          trigger: "#datos",
          start: "top top",
          end: () => "+=" + distancia(),
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) =>
            gsap.set(".datos-progreso", { scaleX: self.progress }),
        },
      });
    } else {
      gsap.utils.toArray(".dato").forEach((d) =>
        gsap.from(d, {
          y: 60,
          opacity: 0,
          duration: 0.6,
          scrollTrigger: {
            trigger: d,
            start: "top 85%",
            toggleActions: "play none none reverse",
          },
        })
      );
    }

    const tlNoche = gsap.timeline({
      scrollTrigger: {
        trigger: "#cuestionario",
        start: "top 85%",
        end: "top 25%",
        scrub: true,
      },
      onUpdate: () => menuNoche(tlNoche.progress()),
    });
    tlNoche
      .fromTo(
        raiz,
        { "--noche": 0 },
        { "--noche": 1, duration: 1, ease: "sine.inOut" }
      )
      .to(".datos-cta", { opacity: 0, duration: 0.45, ease: "none" }, 0)
      .from(
        "#calculadora, #cuestionario .deco",
        { opacity: 0, duration: 0.6, ease: "none" },
        0.4
      );

    gsap.utils.toArray("section .deco").forEach((d) => {
      gsap.to(d, {
        yPercent: gsap.utils.random(-60, -20),
        ease: "none",
        scrollTrigger: {
          trigger: d.closest("section"),
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
    });

    const BORDE =
      "main h2, main h3, main .cuerpo, main .nota, main .chat, main .ventana:not(.dato), main .carpetas, main .barras, main .escalera, main .km-gigante";
    const oculto = { scale: 0.88, filter: "blur(14px)" },
      visible = { scale: 1, filter: "blur(0px)" };
    gsap.utils
      .toArray(BORDE)
      .filter((el) => !el.closest("#inicio, #datos, #cuestionario, #carga"))
      .forEach((el) => {
        gsap.fromTo(el, oculto, {
          ...visible,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top bottom",
            end: "top 65%",
            scrub: true,
          },
        });
        gsap.fromTo(el, visible, {
          ...oculto,
          ease: "power2.in",
          immediateRender: false,
          scrollTrigger: {
            trigger: el,
            start: "bottom 35%",
            end: "bottom top",
            scrub: true,
          },
        });
      });

    gsap.utils.toArray("#contexto h2, #como-usar h2").forEach((h) => {
      SplitText.create(h, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 110,
            duration: 0.9,
            stagger: 0.12,
            ease: "power4.out",
            scrollTrigger: {
              trigger: h,
              start: "top 85%",
              toggleActions: "play none none reverse",
            },
          }),
      });
    });
    gsap.utils.toArray(".lectura").forEach((p) => {
      SplitText.create(p, {
        type: "words",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.words, {
            opacity: 0.2,
            stagger: 0.1,
            ease: "none",
            scrollTrigger: {
              trigger: p,
              start: "top 80%",
              end: "bottom 55%",
              scrub: true,
            },
          }),
      });
    });
  }
);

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
    $$(".progreso-pregunta", progreso).forEach((b, k) =>
      b.classList.toggle("is-hecha", k <= i)
    );
    if (!reduceMotion)
      gsap.from(nueva, {
        x: 60 * dir,
        opacity: 0,
        duration: 0.4,
        ease: "power2.out",
      });
    ($("input", nueva) || $("button", nueva))?.focus({ preventScroll: true });
  };
  if (actual === nueva || reduceMotion) return cambiar();
  gsap.to(actual, {
    x: -60 * dir,
    opacity: 0,
    duration: 0.25,
    onComplete: () => {
      gsap.set(actual, { clearProps: "all" });
      cambiar();
    },
  });
}

preguntas.forEach((fs, i) => {
  const clave = fs.dataset.pregunta;
  const multiple = fs.dataset.tipo === "multiple";
  const siguiente = $("[data-siguiente]", fs);
  $$(".glass--opcion", fs).forEach((op) => {
    op.addEventListener("click", () => {
      if (multiple) {
        op.setAttribute(
          "aria-pressed",
          String(op.getAttribute("aria-pressed") !== "true")
        );
        const sel = $$('.glass--opcion[aria-pressed="true"]', fs);
        respuestas[clave] = sel.map((s) => ({
          valor: parseFloat(s.dataset.valor),
          app: s.dataset.app,
        }));
        siguiente.disabled = sel.length === 0;
        return;
      }
      $$(".glass--opcion", fs).forEach((o) =>
        o.setAttribute("aria-pressed", "false")
      );
      op.setAttribute("aria-pressed", "true");
      respuestas[clave] = parseFloat(op.dataset.valor);
      setTimeout(() => avanzar(i), reduceMotion ? 0 : 280);
    });
  });
  siguiente?.addEventListener("click", () => avanzar(i));
});
// Cada reacción vale hasta ese número de horas; desde 12 h salta la alarma
const REACCIONES = [
  [1, "¿Seguro? Eso se tarda en desbloquear el móvil 😇"],
  [3, "Normalito. Tu pulgar ni suda 🙂"],
  [5, "Media jornada de pulgar 😅"],
  [8, "Esto ya es un trabajo. Sin sueldo 🫠"],
  [11.5, "Tu móvil te ve más que tu familia 💀"],
  [15.5, "ALERTA: tu pulgar ha pedido la baja y ha montado un sindicato 💀"],
  [19.5, "ALERTA MÁXIMA: la NASA quiere estudiar tu dedo 😵‍💫"],
  [24, "YA NO MIRAS LA PANTALLA. ERES LA PANTALLA 🤡"],
];
const deslizador = $("#horas");

function actualizarHoras() {
  const horas = parseFloat(deslizador.value);
  respuestas.horas = horas;
  const texto = horas < 1 ? "30 min" : `${fmt(horas, horas % 1 ? 1 : 0)} h`;
  $("#horas-valor").textContent = texto;
  deslizador.setAttribute("aria-valuetext", texto);
  const aviso = $("#horas-reaccion");
  const frase = REACCIONES.find(([hasta]) => horas <= hasta)[1];
  if (aviso.dataset.frase === frase) return;
  aviso.dataset.frase = frase;
  aviso.textContent = frase;
  aviso.classList.toggle("reaccion--alarma", horas >= 12);
  window.emojisApple(aviso);
}
deslizador.addEventListener("input", actualizarHoras);
deslizador.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  avanzar(preguntas.indexOf(deslizador.closest(".pregunta")));
});
actualizarHoras();

atras.addEventListener(
  "click",
  () => paso > 0 && mostrarPregunta(paso - 1, -1)
);
mostrarPregunta(0);

function avanzar(i) {
  if (i < preguntas.length - 1) mostrarPregunta(i + 1);
  else empezarCarga();
}

const MEDIA_KM_ANO = 57;
const ANDADO_KM_ANO = 1376;
const LUNA_KM = 384400;
const FUET_CM = 32;

// papel higiénico (fuentes [17] y [18])
const PAPEL = {
  grosor: 0.000264,
  nucleo: 0.045,
  hoja: 0.11,
  hojasDia: 57,
  hojasVez: 9,
};
// cosas con las que comparar el diámetro del rollo, en metros
const TAMANOS = [
  [0.65, "una rueda de coche"],
  [0.9, "una lavadora"],
  [2.03, "una puerta"],
  [3.05, "una canasta de baloncesto"],
  [4.4, "un autobús de dos pisos"],
  [10, "una casa de tres plantas"],
  [21, "un edificio de siete plantas"],
  [55, "el Santiago Bernabéu"],
  [105, "un campo de fútbol puesto de pie"],
  [330, "la Torre Eiffel"],
];
const metros = (m) => (m < 10 ? `${fmt(m, 1)} m` : `${fmt(Math.round(m))} m`);
function tiempo(dias) {
  if (dias < 60) return `${fmt(Math.round(dias))} días`;
  if (dias < 730) return `${fmt(Math.round(dias / 30.44))} meses`;
  return `${fmt(Math.round(dias / 365.25))} años`;
}

function nivel(X) {
  if (X < 50)
    return {
      titulo: "Scroller de domingo",
      foto: "assets/img/carne-domingo.jpg",
    };
  if (X < 250)
    return { titulo: "Scroller de fondo", foto: "assets/img/carne-fondo.jpg" };
  if (X < 1000)
    return {
      titulo: "Maratoniano del feed",
      foto: "assets/img/carne-maraton.jpg",
    };
  return {
    titulo: "Leyenda del infinite scroll",
    foto: "assets/img/carne-leyenda.jpg",
  };
}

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
  return {
    X,
    N,
    D: cmDia / 100,
    K: kmAno,
    M,
    A,
    P: Math.abs(X / M - 1) * 100,
    Q: (X / A) * 100,
    contenidosDia,
  };
}

const textoAnos = (N) =>
  N < 1 ? "unos meses" : N === 1 ? "1 año" : `${fmt(N, N % 1 ? 1 : 0)} años`;

let calculando = false;

function empezarCarga() {
  // Evita que un doble clic calcule dos veces y deje el resultado oculto
  if (calculando) return;
  calculando = true;
  const carga = $("#carga");
  carga.hidden = false;
  document.body.classList.add("cargando");
  ScrollTrigger.refresh();
  vigilarSecciones();
  irA(carga, { duration: 1 });

  const estado = { p: 0 };
  gsap.to(estado, {
    p: 100,
    duration: reduceMotion ? 0.3 : 4.2,
    ease: "power1.inOut",
    delay: reduceMotion ? 0 : 0.8,
    onUpdate: () => {
      $("#carga-progreso").style.width = `${estado.p}%`;
      $("#carga-barra").setAttribute("aria-valuenow", Math.round(estado.p));
    },
    onComplete: () => {
      calculando = false;
      document.body.classList.remove("cargando");
      mostrarResultado(calcular(respuestas));
    },
  });
}

function mostrarResultado(r) {
  const secciones = [
    "#resultado",
    "#luna",
    "#mas-datos",
    "#fuet",
    "#papel",
    "#mundo",
    "#piernas",
    "#mapa",
  ].map((s) => $(s));
  secciones.forEach((s) => (s.hidden = false));

  const Xr = Math.round(r.X);
  $$(".r-x-texto").forEach((e) => (e.textContent = fmt(Xr)));
  $$(".r-n").forEach((e) => (e.textContent = textoAnos(r.N)));
  $("#r-d").textContent = fmt(Math.round(r.D));
  $("#r-desde").textContent = Math.round(new Date().getFullYear() - r.N);
  const { titulo, foto } = nivel(r.X);
  $("#r-nivel").textContent = titulo;
  $("#r-foto").src = foto;

  const Pr = Math.round(r.P);
  $("#r-mundo-titular").textContent =
    r.X > r.M * 1.1
      ? `Has scrolleado un ${fmt(Pr)} % más que la media.`
      : r.X < r.M * 0.9
      ? `Has scrolleado un ${fmt(Pr)} % menos que la media.`
      : "Scrolleas como la media.";
  $("#r-m").textContent = fmt(Math.round(r.M));
  $("#r-m2").textContent = fmt(Math.round(r.M));

  $("#r-a").textContent = fmt(Math.round(r.A));
  const Qtxt = r.Q < 10 ? fmt(r.Q, 1) : fmt(Math.round(r.Q));
  $("#r-q").textContent = `${Qtxt} km`;
  $(".r-q2").textContent = Qtxt;
  $("#r-piernas-cierre").textContent =
    r.Q < 10
      ? "Tus piernas siguen ganando."
      : r.Q <= 50
      ? "Tu pulgar ya les pisa los talones."
      : "Tu pulgar va a adelantar a tus piernas.";

  const viaje = Ciudades.viaje(r.X);
  $("#r-destino").textContent = viaje.frase;
  const barras = Math.round((r.X * 100000) / FUET_CM);
  $("#r-fuet").textContent = fmt(barras);
  const papel = r.X * 1000;
  const diametro = Math.sqrt(
    PAPEL.nucleo ** 2 + (4 * papel * PAPEL.grosor) / Math.PI
  );
  const parecido = TAMANOS.reduce((a, b) =>
    Math.abs(Math.log(b[0] / diametro)) < Math.abs(Math.log(a[0] / diametro))
      ? b
      : a
  );
  $("#r-papel-objeto").innerHTML =
    parecido[1] === "el Santiago Bernabéu"
      ? 'el Santiago Bernabéu<sup><a href="#f19">[19]</a></sup>'
      : parecido[1];
  $("#r-papel-diametro").textContent = metros(diametro);
  $("#r-papel-duracion").textContent = tiempo(
    papel / (PAPEL.hojasDia * PAPEL.hoja)
  );
  $("#r-papel-veces").textContent = fmt(
    Math.round(papel / (PAPEL.hojasVez * PAPEL.hoja))
  );
  $("#r-fuet-cierre").textContent =
    barras < 365
      ? `Comiéndote una al día, tendrías fuet para ${fmt(barras)} días.`
      : `Comiéndote una al día, tendrías fuet para ${fmt(
          Math.round(barras / 365)
        )} años.`;
  $("#r-k").textContent = fmt(r.K, r.K < 10 ? 1 : 0);
  $("#r-luna").textContent =
    r.K > 0
      ? Math.round(new Date().getFullYear() + (LUNA_KM - r.X) / r.K)
      : "∞";

  const escalera = $("#escalera");
  escalera.innerHTML = "";
  viaje.escalera.forEach((d) => {
    const li = document.createElement("li");
    li.className = `escalera__fila is-${
      d.estado === "superado"
        ? "superado"
        : d.estado === "siguiente"
        ? "siguiente"
        : "lejos"
    }`;
    const km = document.createElement("span");
    km.className = "font-medium text-azul-scroll";
    km.textContent = `${fmt(d.km, d.km < 10 ? 1 : 0)} km`;
    const txt = document.createElement("span");
    txt.textContent = `${d.estado === "superado" ? "✓ " : ""}${d.txt}${
      d.ref ? ` [${d.ref}]` : ""
    }`;
    li.append(km, txt);
    escalera.append(li);
  });

  ScrollTrigger.refresh();
  vigilarSecciones();
  animarResultado(r);
  animarGlobo(viaje);
  irA("#resultado", { duration: 1.2 });
}

const globo = $("#globo");
globo.addEventListener("progress", (e) => {
  $("#globo-porcentaje").textContent = `${Math.round(
    e.detail.totalProgress * 100
  )} %`;
});
globo.addEventListener("load", () => ($("#globo-carga").hidden = true));
globo.addEventListener("error", () => {
  $("#globo-carga").textContent = "No se ha podido cargar el globo.";
});

async function animarGlobo(viaje) {
  if (!globo.loaded)
    await new Promise((ok) =>
      globo.addEventListener("load", ok, { once: true })
    );
  const { ruta } = viaje;
  const dibujo = Ciudades.dibujarRuta(globo, ruta);
  const [lon, lat] = [
    dibujo.centro[0],
    dibujo.centro[1] * (dibujo.angulo < 30 ? 1 : 0.6),
  ];
  const distancia = dibujo.angulo < 8 ? 4.6 : dibujo.angulo < 45 ? 5 : 5.4;
  const parcial = !ruta.vuelta && ruta.fraccion < 1;
  $("#globo-pie").textContent = ruta.vuelta
    ? `${ruta.origen.nombre} → la vuelta al mundo · arrástralo para girarlo.`
    : `${ruta.origen.nombre} → ${ruta.destino.nombre}${
        parcial ? ` (${Math.round(ruta.fraccion * 100)} %)` : ""
      } · arrástralo para girarlo.`;

  const cam = { th: 0, ph: 75, d: 4.6 };
  const ponerCamara = () =>
    (globo.cameraOrbit = `${cam.th}deg ${cam.ph}deg ${cam.d}m`);
  const arrancar = () => {
    if (reduceMotion) {
      Object.assign(cam, { th: lon, ph: 90 - lat, d: distancia });
      ponerCamara();
      Ciudades.animarRuta(dibujo);
      return;
    }
    gsap.to(cam, {
      th: lon,
      ph: 90 - lat,
      d: distancia,
      duration: 1.8,
      ease: "power3.inOut",
      onUpdate: ponerCamara,
    });
    gsap.delayedCall(0.6, () => Ciudades.animarRuta(dibujo));
  };
  ScrollTrigger.create({
    trigger: globo,
    start: "top 75%",
    once: true,
    onEnter: arrancar,
  });
}

let animacionesResultado;

function animarResultado(r) {
  // Al recalcular, deshace las animaciones anteriores antes de crear otras
  animacionesResultado?.revert();
  const Xr = Math.round(r.X);
  const cifra = $("#r-x");
  if (reduceMotion) {
    cifra.textContent = fmt(Xr);
  } else {
    const o = { v: 0 };
    gsap.to(o, {
      v: Xr,
      duration: 2.4,
      ease: "power3.out",
      delay: 1,
      onUpdate: () => (cifra.textContent = fmt(Math.round(o.v))),
    });
  }
  const max = Math.max(r.X, r.M);
  gsap.set("#barra-tu", { width: `${(r.X / max) * 100}%` });
  gsap.set("#barra-media", { width: `${(r.M / max) * 100}%` });
  gsap.set("#barra-pulgar", { width: `${Math.min(r.Q, 100)}%` });
  if (reduceMotion) return;

  animacionesResultado = gsap.context(() => {
    gsap.from("#resultado .carne", {
      rotate: -25,
      y: 120,
      opacity: 0,
      duration: 1,
      ease: "back.out(1.4)",
      scrollTrigger: {
        trigger: "#resultado .carne",
        start: "top 90%",
        toggleActions: "play none none reverse",
      },
    });

    gsap.from("#barra-tu, #barra-media", {
      scaleX: 0,
      stagger: 0.2,
      ease: "none",
      scrollTrigger: {
        trigger: "#mundo .barras",
        start: "top 85%",
        end: "top 40%",
        scrub: 1,
      },
    });
    gsap.from("#barra-pulgar, #piernas .barra-comparacion--media", {
      scaleX: 0,
      ease: "power2.out",
      duration: 1,
      stagger: 0.2,
      scrollTrigger: {
        trigger: "#piernas",
        start: "top 60%",
        toggleActions: "play none none reverse",
      },
    });
  });
}

$("#compartir").addEventListener("click", async () => {
  const texto = `Mi pulgar ha scrolleado ${
    $("#r-x").textContent
  } km. ¿Y el tuyo? · scrollmeter`;
  try {
    if (navigator.share)
      await navigator.share({
        title: "scrollmeter",
        text: texto,
        url: location.href,
      });
    else {
      await navigator.clipboard.writeText(`${texto} ${location.href}`);
      $("#compartir").textContent = "¡Copiado! ✓";
    }
  } catch {}
});

$(".desplegable")?.addEventListener("toggle", (e) => {
  ScrollTrigger.refresh();
  if (e.target.open && !reduceMotion)
    gsap.fromTo(
      ".escalera__fila",
      { x: -30, opacity: 0 },
      { x: 0, opacity: 1, stagger: 0.05, duration: 0.4 }
    );
});
if (reduceMotion) {
  const video = $("#video-tiktok");
  video.autoplay = false;
  video.pause();
}
window.addEventListener("load", () => ScrollTrigger.refresh());
