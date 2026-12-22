/* =========================================================
   ciudades.js · Tu ciudad en la calculadora
   1. Buscador de la pregunta «¿Desde dónde scrolleas?»
      (todas las ciudades de más de 15.000 habitantes, de GeoNames)
   2. Hasta dónde habrías llegado DESDE TU CIUDAD con tus km
   3. El trazo del globo, dibujado con hotspots de model-viewer
      (ya no viene grabado en el modelo: sirve para cualquier ciudad)

   main.js usa window.Ciudades: .elegida, .viaje(km) y .dibujarRuta(globo, viaje)
   ========================================================= */

(function () {

    const RADIO_TIERRA = 6371;
    const VUELTA_KM = 40075;
    const LUNA_KM = 384400;
    const MADRID = { nombre: 'Madrid', pais: 'España', lat: 40.42, lon: -3.7 };
    const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const numero = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' });
    const fmt = (n) => numero.format(Math.round(n));
    const nombrePais = (() => {
        try { const d = new Intl.DisplayNames(['es'], { type: 'region' }); return (cc) => d.of(cc); }
        catch (e) { return (cc) => cc; }
    })();


    /* ---------- 1 · Destinos conocidos (para que el resultado diga algo) ----------
       De todas las ciudades del buscador, solo usamos estas como destino:
       así el resultado es «de Lima a Caracas» y no «de Lima a un pueblo de 15.000 habitantes». */
    const DESTINOS = [
        ['Madrid', 40.42, -3.7], ['Barcelona', 41.39, 2.17], ['Valencia', 39.47, -0.38], ['Sevilla', 37.39, -5.98],
        ['Bilbao', 43.26, -2.93], ['Toledo', 39.86, -4.02], ['Granada', 37.18, -3.6], ['Málaga', 36.72, -4.42],
        ['Santiago de Compostela', 42.88, -8.54], ['Palma', 39.57, 2.65], ['Las Palmas de Gran Canaria', 28.1, -15.41],
        ['Zaragoza', 41.65, -0.89], ['Salamanca', 40.97, -5.66], ['Segovia', 40.95, -4.12],
        ['Lisboa', 38.72, -9.14], ['Oporto', 41.15, -8.61], ['París', 48.86, 2.35], ['Londres', 51.51, -0.13],
        ['Roma', 41.9, 12.5], ['Berlín', 52.52, 13.4], ['Ámsterdam', 52.37, 4.9], ['Bruselas', 50.85, 4.35],
        ['Viena', 48.21, 16.37], ['Praga', 50.08, 14.44], ['Varsovia', 52.23, 21.01], ['Atenas', 37.98, 23.73],
        ['Estocolmo', 59.33, 18.07], ['Copenhague', 55.68, 12.57], ['Dublín', 53.35, -6.26], ['Reikiavik', 64.15, -21.94],
        ['Estambul', 41.01, 28.98], ['Moscú', 55.76, 37.62], ['Kiev', 50.45, 30.52], ['Milán', 45.46, 9.19],
        ['Marsella', 43.3, 5.37], ['Ginebra', 46.2, 6.14],
        ['Marrakech', 31.63, -8.01], ['Casablanca', 33.57, -7.59], ['El Cairo', 30.04, 31.24], ['Dakar', 14.72, -17.47],
        ['Lagos', 6.52, 3.38], ['Nairobi', -1.29, 36.82], ['Ciudad del Cabo', -33.92, 18.42], ['Dubái', 25.2, 55.27],
        ['Jerusalén', 31.77, 35.21], ['Teherán', 35.69, 51.39],
        ['Bombay', 19.08, 72.88], ['Nueva Delhi', 28.61, 77.21], ['Bangkok', 13.76, 100.5], ['Singapur', 1.35, 103.82],
        ['Pekín', 39.9, 116.41], ['Shanghái', 31.23, 121.47], ['Hong Kong', 22.32, 114.17], ['Tokio', 35.68, 139.69],
        ['Seúl', 37.57, 126.98], ['Manila', 14.6, 120.98], ['Yakarta', -6.21, 106.85], ['Bali', -8.65, 115.22],
        ['Sídney', -33.87, 151.21], ['Melbourne', -37.81, 144.96], ['Auckland', -36.85, 174.76],
        ['Nueva York', 40.71, -74.01], ['Miami', 25.76, -80.19], ['Los Ángeles', 34.05, -118.24], ['San Francisco', 37.77, -122.42],
        ['Chicago', 41.88, -87.63], ['Las Vegas', 36.17, -115.14], ['Toronto', 43.65, -79.38], ['Montreal', 45.5, -73.57],
        ['Vancouver', 49.28, -123.12], ['Honolulu', 21.31, -157.86],
        ['Ciudad de México', 19.43, -99.13], ['Guadalajara', 20.67, -103.35], ['Monterrey', 25.69, -100.32], ['Cancún', 21.16, -86.85],
        ['La Habana', 23.11, -82.37], ['Ciudad de Guatemala', 14.63, -90.51], ['San José de Costa Rica', 9.93, -84.09],
        ['Ciudad de Panamá', 8.98, -79.52], ['Santo Domingo', 18.49, -69.93], ['San Juan de Puerto Rico', 18.47, -66.11],
        ['Caracas', 10.49, -66.88], ['Bogotá', 4.71, -74.07], ['Medellín', 6.24, -75.58], ['Cartagena de Indias', 10.39, -75.48],
        ['Quito', -0.18, -78.47], ['Guayaquil', -2.17, -79.92], ['Lima', -12.05, -77.04], ['Cuzco', -13.53, -71.97],
        ['La Paz', -16.5, -68.15], ['Santiago de Chile', -33.45, -70.67], ['Buenos Aires', -34.6, -58.38],
        ['Montevideo', -34.9, -56.16], ['Asunción', -25.26, -57.58], ['São Paulo', -23.55, -46.63],
        ['Río de Janeiro', -22.91, -43.17], ['Brasilia', -15.79, -47.88], ['Ushuaia', -54.8, -68.3], ['Isla de Pascua', -27.11, -109.35],
    ].map(([nombre, lat, lon]) => ({ nombre, lat, lon }));


    /* ---------- 2 · Distancias sobre la esfera ---------- */
    const rad = Math.PI / 180;
    function distancia(a, b) {
        const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
        const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
        return 2 * RADIO_TIERRA * Math.asin(Math.min(1, Math.sqrt(h)));
    }

    // Destinos ordenados por distancia desde el origen (sin la propia ciudad ni las que están al lado)
    function destinosDesde(origen) {
        return DESTINOS
            .map((d) => ({ ...d, km: distancia(origen, d) }))
            .filter((d) => d.km > 25 && d.nombre !== origen.nombre)
            .sort((a, b) => a.km - b.km);
    }


    /* ---------- 3 · El viaje: hasta dónde llegas con X km ---------- */
    function viaje(X) {
        const origen = api.elegida || MADRID;
        const lista = destinosDesde(origen);
        const alcanzados = lista.filter((d) => d.km <= X);
        const destino = alcanzados[alcanzados.length - 1] || null;
        const siguiente = lista.find((d) => d.km > X) || (X < VUELTA_KM ? { nombre: 'la vuelta al mundo', km: VUELTA_KM, especial: 'vuelta' } : X < LUNA_KM ? { nombre: 'la Luna', km: LUNA_KM, especial: 'luna' } : null);

        // Frase principal: «Con X km podrías haber ido …»
        let frase;
        if (X >= LUNA_KM) frase = 'a la Luna. Literalmente';
        else if (X >= VUELTA_KM) frase = `a dar la vuelta al mundo saliendo de ${origen.nombre}`;
        else if (destino) frase = `de ${origen.nombre} a ${destino.nombre}`;
        else if (X >= 8.8) frase = 'a escalar el Everest (8.849 m)… con el pulgar';
        else frase = 'casi hasta la cima del Everest (y sin oxígeno)';

        // «Y ya vas por el … % del camino hasta …»
        let progreso = '';
        if (siguiente) {
            const pct = Math.max(1, Math.min(99, Math.floor((X / siguiente.km) * 100)));
            progreso = siguiente.especial === 'vuelta' ? `Y ya llevas el ${pct} % de la vuelta al mundo.`
                : siguiente.especial === 'luna' ? `Y ya vas por el ${pct} % del camino hasta la Luna.`
                : `Y ya vas por el ${pct} % del camino hasta ${siguiente.nombre} (${fmt(siguiente.km)} km).`;
        }

        // Ruta del globo: al destino alcanzado o, si aún no llegas a ninguno, un trozo hacia el primero
        let ruta;
        if (X >= VUELTA_KM) ruta = { origen, vuelta: true, fraccion: 1 };
        else if (destino) ruta = { origen, destino, fraccion: 1 };
        else ruta = { origen, destino: lista[0], fraccion: Math.min(1, X / lista[0].km) };

        return { origen, destino, siguiente, frase, progreso, ruta, escalera: escalera(origen, lista, X) };
    }

    // Lista del desplegable: el Everest, ciudades cada vez más lejos, la vuelta al mundo y la Luna
    function escalera(origen, lista, X) {
        const objetivos = [40, 120, 350, 700, 1200, 2500, 4500, 7500, 11000, 15000, 19000];
        const usadas = new Set(), filas = [];
        objetivos.forEach((obj) => {
            let mejor = null;
            lista.forEach((d) => {
                if (usadas.has(d.nombre)) return;
                const error = Math.abs(Math.log(d.km / obj));
                if (error < 0.55 && (!mejor || error < mejor.error)) mejor = { ...d, error };
            });
            if (mejor) { usadas.add(mejor.nombre); filas.push({ km: mejor.km, txt: `${origen.nombre} – ${mejor.nombre}` }); }
        });
        filas.unshift({ km: 8.8, txt: 'Escalar el Everest', ref: 13 });
        filas.push({ km: VUELTA_KM, txt: 'La vuelta a la Tierra por el ecuador', ref: 14 });
        filas.push({ km: LUNA_KM, txt: 'De la Tierra a la Luna', ref: 12 });
        filas.sort((a, b) => a.km - b.km);
        const ultima = filas.filter((f) => f.km <= X).length - 1;
        return filas.map((f, i) => ({ ...f, estado: i <= ultima ? 'superado' : i === ultima + 1 ? 'siguiente' : 'lejos' }));
    }


    /* ---------- 4 · El trazo en el globo (hotspots de model-viewer) ----------
       El globo mide 1 m de radio. Cada punto del trazo es un <span slot="hotspot-…">
       colocado en 3D; model-viewer lo esconde cuando queda detrás del globo. */
    const vector = (lon, lat) => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)];
    const unir = (a, b, t, ang) => {   // interpolación esférica entre dos direcciones
        if (ang < 1e-6) return a;
        const s = Math.sin(ang), k1 = Math.sin((1 - t) * ang) / s, k2 = Math.sin(t * ang) / s;
        return a.map((x, i) => k1 * x + k2 * b[i]);
    };
    const texto3d = (v) => v.map((x) => x.toFixed(4) + 'm').join(' ');

    function hotspot(globo, nombre, v, clase, etiqueta) {
        const el = document.createElement('span');
        el.slot = 'hotspot-' + nombre;
        el.className = 'ruta-punto ' + clase;
        el.dataset.position = texto3d(v);
        el.dataset.normal = texto3d(v);
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = '<span class="ruta-punto__dot"></span>' + (etiqueta ? `<span class="ruta-punto__nombre">${etiqueta}</span>` : '');
        globo.append(el);
        return el;
    }

    function dibujarRuta(globo, ruta) {
        globo.querySelectorAll('.ruta-punto').forEach((p) => p.remove());
        const { origen, destino, fraccion = 1, vuelta } = ruta;
        const A = vector(origen.lon, origen.lat);
        const puntos = [];
        let B, ang, centro;

        if (vuelta) {
            // vuelta al mundo por el paralelo de tu ciudad
            const N = 96;
            for (let i = 1; i < N; i++) puntos.push(vector(origen.lon + (360 * i) / N, origen.lat).map((x) => x * 1.02));
            ang = Math.PI; centro = [origen.lon, origen.lat];
        } else {
            B = vector(destino.lon, destino.lat);
            ang = Math.acos(Math.max(-1, Math.min(1, A.reduce((s, x, i) => s + x * B[i], 0))));
            const alto = Math.min(0.22, 0.02 + ang * 0.14);                 // las rutas largas se elevan más
            const N = Math.max(28, Math.min(80, Math.round((ang / rad) * 1.3)));
            const hasta = Math.round(N * fraccion);
            for (let i = 1; i < hasta; i++) {
                const t = i / N, v = unir(A, B, t, ang), h = 1.004 + alto * Math.sin(Math.PI * t);
                puntos.push(v.map((x) => x * h));
            }
            const m = unir(A, B, 0.5 * fraccion, ang);
            centro = [Math.atan2(m[0], m[2]) / rad, Math.asin(m[1] / Math.hypot(...m)) / rad];
        }

        const nodos = [hotspot(globo, 'origen', A.map((x) => x * 1.004), 'ruta-punto--ciudad', origen.nombre)];
        puntos.forEach((v, i) => nodos.push(hotspot(globo, 'r' + i, v, '', '')));
        // el destino: lleno si has llegado; con borde discontinuo si aún vas de camino.
        // Si está cerca de tu ciudad, su nombre va debajo para que no se pisen.
        if (!vuelta) nodos.push(hotspot(globo, 'destino', B.map((x) => x * 1.004), 'ruta-punto--ciudad' + (fraccion < 1 ? ' ruta-punto--pendiente' : '') + (ang / rad < 15 ? ' ruta-punto--abajo' : ''), destino.nombre));
        vigilarCara(globo);
        return { nodos, centro, angulo: ang / rad };
    }

    // Oculta los puntos que quedan detrás del globo. Lo calculamos nosotros
    // (posición del punto · dirección de la cámara) porque model-viewer no
    // marca los hotspots que se añaden después de cargar.
    function actualizarCara(globo) {
        const o = globo.getCameraOrbit();
        const cam = [Math.sin(o.phi) * Math.sin(o.theta), Math.cos(o.phi), Math.sin(o.phi) * Math.cos(o.theta)];
        globo.querySelectorAll('.ruta-punto').forEach((p) => {
            const v = p.dataset.position.split(' ').map(parseFloat);
            const n = Math.hypot(...v);
            const delante = (v[0] * cam[0] + v[1] * cam[1] + v[2] * cam[2]) / n > 0.12;
            p.toggleAttribute('data-visible', delante);
        });
    }
    function vigilarCara(globo) {
        if (!globo.dataset.vigilado) {
            globo.dataset.vigilado = '1';
            globo.addEventListener('camera-change', () => actualizarCara(globo));
        }
        actualizarCara(globo);
    }

    // El trazo aparece punto a punto desde tu ciudad
    function animarRuta(dibujo) {
        const dots = dibujo.nodos.map((n) => n.querySelector('.ruta-punto__dot'));
        if (reducirMovimiento || !window.gsap) { dots.forEach((d) => (d.style.transform = 'scale(1)')); return; }
        gsap.fromTo(dots, { scale: 0 }, { scale: 1, duration: 0.35, ease: 'back.out(3)', stagger: { amount: 2.2 } });
    }


    /* ---------- 5 · El buscador ---------- */
    let datos = null;
    function cargarDatos() {
        if (!datos) datos = fetch('assets/datos/ciudades.json').then((r) => r.json()).catch(() => []);
        return datos;
    }
    const normalizar = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

    function prepararBuscador() {
        const campo = document.getElementById('ciudad-buscar');
        const lista = document.getElementById('ciudad-lista');
        const aviso = document.getElementById('ciudad-aviso');
        if (!campo) return;
        const pregunta = campo.closest('.pregunta');
        const siguiente = pregunta.querySelector('[data-siguiente]');
        let resultados = [], activo = -1, indice = null;

        // Empezamos a descargar las ciudades en cuanto empieza la calculadora
        document.getElementById('calculadora')?.addEventListener('click', cargarDatos, { once: true });

        async function buscar() {
            const q = normalizar(campo.value);
            api.elegida = null;
            siguiente.disabled = true;
            if (q.length < 2) { cerrar(); return; }
            const todas = await cargarDatos();
            if (!indice) indice = todas.map((c) => normalizar(c[0]));
            const empiezan = [], contienen = [];
            for (let i = 0; i < todas.length && empiezan.length < 8; i++) {
                const n = indice[i];
                if (n.startsWith(q)) empiezan.push(todas[i]);
                else if (contienen.length < 8 && n.includes(q)) contienen.push(todas[i]);
            }
            resultados = [...empiezan, ...contienen].slice(0, 8);
            pintar();
        }

        function pintar() {
            lista.innerHTML = '';
            activo = -1;
            aviso.hidden = resultados.length > 0;
            resultados.forEach((c, i) => {
                const li = document.createElement('li');
                li.id = 'ciudad-op-' + i;
                li.setAttribute('role', 'option');
                li.className = 'ciudad-lista__op';
                li.innerHTML = `<span>${c[0]}</span><span class="nota">${nombrePais(c[1])}</span>`;
                li.addEventListener('mousedown', (e) => { e.preventDefault(); elegir(i); });
                lista.append(li);
            });
            lista.hidden = resultados.length === 0;
            campo.setAttribute('aria-expanded', String(!lista.hidden));
        }

        function marcar(i) {
            activo = (i + resultados.length) % resultados.length;
            [...lista.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === activo)));
            campo.setAttribute('aria-activedescendant', 'ciudad-op-' + activo);
        }

        function elegir(i) {
            const c = resultados[i];
            if (!c) return;
            api.elegida = { nombre: c[0], pais: nombrePais(c[1]), lat: c[2], lon: c[3] };
            campo.value = `${c[0]}, ${api.elegida.pais}`;
            cerrar();
            siguiente.disabled = false;
            siguiente.focus();
        }

        function cerrar() {
            lista.hidden = true;
            lista.innerHTML = '';
            campo.setAttribute('aria-expanded', 'false');
            campo.removeAttribute('aria-activedescendant');
        }

        campo.addEventListener('input', buscar);
        campo.addEventListener('blur', () => setTimeout(cerrar, 150));
        campo.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown' && resultados.length) { e.preventDefault(); marcar(activo + 1); }
            else if (e.key === 'ArrowUp' && resultados.length) { e.preventDefault(); marcar(activo - 1); }
            else if (e.key === 'Enter') { e.preventDefault(); if (resultados.length) elegir(Math.max(0, activo)); }
            else if (e.key === 'Escape') cerrar();
        });
    }


    const api = { elegida: null, viaje, dibujarRuta, animarRuta, distancia };
    window.Ciudades = api;
    prepararBuscador();

})();
