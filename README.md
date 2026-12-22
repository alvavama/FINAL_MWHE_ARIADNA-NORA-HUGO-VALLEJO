# hugo_MWHE_ARIADNA-NORA-HUGO-VALLEJO

Prototipo funcional de la web, con el estilo visual del frame «Desktop · web» de Figma (MWHE_FINAL)
y el contenido de la página INFROMACIÓN (TEXTOS · INTRODUCCIÓN, PREGUNTAS PARA LA CALCULADORA,
RESULTADO Y COMPARACIONES).

## Cómo verlo
Abre la carpeta en VS Code y lanza `index.html` con **Live Server** (el modelo 3D no carga con `file://`).

## Estructura
- `index.html` · HTML5 semántico + Tailwind v4 Play CDN con `@theme` propio (paleta MWHE).
- `css/styles.css` · estilos propios con `@layer base / components / utilities` y `@keyframes`.
- `js/main.js` · Lenis + GSAP ScrollTrigger, captcha de entrada, menú, cuestionario, cálculo y resultado.
- `assets/img` · imágenes exportadas del Figma (gatos, like, carpeta, carné, copy/paste).
- `assets/cursor` · cursores pixel (flecha, mano, reloj y reloj-noche para la carga en oscuro).
- `models/globo-tierra.glb` · globo 3D generado por el equipo con `node tools/generar_globo.js tools/land50.json models --solo-tierra` (mapa Natural Earth, dominio público).

## Recorrido (arquitectura de la info)
Entrada «I'm a scroller» → Hero → 01 Contexto → 02 Quiénes somos → 03 Cómo usar → 04 Datos de referencia
(scroll horizontal con pin) → 05 Cuestionario (P1–P7) → 06 Carga con modelo 3D → R1 Resultado →
R2 Tú vs. el mundo → R3 Pulgar vs. piernas → R4 Escalera de distancias → Créditos y fuentes.

## Requisitos del briefing que cubre
Tailwind v4 + @theme · styles.css con @layer y @keyframes · GSAP timeline, pin + scrub (datos) y
toggleActions · Lenis sincronizado con ScrollTrigger · modelo .glb con model-viewer y pantalla de carga
propia · menú responsive con anclas vía Lenis · prefers-reduced-motion · estados hover/focus ·
mobile first · 2 tipografías (Inter Tight para títulos + Inter para texto).

## Decisiones provisionales (a revisar por el equipo)
- Factor de app P2: TikTok/Shorts = 1, Instagram = 0,8, feeds (X, Threads, Facebook, Pinterest, Reddit) = 0,6; con varias apps se hace la media.
- P6 y P7 (propuestas) están incluidas; P8 (edad) no, porque no entra en la fórmula.
- Las fuentes se han renumerado de [1] a [14] para toda la web.
- Con el ejemplo del Figma (móvil grande, solo TikTok, 1–2 h, 5 s, todos los días, 3–5 años, igual) da 244 km, como en el documento.
