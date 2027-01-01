/* ==========================================================================
   JUAN XXIII : las cuadras de la Carrera 99cc y la Calle 48EE (Comuna 13, Medellín).
   Terreno, contornos, alturas, fachadas y vanos salen de medellin/web/datos/juan23 (J23, juan23/genera.py). Los interiores no existen:
   se combate en calles, andenes, escaleras y techos.
   ========================================================================== */
const J2 = { fino: null, far: null, suelo: null, id: null, bin: null };
let J23 = null; // datos del sector cargado (dist/j23/<sector>.json y .bin)
function j2Bytes(s) { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
function j2Leer() {
  J2.fino = new Uint16Array(j2Bytes(J23.h).buffer); J2.far = new Uint16Array(j2Bytes(J23.far).buffer); J2.suelo = j2Bytes(J23.suelo.d);
}
function j2Bil(H, n, a, b) { a = clamp(a, 0, n[0] - 1.001); b = clamp(b, 0, n[1] - 1.001); const i = a | 0, j = b | 0, f = a - i, g = b - j, o = j * n[0] + i; return (H[o] * (1 - f) + H[o + 1] * f) * (1 - g) + (H[o + n[0]] * (1 - f) + H[o + n[0] + 1] * f) * g; }
/* Altura: 1 m en el núcleo, 16 m hasta 800 m */
function j2H(x, z) {
  const gx = J23.gx, gz = J23.gz, m = Math.max(Math.abs(x) - gx, Math.abs(z) - gz);
  const cerca = m < 0 ? j2Bil(J2.fino, [gx * 2 + 1, gz * 2 + 1], x + gx, z + gz) / 100 - 100 : 0;
  if (m < -6) return cerca;
  const lejos = j2Bil(J2.far, [101, 101], (x + 800) / 16, (z + 800) / 16) / 50 - 400;
  return m >= 0 ? lejos : lerp(cerca, lejos, smoothstep(-6, 0, m));
}
/* Capa del suelo en un punto: [asfalto, concreto] de 0 a 1 */
function j2Capa(x, z) {
  const S = J23.suelo, i = Math.floor((x + S.x) * S.p), j = Math.floor((z + S.z) * S.p); if (i < 0 || j < 0 || i >= S.x * 2 * S.p || j >= S.z * 2 * S.p) return [0, 0];
  const v = J2.suelo[j * S.x * 2 * S.p + i]; return [(v >> 4) / 15, (v & 15) / 15];
}
const GROUND_J23 = { charco: !COARSE, macro: 0.5,  base: 'lawn', l1: 'via', l2: 'cemento', l3: 'dirt', pom: [0, 0, 0, 0], dirt: [0.5, 0.42, 0.33], mul: 0, env: 0.4 };
function j2Ground() {
  const S = SPLAT, W = S.w * S.ppm, H = S.d * S.ppm, out = new Uint8Array(W * H * 4), N = makeNoise(2323);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = S.x0 + (i + 0.5) / S.ppm, z = S.z0 + (j + 0.5) / S.ppm, o = (j * W + i) * 4, c = j2Capa(x, z), n = smN(N, x, z, 5, 3), b = Math.max(0, 1 - Math.abs(j2Capa(x + 0.5, z)[0] + j2Capa(x - 0.5, z)[0] + j2Capa(x, z + 0.5)[0] + j2Capa(x, z - 0.5)[0] - 2) / 2);
    out[o] = c[0] * 255; const ti = smoothstep(0.42, 0.62, smN(N, x, z, 3.2, 3, 0.4)) * 0.85; out[o + 1] = c[1] * (1 - ti) * 255; out[o + 2] = Math.max(c[1] * ti, (1 - c[0]) * (1 - c[1]) * smoothstep(0.5, 0.7, n) * 0.8) * 255; out[o + 3] = clamp(30 + n * 80 + b * 120 * (0.4 + n), 0, 255);
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (i < 2 || j < 2 || i > W - 3 || j > H - 3) { const o = (j * W + i) * 4; out[o] = out[o + 1] = out[o + 2] = 0; out[o + 3] = 60; } // el borde se repite hasta los cerros: solo pasto
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  MAT.ground = groundMat(t, [S.x0, S.z0, S.w, S.d], GROUND_J23);
  // versión sencilla del suelo por si el celular rechaza la buena: un color por capa, sin luces
  MAT.ground.userData.simple = () => {
    const px = new Uint8Array(W * H * 4), C = [[72, 92, 44], [112, 110, 106], [142, 136, 124], [118, 100, 74]];
    for (let i = 0; i < W * H; i++) { const o = i * 4, a = out[o] / 255, b = out[o + 1] / 255, c = out[o + 2] / 255, d = Math.max(0, 1 - a - b - c), v = 0.9 + ((i * 2654435761 >>> 0) % 100) / 600; for (let k = 0; k < 3; k++) px[o + k] = clamp((C[0][k] * d + C[1][k] * a + C[2][k] * b + C[3][k] * c) * v, 0, 255); px[o + 3] = 255; }
    const x = new THREE.DataTexture(px, W, H, THREE.RGBAFormat); x.encoding = THREE.sRGBEncoding; x.minFilter = x.magFilter = THREE.LinearFilter; x.repeat.set(1 / S.w, -1 / S.d); x.offset.set(-S.x0 / S.w, -S.z0 / S.d); x.needsUpdate = true;
    return new THREE.MeshBasicMaterial({ map: x });
  };
}
const j2Hex = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16) / 255); };

/* ---------- Geometría exacta del barrio (dist/j23/barrio.bin, sacada de nuestro juego con medellin/web/js/exportar.js) ---------- */
Object.assign(TEXSCALE, { bloque: 2.4, bloquep: 2.4, revoque: 2.78, pavimento: 2.38, asfalto: 3.125, via: 3.9, cemento: 3.0, tejagris: 2.2 });
const J2_MAT = { c0: 'bloque', c1: 'revoque', c2: 'revoque', c3: 'bloquep', c4: 'bloquep', c5: 'teja', c6: 'zincj', lam: 'pintado', lamv: 'glass', c7: 'revoque', c8: 'revoque', c9: 'revoque', mate: 'revoque', losa: 'revoque', metal: 'pintado', vidrio: 'glass' };
function j2Hoja(m) {
  const base = m.userData.patch; m.defines.WM_LEAF = ''; m.defines.J2_HOJA = '';
  m.userData.patch = (s) => {
    base(s); Object.assign(s.uniforms, WIND_U); leafLight(s);
    s.fragmentShader = s.fragmentShader.replace('vec3( 1.0, 1.1, 0.45 ) * ( pow( back, 3.0 ) * 0.55 + 0.04 )', 'vec3( 1.0, 0.98, 0.5 ) * ( pow( back, 4.0 ) * 0.13 + 0.01 )'); // hoja gruesa: deja pasar menos
    s.fragmentShader = s.fragmentShader.replace('reflectedLight.directDiffuse += dotNL * directLight.color', 'reflectedLight.directDiffuse += 0.8 * dotNL * directLight.color');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + WIND_HEAD).replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
{ vec3 wp = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; float h = clamp(transformed.y * 0.3, 0.0, 1.0); if (distance(wp, cameraPosition) < 70.0) transformed += windDisp(wp, vec3(0.12, 0.08, 0.02) * h); }
#endif`);
  };
  m.onBeforeCompile = m.userData.patch;
}
function j2Materiales(M) {
  makeFdMaterials(M); const D = THREE.DoubleSide;
  // relieve plano: con él, todos los materiales del barrio usan programas que ya usa el juego original. Sin relieve y a dos caras, un Adreno 750 los rechaza
  const px = (a) => { const t = new THREE.DataTexture(new Uint8Array(a), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; return t; }, plano = () => px([128, 128, 255, 255]);
  TEX.liso = { map: px([255, 255, 255, 255]), normal: plano() }; TEXSCALE.liso = 1;
  // ruido grande que rompe lo parejo (macro, grime, streak), relieve de la textura más hondo (normalScale) y ondas del revoque hecho a mano (relief)
  M('bloque', { tex: 'bloque', grime: 0.75, streak: 0.85, dust: 0.14, macro: 0.72, normalScale: 1.7, relief: COARSE ? 0 : 0.1, side: D });
  M('bloquep', { tex: 'bloquep', grime: 0.65, streak: 0.85, dust: 0.12, macro: 0.6, normalScale: 1.7, relief: COARSE ? 0 : 0.1, side: D });
  M('revoque', { tex: 'revoque', grime: 0.7, streak: 0.95, dust: 0.12, macro: 0.62, normalScale: 1.6, relief: COARSE ? 0 : 0.3, side: D });
  M('teja', { tex: 'tejagris', macro: 0.55, normalScale: 1.5, side: D });
  M('zincj', { tex: 'corrugated', metal: 0.35, ma: true, env: 0.9, macro: 0.5, side: D });
  M('mata', { tex: 'liso', rough: 0.8, env: 0.35, macro: 0.15, side: D });
  for (const k of ['oak', 'ash']) { TEX['hoja_' + k] = { map: J2.hojas[k], normal: plano() }; TEXSCALE['hoja_' + k] = 1; M('hoja_' + k, { tex: 'hoja_' + k, cut: 0.42, rough: 0.8, env: 0.35, macro: 0.1, scale: 1 }); }
  // computador: hojas que dejan pasar el sol por detrás y se mueven con el viento. En celular se quedan los programas de siempre (un Adreno 750 rechazó los nuevos)
  M('mataviva', { tex: 'liso', rough: 0.8, env: 0.35, macro: 0.15, side: D });
  if (!COARSE) for (const k of ['mataviva', 'hoja_oak', 'hoja_ash']) j2Hoja(MAT[k]);
  M('pintado', { tex: 'liso', rough: 0.5, metal: 0.2, env: 0.5, macro: 0.05, side: D });
}
async function j2Archivo(n) {
  const r = await fetch('j23/' + n + '?v=' + (J2_V[n] || BUILD)); if (!r.ok) throw new Error(n + ' ' + r.status);
  if (typeof DecompressionStream !== 'function') throw new Error(_t('Ce navigateur est trop ancien. Mettez-le à jour.'));
  const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n0 = new DataView(b).getUint32(0, true);
  return { b, o: 4 + n0, C: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n0))) };
}
/* Grupo de triángulos: posiciones e índices guardados como diferencias, por componente */
function j2Grupo(A, g) {
  const v = g.n[1] / 3, dp = new Int16Array(A.b, A.o + g.p[0], v * 3), dn = new Int8Array(A.b, A.o + g.n[0], v * 3), dc = new Uint8Array(A.b, A.o + g.c[0], v * 3), dx = new Int32Array(A.b, A.o + g.x[0], g.x[1]);
  const p = new Int16Array(v * 3), n = new Int8Array(v * 3), c = new Uint8Array(v * 3), x = new Uint32Array(g.x[1]);
  for (let k = 0; k < 3; k++) for (let i = 0, a = 0, o = k * v; i < v; i++, o++) { a += dp[o]; p[i * 3 + k] = a; n[i * 3 + k] = dn[o]; c[i * 3 + k] = dc[o]; }
  for (let i = 0, a = 0; i < x.length; i++) { a += dx[i]; x[i] = a; }
  return { k: g.k, q: g.q, p, n, c, x };
}
function j2Planta(A, v) { const f = (r, T) => (r ? new T(A.b, A.o + r[0], r[1]) : null); return { es: v.es, mapa: v.mapa, n: v.n, p: f(v.p, Float32Array), no: f(v.no, Float32Array), c: f(v.c, Float32Array), u: f(v.u, Float32Array), liso: f(v.liso, Uint32Array), foto: f(v.foto, Uint32Array), m: f(v.m, Float32Array), k: v.m[1] / 9 }; }
const j2Liviano = () => (COARSE && RQ.tier !== 'movil') || !!RQ.q.lean; // celular o calidad baja: sin barrotes finos ni matas pequeñas
async function j2Cargar(id, D) {
  const [A, B] = await Promise.all([j2Archivo(id + '.a'), j2Liviano() ? null : j2Archivo(id + '.b')]), C = A.C;
  J23 = C.D; j2Leer(); J2.id = id;
  D.spawns = J23.ap[0]; D.spawnsB = J23.ap[1]; D.yo = J23.yo; D.poi = J23.poi; D.dom = J23.dom; D.mecha = J23.dom.map((p) => [p[0], p[1]]);
  let m = 0; for (let x = -40; x <= 40; x += 20) for (let z = -40; z <= 40; z += 20) m = Math.max(m, j2H(x, z)); D.camY = m - 6; D.vuelo = m; D.light = { d: j2Liviano() ? 1.5 : 1, h: Math.min(130, Math.ceil(m + 45)) };
  J2.bin = { C: { bx: C.bx, bz: C.bz, piso: C.piso[0] }, piso: new Int16Array(A.b, A.o + C.piso[1][0], C.piso[1][1]).slice(), ch: new Float32Array(A.b, A.o + C.ch[0], C.ch[1]).slice(),
    g: C.g.map((g) => j2Grupo(A, g)).concat(B ? B.C.g.map((g) => j2Grupo(B, g)) : []), v: C.v.map((v) => j2Planta(A, v)).concat(B ? B.C.v.map((v) => j2Planta(B, v)) : []) };
  J2.hojas = {}; for (const k of ['oak', 'ash']) { const t = await new THREE.TextureLoader().loadAsync('j23/' + k + '.webp'); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; J2.hojas[k] = t; }
}
/* Altura del andén, la losa o el peldaño construido sobre el terreno (cuadrícula de 25 cm), o -1000 */
function j2Piso(x, z) {
  const B = J2.bin; if (!B) return -1e3; const [W, H] = B.C.piso, i = Math.floor((x + B.C.bx) * 4), j = Math.floor((z + B.C.bz) * 4); if (i < 0 || j < 0 || i >= W || j >= H) return -1e3;
  const v = B.piso[j * W + i]; return v === -32768 ? -1e3 : v / 200;
}
const J2_SL = Float32Array.from({ length: 256 }, (_, i) => sl(i / 255));
function j2Mallas() {
  const M = DECOR; M.save().local(1);
  for (const g of J2.bin.g) {
    const lejos = g.k.startsWith('L_'), cl = g.k.replace('L_', ''), mat = J2_MAT[cl], { p, n, c, x, q } = g, mapas = new Map(), vid = cl === 'vidrio' || cl === 'lamv', e = cl === 'c6' ? 1.7 : cl === 'c0' ? 0.86 : 1;
    M.cls = (cl === 'metal' && !j2Liviano()) || cl === 'vidrio' ? 2 : cl.startsWith('lam') ? 1 : 0;
    for (let f = 0; f < x.length; f += 3) {
      const mx = (p[x[f] * 3] + p[x[f + 1] * 3] + p[x[f + 2] * 3]) * q / 3, mz = (p[x[f] * 3 + 2] + p[x[f + 1] * 3 + 2] + p[x[f + 2] * 3 + 2]) * q / 3, B = M.buf(mat, mx, 0, mz);
      let mapa = mapas.get(B); if (!mapa) mapas.set(B, mapa = new Map());
      const v = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const i = x[f + k]; let r = mapa.get(i);
        if (r === undefined) {
          const X = p[i * 3] * q, Y = p[i * 3 + 1] * q, Z = p[i * 3 + 2] * q, nx = n[i * 3] / 127, ny = n[i * 3 + 1] / 127, nz = n[i * 3 + 2] / 127, pl = Math.abs(ny) > 0.6, l = hyp(nx, nz) || 1, s = 1 / (M.uvS || 1);
          const ao = lejos || pl ? 1 : lerp(0.5, 1, smoothstep(-0.1, 1.5, Y - gy0(X, Z)));
          r = B.vert(X, Y, Z, nx, ny, nz, (pl ? X : (X * nz - Z * nx) / l) * s, (pl ? -Z : Y) * s, vid ? 0.05 : Math.min(1, J2_SL[c[i * 3]] * e), vid ? 0.06 : Math.min(1, J2_SL[c[i * 3 + 1]] * e), vid ? 0.07 : Math.min(1, J2_SL[c[i * 3 + 2]] * e), ao); mapa.set(i, r);
        }
        v[k] = r;
      }
      // cara hacia su normal
      const a = v[0] * 3, b = v[1] * 3, d = v[2] * 3, P = B.P, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[d] - P[a], wy = P[d + 1] - P[a + 1], wz = P[d + 2] - P[a + 2];
      if ((uy * wz - uz * wy) * B.N[a] + (uz * wx - ux * wz) * B.N[a + 1] + (ux * wy - uy * wx) * B.N[a + 2] < 0) B.tri(v[0], v[2], v[1]); else B.tri(v[0], v[1], v[2]);
    }
  }
  M.restore();
}
/* Matas y árboles del barrio: copias por celdas de 24 m, ocultas de lejos las pequeñas */
function j2Plantas() {
  J2.matas = [];
  for (const v of J2.bin.v) {
    // pocas copias livianas: celdas grandes (menos órdenes de dibujo); muchas: celdas de 40 m, que se ocultan mejor
    const peso = v.k * (v.liso.length + v.foto.length) / 3, CEL = peso < 7e4 ? 160 : peso < 2e5 ? 80 : 40;
    const chica = v.es === 'v' && v.p.reduce((a, y, i) => (i % 3 === 1 ? Math.max(a, y) : a), 0) < 0.75, cel = new Map();
    for (let k = 0; k < v.k; k++) { const c = Math.floor(v.m[k * 9] / CEL) + ',' + Math.floor(v.m[k * 9 + 2] / CEL); if (!cel.has(c)) cel.set(c, []); cel.get(c).push(k); }
    // orden revuelto (siempre igual): al dibujar solo una parte de la celda, se aclara parejo
    for (const L of cel.values()) for (let i = L.length - 1, r = 7919; i > 0; i--) { r = (r * 48271) % 2147483647; const k = r % (i + 1), t = L[i]; L[i] = L[k]; L[k] = t; }
    for (const [I, foto] of [[v.liso, false], [v.foto, true]]) {
      if (!I.length) continue; const G = new GeoBuf(v.n, I.length);
      for (let i = 0; i < v.n; i++) G.vert(v.p[i * 3], v.p[i * 3 + 1], v.p[i * 3 + 2], v.no[i * 3], v.no[i * 3 + 1], v.no[i * 3 + 2], v.u ? v.u[i * 2] : 0, v.u ? v.u[i * 2 + 1] : 0, foto ? 1 : v.c[i * 3], foto ? 1 : v.c[i * 3 + 1], foto ? 1 : v.c[i * 3 + 2], 1);
      for (let f = 0; f < I.length; f += 3) G.tri(I[f], I[f + 1], I[f + 2]);
      const base = G.geometry(), mat = MAT[foto ? 'hoja_' + v.mapa : COARSE ? 'mata' : 'mataviva'], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new V3(0, 1, 0), co = new THREE.Color();
      for (const [c, L] of cel) {
        const g = new THREE.BufferGeometry(); for (const a in base.attributes) g.setAttribute(a, base.attributes[a]); g.setIndex(base.index);
        const o = new THREE.InstancedMesh(g, mat, L.length); let y0 = 1e9, y1 = -1e9;
        L.forEach((k, i) => { const a = k * 9; q.setFromAxisAngle(Y, v.m[a + 3]); m4.compose(new V3(v.m[a], v.m[a + 1], v.m[a + 2]), q, new V3(v.m[a + 4], v.m[a + 5], v.m[a + 4])); o.setMatrixAt(i, m4); o.setColorAt(i, co.setRGB(Math.min(1.3, v.m[a + 6]), Math.min(1.3, v.m[a + 7]), Math.min(1.3, v.m[a + 8]))); y0 = Math.min(y0, v.m[a + 1]); y1 = Math.max(y1, v.m[a + 1]); });
        const [i, j] = c.split(',').map(Number), s = new THREE.Sphere(new V3((i + 0.5) * CEL, (y0 + y1) / 2 + 3, (j + 0.5) * CEL), CEL * 0.75 + (y1 - y0) / 2 + 6); g.boundingSphere = s;
        o.castShadow = v.es === 'a'; o.receiveShadow = true; o.matrixAutoUpdate = false; o.name = 'map:mata'; o.userData.noPrepass = true; mapAdd(o); J2.matas.push([o, s, v.es === 'v' ? (chica ? 26 : 62) : 0, L.length]);
      }
    }
  }
}
/* Vegetación según la calidad: [alcance de las matas, parte que queda al fondo, parte de los árboles que queda lejos]. Los árboles nunca desaparecen del todo */
const J2_VERDE = { ultra: [0.42, 0.2, 0.4], low: [0.62, 0.35, 0.55], movil: [0.85, 0.6, 0.8] };
function j2Vista() {
  if (!J2.matas) return; const p = camera.position, V = J2_VERDE[RQ.tier];
  for (const [o, s, d, n] of J2.matas) {
    const e = p.distanceTo(s.center) - s.radius;
    if (d) o.visible = e < d * (V ? V[0] : 1);
    if (V) o.count = Math.max(1, Math.ceil(n * (d ? lerp(1, V[1], clamp(e / (d * V[0]), 0, 1)) : lerp(1, V[2], clamp((e - 15) / 45, 0, 1))))); else if (o.count !== n) o.count = n;
  }
}
/* Choques de lo construido fuera de las casas (peldaños altos, muros bajos, antejardines y rejas): vienen calculados (juan23/empaca.py) */
function j2Choques() { const c = J2.bin.ch; for (let i = 0; i < c.length; i += 6) DECOR.T.col({ x0: c[i], x1: c[i + 1], z0: c[i + 2], z1: c[i + 3], y0: c[i + 4], y1: c[i + 5] }, 'concrete', false, false); return c.length / 6; }
function juan23Level() {
  const M = DECOR; j2Ground();
  j2Mallas();
  for (const [x0, x1, z0, z1, y0, y1] of J23.cols) M.T.col({ x0, x1, y0, y1, z0, z1 }, 'concrete', false, true);
  J2.nCh = j2Choques();
  for (const [t, x, y, z, ang, w] of J23.vanos) if (t === 3) { M.save().move(x, y, z).rotY(ang); M.col(-w / 2, w / 2, -0.14, 0, 0, 0.8, 'concrete', true); M.restore(); }
  for (const [x, z] of J23.postes) M.T.col({ x0: x - 0.13, x1: x + 0.13, y0: gy0(x, z) - 0.3, y1: gy0(x, z) + 8, z0: z - 0.13, z1: z + 0.13 }, 'concrete', false, false);
  // cables: cada poste con sus dos vecinos más cercanos, a tres alturas
  M.save().color([0.06, 0.06, 0.07]).local(1); M.cls = 2;
  const hechos = new Set();
  J23.postes.forEach((p, i) => J23.postes.map((q, k) => [hyp(p[0] - q[0], p[1] - q[1]), k]).filter((q) => q[0] > 3 && q[0] < 42).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([d, k]) => {
    const id = Math.min(i, k) + '_' + Math.max(i, k); if (hechos.has(id)) return; hechos.add(id); const q = J23.postes[k];
    for (const [h, o, f] of [[7.5, 0.6, 0.02], [7.5, -0.6, 0.025], [7.1, 0, 0.03], [6.7, 0.12, 0.05], [6.6, -0.14, 0.036], [6.3, 0.1, 0.055], [6.2, 0.02, 0.028], [6.0, -0.1, 0.03], [5.8, 0.06, 0.06]]) M.sweep('rubber', circleShape(0.014, 4), sagPath([p[0] + o, gy0(...p) + h, p[1]], [q[0] + o, gy0(...q) + h, q[1]], d * f, 10), {});
  }));
  M.restore();
  J23.carros.forEach(([t, x, z, r, c]) => { if (t !== 'moto') vehicle(PF.car(t === 'carro' ? 'hatch' : 'suv'), x, gy0(x, z), z, (-r * Math.PI) / 180, { tint: c ? j2Hex(c) : [0.8, 0.8, 0.78] }); else M.place(PF.moped(), x, gy0(x, z), z, (r * Math.PI) / 180, { tint: [0.16, 0.16, 0.18] }); });
  cabNivel(); // metrocable (02ys-cable.js)
  const N = makeNoise(77);
  j2Plantas(); J2.bin.g = J2.bin.v = J2.bin.ch = null; // ya está en la tarjeta gráfica
  reliefMesh(142, 760, { tint: [1, 1, 1], tintAt: (x, z) => {
    if (Math.max(Math.abs(x) - 150, Math.abs(z) - 160) > 0) { const m = smN(N, x, z, 60, 4), k = 0.42 + m * 0.4; return [sl(k * 0.8), sl(k * 0.86), sl(k * 0.72)]; } // cerros: monte oscuro y disparejo
    const c = j2Capa(x, z), n = smN(N, x, z, 6, 3), v = lerp(lerp(0.95, 0.96, c[1]), 0.86, c[0]) * (0.84 + n * 0.32), q = sl(clamp(v, 0, 1));
    return [q, q * 0.985, q * lerp(0.95, 0.99, c[0])];
  } });
}
/* Bases, puntos de interés y banderas sobre la mayor red de calles unida según la navegación real (muros, rejas y escalones incluidos) */
function j2Bases(D) {
  const n = NAV.count;
  const N = [], tam = new Map();
  for (let i = 0; i < n; i++) { const x = NAV.nx[i], z = NAV.nz[i]; if (NAV.ny[i] > gy0(x, z) + 1.2 || Math.abs(x) > 91 || Math.abs(z) > 101) continue; const r = NAV.comp[i], v = j2Capa(x, z)[0]; tam.set(r, (tam.get(r) || 0) + (v > 0.5 ? 1 : 0.02)); N.push([x, NAV.ny[i], z, r, v]); }
  const [g, m] = [...tam].sort((a, b) => b[1] - a[1])[0]; NAV.mainComp = g; // la red con más calle, no la de más techos
  const R = N.filter((p) => p[3] === g), V = R.filter((p) => p[4] > 0.5), sep = (L, k, d) => { const S = []; for (const p of L) { if (S.every((q) => hyp(p[0] - q[0], p[2] - q[2]) >= d)) S.push(p); if (S.length === k) break; } return S; };
  const cerca = (L, x, z) => L.reduce((a, p) => (hyp(p[0] - x, p[2] - z) < hyp(a[0] - x, a[2] - z) ? p : a), L[0]), junto = (q, k) => sep(V.slice().sort((a, b) => hyp(a[0] - q[0], a[2] - q[2]) - hyp(b[0] - q[0], b[2] - q[2])), k, 2.3).map((p) => [p[0], p[2]]);
  // dos bases sobre la vía, separadas unos 115 m, la primera hacia +z
  let A = null, B = null, mejor = 1e9; const C = sep(V, 400, 9);
  if (D.yo) { A = cerca(V, D.yo[0][0], D.yo[0][1]); B = cerca(V, J23.ap[1][0][0], J23.ap[1][0][1]); } else for (const a of C) for (const b of C) { if (a[2] < b[2] + 45) continue; const s = Math.abs(hyp(a[0] - b[0], a[2] - b[2]) - 115) + 0.4 * (Math.abs(a[0] + b[0]) + Math.abs(a[2] + b[2])) / 2; if (s < mejor) { mejor = s; A = a; B = b; } }
  if (!A) { A = V[0]; B = V[V.length - 1]; }
  D.spawns = junto(A, 14); D.spawnsB = junto(B, 14); if (D.yo) D.yo = D.spawns;
  SPAWNS[0] = D.spawns.map((p) => [...p]); SPAWNS[1] = D.spawnsB.map((p) => [...p]);
  const az = rngOf(4242), mx = (A[0] + B[0]) / 2, mz = (A[2] + B[2]) / 2, L = R.map((p) => [p, az() + (hyp(p[0] - mx, p[2] - mz) > 68 ? 1 : 0)]).sort((a, b) => a[1] - b[1]).map((q) => q[0]);
  POI.length = 0; POI.push(...sep(L, 90, 8).map((p) => [p[0], p[1], p[2], p[0] < mx - 17 ? 'L' : p[0] > mx + 17 ? 'E' : 'M', p[4] < 0.3 ? 1 : 0]));
  D.lane = (x) => (x < mx - 17 ? 'L' : x > mx + 17 ? 'E' : 'M');
  D.dom = [0.2, 0.5, 0.8].map((t) => cerca(V, A[0] + (B[0] - A[0]) * t, A[2] + (B[2] - A[2]) * t)).map((p) => [p[0], p[2]]);
  J2.red = { unida: R.length, via: V.length, total: N.length, bases: Math.round(hyp(A[0] - B[0], A[2] - B[2])), poi: POI.length };
}
/* Tarde dorada: sol bajo al occidente, sombras largas, bruma tibia que se enciende a contraluz y rayos del sol (computador) */
const ATMO_J23 = Object.assign({}, ATMO_DEFAULT, {
  sun: [-0.74, 0.42, 0.42], sunColor: 0xffc78f, sunI: 3.1, vmSun: 0xffcb98, hdri: COARSE ? null : 'sunset',
  fog: [0.8, 0.7, 0.6], fogD: 0.0021, fogH: [60, 0], fogSun: 0.34,
  hemi: [0xc2d0e8, 0x8c6a4c, 0.6], vmHemi: [0xbccbe6, 0x7a5a40], envGround: 0x6b5240,
  bounce: [1.5, 1.14, 0.82], dust: [0.84, 0.72, 0.58], motes: [1.6, 1.2, 0.78],
  grade: { lo: [0.93, 0.98, 1.07], hi: [1.06, 1.0, 0.91], exp: 0.93, sat: 0.97, con: 1.09 }, rays: [1.0, 0.74, 0.46], raysThr: 2.0, raysCap: 3.5,
  bloom: [0.28, 0.5, 1.3], aoFloor: 0.27,
});
const J2_TEX = ['bloque', 'bloquep', 'revoque', 'via', 'cemento', 'tejagris', 'lawn', 'dirt', 'steel', 'plaster', 'concrete', 'wood', 'paintwood', 'rollshutter', 'canvas'];
const j2Def = (id, S) => ({
  type: 'close', bounds: { x0: -95, x1: 95, z0: -105, z1: 105 }, near: { x: 104, z: 114 }, relief: { fn: j2H, pad: 50 }, light: { d: 1, h: 84 },
  load() { this.textures = j2Liviano() ? J2_TEX.slice(0, 9) : J2_TEX; return j2Cargar(id, this); }, piso: j2Piso,
  textures: [],
  surfaces: ['hedge', 'ripple', 'parpaing'], kit: () => fdKit(), materials: (M) => j2Materiales(M),
  sound: { pack: 'amb_floreal', bed: 0.3, spots: [{ id: 'a_bird', every: [6, 14], gain: 0.22, dist: [10, 30], y: [4, 10] }] },
  art: { cam: [22, 24, 30], look: [18, 14, -20], fov: 60 }, landmarks: [], splat: { x0: -152, z0: -162, w: 304, d: 324, ppm: 2 }, far: 760,
  build() { bendInit(MAP); juan23Level(); }, nav() { j2Bases(this); }, // solo puntos a los que se llega caminando
  update(t, dt) { floraUpdate(t, dt); j2Vista(); cabDibuja(dt); }, unload() { bendClear(); J2.matas = null; cabFin(); },
  spawns: [], spawnsB: [], poi: [], dom: [[0, 0], [0, 0], [0, 0]], yo: null, mecha: [],
  lane: (x) => (x < -17 ? 'L' : x > 17 ? 'E' : 'M'), sniper: null, coverZ: 50, heli: [50, 60], cam: 70, camY: 62,
  surface: (p) => { const c = j2Capa(p.x, p.z); return c[0] > 0.5 || c[1] > 0.5 || j2Piso(p.x, p.z) > -500 || p.y > j2H(p.x, p.z) + 0.3 ? 'concrete' : 'grass'; },
  zones: id === 's99cc' ? [['Estación Juan XXIII', 48, 95, -105, -66], ['Calle 48F', 40, 95, -66, 60], ['Calle 48EE', -36, -8, -52, 52], ['Carrera 99cc', 8, 36, -52, 30], ['Callejones de abajo', -95, -36, -52, 52], ['La curva', -8, 52, 24, 52], ['Juan XXIII', -95, 95, -105, 105]] : [[S.n, -95, 95, -105, 105]],
  atmo: ATMO_J23, skyPhoto: { key: 'sunflowers', rot: 0.68, gain: 1.5, tibio: 1 },
});
for (const id in J2_SECTORES) MAP_DEFS[id] = j2Def(id, J2_SECTORES[id]);
