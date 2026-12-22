// Genera models/globo.glb (globo de hexágonos azules + rutas animadas desde Madrid) y models/rutas.json.
// Uso: node tools/generar_globo.js tools/land50.json models
//      node tools/generar_globo.js tools/land50.json models --solo-tierra   → models/globo-tierra.glb (sin rutas: el trazo lo dibuja js/ciudades.js)
// Los mapas de tierra son Natural Earth 50m (dominio público).
const fs = require('fs');
const [, , entrada, carpeta = 'models', modo] = process.argv;
const SOLO_TIERRA = modo === '--solo-tierra';
const rad = Math.PI / 180;

// ---- Rutas: una por escalón de distancia de la web (Madrid → ciudad). La última es la vuelta al mundo. ----
const MADRID = [-3.7, 40.4];
const CIUDADES = [
  { nombre: 'Toledo', lon: -4.02, lat: 39.86 }, { nombre: 'Valencia', lon: -0.38, lat: 39.47 },
  { nombre: 'Barcelona', lon: 2.17, lat: 41.39 }, { nombre: 'París', lon: 2.35, lat: 48.85 },
  { nombre: 'Berlín', lon: 13.4, lat: 52.52 }, { nombre: 'Moscú', lon: 37.62, lat: 55.75 },
  { nombre: 'Nueva York', lon: -74, lat: 40.7 }, { nombre: 'Tokio', lon: 139.7, lat: 35.7 },
];
const VUELTA = { nombre: 'La vuelta al mundo', lon: MADRID[0], lat: 0 };
const W = 2, WP = 2.4, GAP = 0.4, T0 = 0.2;   // segundos por ruta: W dibujar el trazo, WP viaja el destello; pausa entre rutas; arranque

// ---- Mapa: punto en polígono (tierra / mar) ----
const tierra = JSON.parse(fs.readFileSync(entrada)).features.flatMap(f =>
  f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates);
const cajas = tierra.map(p => { const xs = p[0].map(c => c[0]), ys = p[0].map(c => c[1]);
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; });
function esTierra(lon, lat) {
  for (let i = 0; i < tierra.length; i++) {
    const b = cajas[i]; if (lon < b[0] || lon > b[1] || lat < b[2] || lat > b[3]) continue;
    let dentro = false;
    for (const anillo of tierra[i]) for (let a = 0, c = anillo.length - 1; a < anillo.length; c = a++) {
      const [x1, y1] = anillo[a], [x2, y2] = anillo[c];
      if ((y1 > lat) !== (y2 > lat) && lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1) dentro = !dentro;
    }
    if (dentro) return true;
  }
  return false;
}

// ---- Utilidades de vectores y color ----
const lin = c => c.map((x, i) => i < 3 ? x ** 2.2 : x); // el glTF guarda color lineal; aquí escribimos sRGB
const aVec = (lon, lat) => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
// Solo azules: celeste arriba, azul más intenso abajo (como el globo de Apple), sin verdes
const degradado = p => { const t = (p[1] + 1) / 2; return [0.52 + 0.10 * t - 0.18 * (1 - t), 0.74 + 0.08 * t - 0.20 * (1 - t), 1, 1]; };
const AZUL_RUTA = [0.04, 0.30, 0.96, 1], AZUL_CIUDAD = [0.16, 0.42, 0.95, 1], CHISPA = [0.62, 0.80, 1, 1];

// ---- Rejilla hexagonal: icosaedro subdividido, cada vértice = una celda; HUECO deja el espacio entre hexágonos ----
const F = 70, HUECO = 0.86;
const ph = (1 + Math.sqrt(5)) / 2;
const ico = [[-1,ph,0],[1,ph,0],[-1,-ph,0],[1,-ph,0],[0,-1,ph],[0,1,ph],[0,-1,-ph],[0,1,-ph],[ph,0,-1],[ph,0,1],[-ph,0,-1],[-ph,0,1]].map(norm);
const caras = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
const verts = [], mapa = new Map(), tris = [];
const vid = v => { const k = v.map(x => Math.round(x * 1e6)).join(','); if (!mapa.has(k)) { mapa.set(k, verts.length); verts.push(v); } return mapa.get(k); };
for (const [A, B, C] of caras) {
  const q = (i, j) => vid(norm(ico[A].map((x, k) => x + (ico[B][k] - x) * i / F + (ico[C][k] - x) * j / F)));
  for (let i = 0; i < F; i++) for (let j = 0; i + j < F; j++) {
    tris.push([q(i, j), q(i + 1, j), q(i, j + 1)]);
    if (i + j + 2 <= F) tris.push([q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]);
  }
}
const vecinos = verts.map(() => []);
tris.forEach(t => { const c = norm([0, 1, 2].map(k => t.reduce((s, v) => s + verts[v][k], 0))); t.forEach(v => vecinos[v].push(c)); });
const hexes = { pos: [], col: [], idx: [] }; let puntos = 0;
verts.forEach((p, v) => {
  const lon = Math.atan2(p[0], p[2]) / rad, lat = Math.asin(p[1]) / rad;
  if (!esTierra(lon, lat)) return;
  puntos++;
  const t = norm(cross(p, Math.abs(p[1]) > 0.999 ? [1, 0, 0] : [0, 1, 0])), b = cross(p, t);
  const ang = q => Math.atan2(dot(q, b), dot(q, t));
  const anillo = vecinos[v].sort((m, n) => ang(m) - ang(n)).map(q => norm(p.map((x, i) => x + HUECO * (q[i] - x))));
  const base = hexes.pos.length / 3, c = lin(degradado(p));
  [p, ...anillo].forEach(q => { hexes.pos.push(...q.map(x => x * 1.001)); hexes.col.push(...c); });
  anillo.forEach((_, k) => hexes.idx.push(base, base + 1 + k, base + 1 + (k + 1) % anillo.length));
});
const paso = Math.sqrt(4 * Math.PI / verts.length);

// ---- Esfera base celeste (el «mar») ----
const esfera = { pos: [], col: [], idx: [] }, S = 48;
for (let i = 0; i <= S; i++) for (let j = 0; j <= S; j++) {
  const p = aVec(360 * j / S - 180, 90 - 180 * i / S), t = (p[1] + 1) / 2;
  esfera.pos.push(...p.map(x => x * 0.998));
  esfera.col.push(...lin([0.86 + 0.08 * t, 0.92 + 0.05 * t, 1, 1]));
  if (i < S && j < S) { const a = i * (S + 1) + j, b = a + S + 1; esfera.idx.push(a, b, a + 1, a + 1, b, b + 1); }
}

// ---- Discos de ciudades (fijos) y bola unidad (se reutiliza escalada para el trazo y para el destino) ----
function discos(centros, radio, color) {
  const g = { pos: [], col: [], idx: [] }, lados = 12;
  for (const p of centros) {
    const t = norm(cross(p, Math.abs(p[1]) > 0.999 ? [1, 0, 0] : [0, 1, 0])), b = cross(p, t), base = g.pos.length / 3, c = lin(color);
    g.pos.push(...p.map(x => x * 1.004)); g.col.push(...c);
    for (let k = 0; k < lados; k++) {
      const a = k * 2 * Math.PI / lados;
      g.pos.push(...norm(p.map((x, i) => x + radio * (Math.cos(a) * t[i] + Math.sin(a) * b[i]))).map(x => x * 1.004)); g.col.push(...c);
      g.idx.push(base, base + 1 + k, base + 1 + (k + 1) % lados);
    }
  }
  return g;
}
function bola(c) { const g = { pos: [], col: [], idx: [] }, n = 8;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const v = aVec(360 * j / n - 180, 90 - 180 * i / n);
    g.pos.push(...v); g.col.push(...lin(c));
    if (i < n && j < n) { const a = i * (n + 1) + j, b = a + n + 1; g.idx.push(a, b, a + 1, a + 1, b, b + 1); } }
  return g; }

// Tubo unidad a lo largo de Z (de -0,5 a 0,5, radio 1) con tapas; cada tramo del trazo lo escala a su radio y largo
function tubo(c) { const g = { pos: [], col: [], idx: [] }, n = 10, col = lin(c);
  for (const z of [-0.5, 0.5]) for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n; g.pos.push(Math.cos(a), Math.sin(a), z); g.col.push(...col); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.idx.push(i, j, n + i, j, n + j, n + i); }
  for (const [z, base] of [[-0.5, 0], [0.5, n]]) { const m = g.pos.length / 3; g.pos.push(0, 0, z); g.col.push(...col);
    for (let i = 0; i < n; i++) g.idx.push(m, base + i, base + (i + 1) % n); }
  return g; }

// ---- Trayectos: arco elevado entre dos puntos, o círculo máximo completo (vuelta al mundo) ----
function arco(a, b) {
  const A = aVec(...a), B = aVec(...b), ang = Math.acos(Math.min(1, dot(A, B))), alto = 0.03 + 0.14 * ang / Math.PI;
  return { largo: ang, punto: t => { const w1 = Math.sin((1 - t) * ang) / Math.sin(ang), w2 = Math.sin(t * ang) / Math.sin(ang);
    return A.map((x, i) => (x * w1 + B[i] * w2) * (1.002 + alto * Math.sin(Math.PI * t))); } };
}
const circulo = { largo: 2 * Math.PI, punto: t => aVec(MADRID[0] + 360 * t, 0).map(x => x * 1.006) };
const rutas = [...CIUDADES.map(c => ({ ...c, ...arco(MADRID, [c.lon, c.lat]) })), { ...VUELTA, ...circulo }].map((r, a) => {
  const n = Math.round(Math.min(150, Math.max(10, r.largo * 90)));
  return { ...r, n, radio: Math.min(0.004, Math.max(0.0008, r.largo * 0.05)), ini: T0 + a * (W + WP + GAP) };
});
const NMAX = Math.max(...rutas.map(r => r.n));

// ---- Escribir el GLB a mano (glTF 2.0: JSON + un único buffer binario) ----
const bufs = [], vistas = [], accs = [], mallas = [], nodos = []; let off = 0;
const add = (data, target, tipo, comp, extra = {}) => {
  const buf = Buffer.from(data.buffer); const pad = (4 - buf.length % 4) % 4;
  bufs.push(buf, Buffer.alloc(pad));
  vistas.push({ buffer: 0, byteOffset: off, byteLength: buf.length, ...(target ? { target } : {}) });
  off += buf.length + pad;
  accs.push({ bufferView: vistas.length - 1, componentType: comp, count: data.length / { SCALAR: 1, VEC3: 3, VEC4: 4 }[tipo], type: tipo, ...extra });
  return accs.length - 1;
};
const f32 = a => add(new Float32Array(a), undefined, 'VEC3', 5126);
const tiempo = ts => add(new Float32Array(ts), undefined, 'SCALAR', 5126, { min: [Math.min(...ts)], max: [Math.max(...ts)] });
const malla = (nombre, g, material = 0) => {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let k = 0; k < g.pos.length; k += 3) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], g.pos[k + c]); hi[c] = Math.max(hi[c], g.pos[k + c]); }
  const col16 = new Uint16Array(g.col.map(x => Math.round(Math.min(1, Math.max(0, x)) * 65535)));
  mallas.push({ name: nombre, primitives: [{ attributes: {
    POSITION: add(new Float32Array(g.pos), 34962, 'VEC3', 5126, { min: lo, max: hi }),
    COLOR_0: add(col16, 34962, 'VEC4', 5123, { normalized: true }) },
    indices: add(new Uint32Array(g.idx), 34963, 'SCALAR', 5125), material }] });
  return mallas.length - 1;
};
const fijo = (nombre, g) => nodos.push({ name: nombre, mesh: malla(nombre, g) });
fijo('base', esfera); fijo('dots', hexes);
if (SOLO_TIERRA) {
  // Solo el globo (mar + hexágonos de tierra), sin ciudades ni animaciones
  const json = { asset: { version: '2.0', generator: 'generar_globo.js' }, extensionsUsed: ['KHR_materials_unlit'],
    scene: 0, scenes: [{ nodes: nodos.map((_, i) => i) }], nodes: nodos, meshes: mallas, accessors: accs, bufferViews: vistas, buffers: [{ byteLength: off }],
    materials: ['plano', 'doble'].map(name => ({ name, doubleSided: name === 'doble', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1 }, extensions: { KHR_materials_unlit: {} } })) };
  let j = Buffer.from(JSON.stringify(json)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 0x20)]);
  const bin = Buffer.concat(bufs);
  const cab = Buffer.alloc(12); cab.write('glTF'); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + j.length + 8 + bin.length, 8);
  const ch = (n, tipo) => { const h = Buffer.alloc(8); h.writeUInt32LE(n, 0); h.write(tipo, 4); return h; };
  fs.writeFileSync(`${carpeta}/globo-tierra.glb`, Buffer.concat([cab, ch(j.length, 'JSON'), j, ch(bin.length, 'BIN\0'), bin]));
  console.log(`globo-tierra.glb · hexágonos: ${puntos} · ${(fs.statSync(`${carpeta}/globo-tierra.glb`).size / 1048576).toFixed(2)} MB`);
  process.exit(0);
}
fijo('ciudades', discos([MADRID, ...CIUDADES.map(c => [c.lon, c.lat])].map(([a, b]) => aVec(a, b)), paso * 0.5, AZUL_CIUDAD));
fijo('madrid', discos([aVec(...MADRID)], paso * 1.1, AZUL_RUTA));
const mBola = malla('bola', bola(AZUL_RUTA));
const mTubo = malla('tubo', tubo(AZUL_RUTA), 1);
const mChispa = malla('chispa', bola(CHISPA));

const samplers = [], canales = [];
const anim = (nodo, ruta, ts, valores, interpolation, tipo = 'VEC3') => {
  samplers.push({ input: tiempo(ts), output: add(new Float32Array(valores), undefined, tipo, 5126), interpolation });
  canales.push({ sampler: samplers.length - 1, target: { node: nodo, path: ruta } });
};
const esc = r => [r, r, r];
// rotación que lleva el eje Z (el largo del tubo) hasta la dirección d
const girar = d => { const q = [-d[1], d[0], 0, 1 + d[2]], l = Math.hypot(...q); return l < 1e-6 ? [1, 0, 0, 0] : q.map(x => x / l); };
// El trazo es una línea continua hecha de tramos de tubo, uno por nodo. Cada tramo aparece cuando el dibujo llega a él.
// Se queda visible durante el destello (WP) y luego se apaga.
for (let k = 0; k < NMAX; k++) {
  const nodo = nodos.length; nodos.push({ name: 'trazo_' + k, mesh: mTubo, scale: [0, 0, 0] });
  const tp = [], pos = [], rot = [], ts = [], sc = [];
  rutas.forEach(r => {
    if (k >= r.n) return;
    const A = r.punto(k / r.n), B = r.punto((k + 1) / r.n), d = B.map((x, i) => x - A[i]), largo = Math.hypot(...d) * 1.3; // 1,3: pequeño solape para que no se vean cortes
    const llega = r.ini + (k / r.n) * W * 0.92, fin = r.ini + W + WP;
    tp.push(r.ini - 0.02); pos.push(...A.map((x, i) => (x + B[i]) / 2)); rot.push(...girar(d.map(x => x * (1 / Math.hypot(...d)))));
    ts.push(r.ini - 0.01, llega, llega + 0.06, fin + 0.1, fin + 0.16);
    sc.push(0, 0, r.radio, r.radio, 0); r.alto = r.alto || []; r.alto[k] = largo;
  });
  if (!tp.length) continue;
  anim(nodo, 'translation', tp, pos, 'STEP');
  anim(nodo, 'rotation', tp, rot, 'STEP', 'VEC4');
  // escala (radio, radio, largo del tramo): el largo es distinto en cada ruta
  const vals = []; let c = 0;
  rutas.forEach(r => { if (k >= r.n) return; const R = r.radio, L = r.alto[k];
    vals.push(0,0,0, 0,0,0, R,R,L, R,R,L, 0,0,0); c++; });
  anim(nodo, 'scale', ts, vals, 'LINEAR');
}
// destino de cada ruta: una bola mayor que aparece cuando el trazo llega al final
rutas.forEach((r, a) => {
  const nodo = nodos.length, d = Math.max(0.008, Math.min(0.022, r.largo * 0.15)); // más pequeño en las rutas cortas
  nodos.push({ name: 'destino_' + a, mesh: mBola, scale: [0, 0, 0], translation: r.punto(1).map(x => x * 1.003) });
  const fin = r.ini + W + WP;
  anim(nodo, 'scale', [0, r.ini + W * 0.92, r.ini + W * 0.92 + 0.12, fin + 0.1, fin + 0.16], [0, 0, d, d, 0].flatMap(esc), 'LINEAR');
});
// destello: una chispa clara que recorre el trazo ya dibujado (se repite desde main.js con un bucle de GSAP)
{
  const nodo = nodos.length, tp = [], pos = [], ts = [], sc = [], PASOS = 40;
  nodos.push({ name: 'chispa', mesh: mChispa, scale: [0, 0, 0] });
  rutas.forEach(r => {
    const ini = r.ini + W;
    for (let i = 0; i <= PASOS; i++) { tp.push(ini + WP * i / PASOS); pos.push(...r.punto(i / PASOS)); }
    ts.push(ini - 0.001, ini + 0.05, ini + WP - 0.05, ini + WP);
    sc.push(0, 0.011, 0.011, 0);
  });
  // tecla inicial a 0 para que empiece apagada; el recorrido de cada ruta es lineal
  anim(nodo, 'translation', [0, ...tp], [...pos.slice(0, 3), ...pos], 'LINEAR');
  anim(nodo, 'scale', [0, ...ts], [0, ...sc].flatMap(esc), 'LINEAR');
}
const T = rutas[rutas.length - 1].ini + W + WP + 0.3;
// una tecla final a T para que la animación dure justo lo que dura la última ruta
anim(nodos.findIndex(n => n.name === 'destino_0'), 'translation', [0, T], [...rutas[0].punto(1), ...rutas[0].punto(1)].map(x => x * 1.003), 'LINEAR');

const json = { asset: { version: '2.0', generator: 'generar_globo.js' }, extensionsUsed: ['KHR_materials_unlit'],
  scene: 0, scenes: [{ nodes: nodos.map((_, i) => i) }], nodes: nodos, meshes: mallas,
  animations: [{ name: 'rutas', samplers, channels: canales }], accessors: accs, bufferViews: vistas, buffers: [{ byteLength: off }],
  materials: ['plano', 'doble'].map(name => ({ name, doubleSided: name === 'doble', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1 }, extensions: { KHR_materials_unlit: {} } })) };
let j = Buffer.from(JSON.stringify(json)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 0x20)]);
const bin = Buffer.concat(bufs);
const cab = Buffer.alloc(12); cab.write('glTF'); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + j.length + 8 + bin.length, 8);
const ch = (n, tipo) => { const h = Buffer.alloc(8); h.writeUInt32LE(n, 0); h.write(tipo, 4); return h; };
fs.writeFileSync(`${carpeta}/globo.glb`, Buffer.concat([cab, ch(j.length, 'JSON'), j, ch(bin.length, 'BIN\0'), bin]));
// rutas.json: lo lee main.js para saber qué tramo de la animación toca y hacia dónde mirar la cámara
fs.writeFileSync(`${carpeta}/rutas.json`, JSON.stringify({ madrid: MADRID, duracion: W, destello: WP, rutas: rutas.map(r => ({ nombre: r.nombre, lon: r.lon, lat: r.lat, ini: r.ini, largo: +r.largo.toFixed(4) })) }, null, 1));
console.log(`hexágonos: ${puntos} · ${(fs.statSync(`${carpeta}/globo.glb`).size / 1048576).toFixed(2)} MB · ${rutas.length} rutas · ${NMAX} puntos máx.`);
