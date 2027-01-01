/* ==========================================================================
   METROCABLE, LÍNEA J : cabinas en marcha sobre el trazado y las pilonas reales (los mismos del paseo 3D, medellin/web/js/cable.js).
   La estación, sus guías y las pilonas cercanas ya vienen en la geometría del sector; aquí van los cables, las pilonas de más lejos,
   las cabinas y el viaje. Se sube con la tecla de usar (E, Ramasser au doigt, X maintenu): por el ascensor de la calle a la plataforma y
   de la plataforma a una cabina. Adentro se camina un poco, se apunta y se dispara (ventanas abiertas); se baja en la estación o, en el
   aire, por una cuerda. Al llegar al borde del mapa se pasa a la cabina que vuelve. Todos ven las cabinas en el mismo sitio: su reloj sale
   del tiempo que queda de partida, que en línea da el anfitrión.
   ========================================================================== */
const CAB = { t: 0, k: -1, ox: 0, oz: 0, soga: false, listo: false, S: null, P: null, est: null, asc: null, I: null, ab: null, avT: -99, hecho: false, dx: 0, dy: 0, dz: 0 };
const CAB_PISO = -4.24, CAB_VEL = 7; // piso de la cabina respecto al cable; bajada por la cuerda (m/s)
const _cabA = { x: 0, y: 0, z: 0, ang: 0, vz: 0 }, _cabB = { x: 0, y: 0, z: 0, ang: 0, vz: 0 }, _cabM = new THREE.Matrix4(), _cabQ = new THREE.Quaternion(), _cabE = new THREE.Euler(), _cabV = new V3(), _cab1 = new V3(1, 1, 1);

/* ---------- Recorrido ---------- */
function cabLee() {
  if (CAB.P) return; const d = CAB_D.p, P = CAB.P = new Float32Array(d.length), a = [0, 0, 0];
  for (let i = 0; i < d.length; i++) { a[i % 3] += d[i]; P[i] = a[i % 3] / 100; }
}
function cabPunto(u, o) {
  const T = CAB_D.vuelta, n = CAB.P.length / 3, P = CAB.P; u = ((u % T) + T) % T;
  const i = Math.min(n - 1, u | 0), j = (i + 1) % n, f = clamp((u - i) / (j ? 1 : T - i), 0, 1), a = i * 3, b = j * 3;
  o.x = lerp(P[a], P[b], f) + CAB.dx; o.y = lerp(P[a + 1], P[b + 1], f) + CAB.dy; o.z = lerp(P[a + 2], P[b + 2], f) + CAB.dz; return o;
}
/* Cabina k en este instante: punto del cable (en el marco del sector), rumbo y sentido */
function cabDe(k, o) {
  const u = CAB.t + k * CAB_D.vuelta / CAB_D.n, q = cabPunto(u + 1.2, _cabB), x = q.x, z = q.z; cabPunto(u - 1.2, _cabB);
  o.ang = Math.atan2(x - _cabB.x, z - _cabB.z); o.vz = z - _cabB.z; return cabPunto(u, o);
}
/* Reloj común, una vez por imagen: el tiempo que queda en línea, el de la partida si se juega solo, y sigue andando en los menús */
function cabPaso(dt) {
  if (!CAB.listo) return; CAB.hecho = true; CAB.t += dt;
  if (MATCH.online && NET.on) { const e = NET.cfg.time * 60 - MATCH.timeLeft - CAB.t; if (Math.abs(e) > 1.5) CAB.t += e; else CAB.t += e * Math.min(1, dt * 2); }
  const viva = PL.ent.alive && MATCH.state !== 'menu'; if (!viva) { CAB.k = -1; CAB.soga = false; }
}

/* ---------- Geometría ---------- */
function cabCuerpo(vidrios) {
  const G = new GeoBuf(1200, 2400), b = -4.28, BL = [0.86, 0.86, 0.84], GR = [0.33, 0.35, 0.36], VE = [0.17, 0.54, 0.29];
  const caja = (x0, y0, z0, x1, y1, z1, c) => {
    const C = c.map(sl);
    for (const [n, p] of [[[1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]], [[-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]], [[0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]],
      [[0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]], [[0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]], [[0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]]]) {
      const v = p.map((q, i) => G.vert(q[0], q[1], q[2], n[0], n[1], n[2], i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0, C[0], C[1], C[2], 1)); G.tri(v[0], v[1], v[2]); G.tri(v[0], v[2], v[3]);
    }
  };
  caja(-1.02, b - 0.04, -1.22, 1.02, b + 0.04, 1.22, GR);
  for (const [x0, z0, x1, z1] of [[-1.05, -1.25, 1.05, -1.2], [-1.05, 1.2, 1.05, 1.25], [-1.05, -1.2, -1, 1.2], [1, -1.2, 1.05, 1.2]]) caja(x0, b, z0, x1, b + 0.78, z1, BL);
  for (const z of [-1.262, 1.25]) caja(-1.06, b + 0.5, z, 1.06, b + 0.64, z + 0.012, VE);
  for (const x of [-1.062, 1.05]) caja(x, b + 0.5, -1.25, x + 0.012, b + 0.64, 1.25, VE);
  for (const x of [-1.02, 1.02]) for (const z of [-1.22, 1.22]) caja(x - 0.05, b + 0.78, z - 0.05, x + 0.05, b + 2.05, z + 0.05, BL);
  caja(-1.07, b + 2.05, -1.27, 1.07, b + 2.27, 1.27, BL); caja(-0.07, b + 2.27, -0.07, 0.07, 0.12, 0.07, GR); caja(-0.75, b + 2.32, -0.06, 0.75, b + 2.4, 0.06, GR); caja(-0.12, -0.05, -0.4, 0.12, 0.14, 0.4, GR);
  if (vidrios) { const v = [0.2, 0.24, 0.26]; for (const z of [-1.21, 1.19]) caja(-0.97, b + 0.78, z, 0.97, b + 2.05, z + 0.02, v); for (const x of [-1.01, 0.99]) caja(x, b + 0.78, -1.17, x + 0.02, b + 2.05, 1.17, v); }
  else for (const z of [-0.98, 0.98]) caja(-0.95, b + 0.36, z - 0.16, 0.95, b + 0.43, z + 0.16, [0.23, 0.43, 0.34]);
  return G.geometry();
}
function cabMalla(g, n) {
  const o = new THREE.InstancedMesh(g, MAT.mata, n), c = new THREE.Color(1, 1, 1); for (let i = 0; i < n; i++) o.setColorAt(i, c);
  o.count = 0; o.frustumCulled = false; o.castShadow = !j2Liviano(); o.receiveShadow = true; o.matrixAutoUpdate = false; o.name = 'map:cabinas'; o.userData.noPrepass = true;
  o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return mapAdd(o);
}
/* Letrero del ascensor */
function cabLetrero(x, y, z, w, ry, a, b) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#1f7a40'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 58px sans-serif'; g.fillText(a, 256, 46); g.font = '600 34px sans-serif'; g.fillText(b, 256, 98);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t })); o.position.set(x, y, z); o.rotation.y = ry; o.updateMatrix(); o.matrixAutoUpdate = false; o.name = 'map:letrero'; o.userData.noPrepass = true; mapAdd(o);
}
/* Al armar el sector (juan23Level) */
function cabNivel() {
  cabLee(); const M = DECOR, s = CAB_D.sec[J2.id]; CAB.dx = -s[0]; CAB.dz = -s[1]; CAB.dy = -s[2]; CAB.k = -1; CAB.soga = false; CAB.asc = CAB.est = null;
  const bx = J2.bin.C.bx, bz = J2.bin.C.bz, LEJOS = 720, n = CAB.P.length / 3, q = { x: 0, y: 0, z: 0 };
  // cables: los dos sentidos, un punto cada 3 s de viaje
  M.save().color([0.1, 0.1, 0.11]).local(1); M.cls = 0;
  let L = []; const saca = () => { if (L.length > 1) for (let i = 0; i < L.length - 1; i += 12) M.sweep('rubber', circleShape(0.035, 4), L.slice(i, i + 13), {}); L = []; };
  for (let i = 0; i <= n; i += 3) { cabPunto(i, q); if (Math.abs(q.x) < LEJOS && Math.abs(q.z) < LEJOS) { const u = L[L.length - 1]; if (!u || hyp(u[0] - q.x, u[2] - q.z) > 7) L.push([q.x, q.y, q.z]); } else saca(); } saca();
  // pilonas fuera del rectángulo exportado
  for (const [px, pz, py] of CAB_D.pil) {
    const x = px + CAB.dx, z = pz + CAB.dz, y = py + CAB.dy; if ((Math.abs(x) < bx && Math.abs(z) < bz) || Math.abs(z) > LEJOS || Math.abs(x) > LEJOS) continue;
    const g = j2H(x, z), h = y - g; if (h < 3) continue;
    M.save().move(x, g - 3, z).rotY(CAB_D.est[1][4]).color([0.83, 0.84, 0.84]); M.cyl('pintado', 0.62 + h * 0.02, h + 5, 12, { r1: 0.42 });
    M.save().move(0, h + 2.0, 0).color([0.5, 0.53, 0.54]); M.box('pintado', 9.2, 0.7, 1.1); M.restore();
    for (const s of [-3.6, 3.6]) { M.save().move(s, h + 2.75, 0).color([0.5, 0.53, 0.54]); M.box('pintado', 0.3, 0.2, 6.2); M.restore(); }
    M.restore();
  }
  M.restore();
  const e = CAB_D.est.find((p) => Math.abs(p[1] + CAB.dx) < 90 && Math.abs(p[3] + CAB.dz) < 104);
  if (e) {
    const X = e[1] + CAB.dx, Y = e[2] + CAB.dy, Z = e[3] + CAB.dz; CAB.est = { n: e[0], x: X, y: Y, z: Z, x0: X - 13.6, x1: X + 13.2, z0: Z - 16.4, z1: Z + 14.1 };
    M.T.col({ x0: X - 13.4, x1: X + 13, y0: Y - 0.5, y1: Y, z0: Z - 16, z1: Z + 13.6 }, 'concrete', false, false); // la losa detiene las balas
    // ascensor: puerta en la fachada sur, a nivel de la calle, y su salida en la plataforma
    const ax = -9 + CAB.dx, az = 11.05 + CAB.dz, ay = Math.min(gy0(ax - 1.4, az + 1), gy0(ax + 1.4, az + 1)) - 0.1, bz1 = Z + 13.1;
    const casa = (x, y, z, h, ry) => {
      M.save().move(x, y, z).rotY(ry); M.color([0.86, 0.87, 0.85]); M.box('pintado', 3.2, h, 0.9); M.color([0.12, 0.14, 0.15]); M.save().move(0, 0, 0.42); M.box('pintado', 2, 2.3, 0.1); M.restore();
      M.color([0.7, 0.72, 0.73]); for (const s of [-0.49, 0.49]) { M.save().move(s, 0.03, 0.46); M.box('pintado', 0.93, 2.2, 0.06); M.restore(); } M.restore();
      M.T.col({ x0: x - 1.6, x1: x + 1.6, y0: y - 0.5, y1: y + h, z0: z - 0.45, z1: z + 0.5 }, 'metal', false, false);
    };
    casa(ax, ay, az, 3.3, 0); cabLetrero(ax, ay + 2.8, az + 0.47, 2.9, 0, 'METROCABLE', 'Ascensor a la estación');
    casa(X, Y, bz1 - 0.2, 3.3, Math.PI); cabLetrero(X, Y + 2.8, bz1 - 0.67, 2.9, Math.PI, 'SALIDA', 'Ascensor a la calle');
    CAB.asc = { x: ax, y: ay, z: az + 1.7, X, Y, Z: bz1 - 1.9 };
  }
  CAB.I = cabMalla(cabCuerpo(true), 60); CAB.ab = cabMalla(cabCuerpo(false), 14); CAB.listo = true;
}
function cabFin() { CAB.listo = false; CAB.k = -1; CAB.I = CAB.ab = null; }
/* Cabinas a la vista, después de mover al jugador. La cabina con gente se dibuja sin vidrios */
function cabDibuja(dt) {
  if (!CAB.listo) return; if (!CAB.hecho) cabPaso(dt); CAB.hecho = false;
  const ocu = new Set(); if (CAB.k >= 0) ocu.add(CAB.k); if (NET.on) for (const e of NET.remotes.values()) if (e.cab && e.alive) ocu.add(e.cab[0]);
  let a = 0, b = 0; const lim = RQ.tier === 'ultra' ? 380 : 720;
  for (let k = 0; k < CAB_D.n; k++) {
    const c = cabDe(k, _cabA); if (Math.abs(c.x) > lim || Math.abs(c.z) > lim) continue;
    _cabM.compose(_cabV.set(c.x, c.y, c.z), _cabQ.setFromEuler(_cabE.set(0, c.ang, 0)), _cab1);
    if (ocu.has(k) && b < 14) CAB.ab.setMatrixAt(b++, _cabM); else if (a < 60) CAB.I.setMatrixAt(a++, _cabM);
  }
  CAB.I.count = a; CAB.ab.count = b; CAB.I.visible = a > 0; CAB.ab.visible = b > 0; CAB.I.instanceMatrix.needsUpdate = CAB.ab.instanceMatrix.needsUpdate = true;
}

/* ---------- Viaje ---------- */
const cabEnEst = (x, y, z) => { const e = CAB.est; return !!e && x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1 && Math.abs(y - e.y) < 1.2; };
/* Lo que haría la tecla de usar aquí: 'sube' o 'baja' (ascensor), 'entra' (cabina CAB.cer), 'sale' o 'soga' (dentro de una cabina), o nada */
function cabHay() {
  const e = PL.ent; if (!CAB.listo || !e.alive || KS.mode || PILOT.d || MECHA_P.me || playHold()) return '';
  if (CAB.k >= 0) return cabEnEst(e.pos.x, e.pos.y, e.pos.z) ? 'sale' : 'soga';
  if (!CAB.est) return '';
  if (cabEnEst(e.pos.x, e.pos.y, e.pos.z)) {
    let m = 3.4, r = -1; for (let k = 0; k < CAB_D.n; k++) { const c = cabDe(k, _cabA), d = hyp(c.x - e.pos.x, c.z - e.pos.z); if (d < m && cabEnEst(c.x, c.y + CAB_PISO, c.z)) { m = d; r = k; } }
    CAB.cer = r; if (r >= 0) return 'entra';
  }
  const A = CAB.asc; if (!A) return '';
  if (hyp(e.pos.x - A.x, e.pos.z - A.z) < 2.4 && Math.abs(e.pos.y - A.y) < 2) return 'sube';
  return hyp(e.pos.x - A.X, e.pos.z - A.Z) < 2.2 && Math.abs(e.pos.y - A.Y) < 1.2 ? 'baja' : '';
}
function cabVelo() { const v = $('cabVelo'); v.style.transition = 'none'; v.style.opacity = 1; void v.offsetWidth; v.style.transition = 'opacity .45s'; v.style.opacity = 0; }
function cabLlega(x, y, z, yaw) { const e = PL.ent; e.pos.set(x, y, z); e.vel.set(0, 0, 0); e.vy = 0; e.slideT = 0; PL.lastY = y; PL.stepOff = 0; if (yaw !== undefined) { PL.yaw = e.yaw = yaw; PL.pitch = 0; } cabVelo(); }
function cabRumbo(c) { const s = c.vz > 0 ? 1 : -1; let r = null; for (const e of CAB_D.est) { const z = e[3] + CAB.dz; if ((z - c.z) * s > 13 && (!r || Math.abs(z - c.z) < Math.abs(r[3] + CAB.dz - c.z))) r = e; } return r ? r[0] : ''; }
/* Tecla de usar; falso si aquí no hay nada del metrocable */
function cabUsa() {
  const h = cabHay(), e = PL.ent, A = CAB.asc; if (!h) return false;
  if (h === 'sube') { cabLlega(A.X, A.Y + 0.05, A.Z, 0); sfxMech('stow'); hudMsg('Estación ' + CAB.est.n + '. Acércate a una cabina para subir.', 'neutral', 3); }
  else if (h === 'baja') { cabLlega(A.x, A.y + 0.4, A.z, Math.PI); sfxMech('stow'); }
  else if (h === 'entra') { const c = cabDe(CAB.cer, _cabA); CAB.k = CAB.cer; CAB.ox = CAB.oz = 0; CAB.avT = MATCH.time; CAB.soga = false; PL.crouchToggle = false; sfxMech('stow'); hudMsg('Metrocable hacia ' + cabRumbo(c), 'neutral', 3); }
  else {
    const c = cabDe(CAB.k, _cabA); CAB.k = -1; sfxMech('pickup');
    if (h === 'sale') { const E = CAB.est; e.pos.set(E.x + Math.sign(c.x - E.x) * 1.5, E.y + 0.05, clamp(c.z, Math.max(E.z0, MAP.z0) + 1.5, Math.min(E.z1, MAP.z1) - 3.6)); e.vel.set(0, 0, 0); e.vy = 0; PL.lastY = e.pos.y; }
    else { e.pos.y -= 0.6; e.vy = -2; e.onGround = false; CAB.soga = true; }
  }
  return true;
}
/* Después del movimiento normal del jugador (updatePlayer): lo lleva la cabina, o baja frenado por la cuerda */
function cabMueve(e, dt, mx, mz) {
  if (CAB.soga) { if (e.onGround) CAB.soga = false; else e.vy = Math.max(e.vy, -CAB_VEL); }
  if (CAB.k < 0) return;
  let c = cabDe(CAB.k, _cabA);
  if (Math.abs(c.x) > MAP.x1 - 1.5 || Math.abs(c.z) > MAP.z1 - 1.5) { // borde del mapa: a la cabina que viene de vuelta
    const s = Math.sign(c.vz), z = c.z, x = c.x; let r = -1, m = 1e9;
    for (let k = 0; k < CAB_D.n; k++) { const q = cabDe(k, _cabA), d = hyp(q.x - x, q.z - z); if (Math.sign(q.vz) !== s && Math.abs(q.x) < MAP.x1 - 2 && Math.abs(q.z) < MAP.z1 - 2 && d < m) { m = d; r = k; } }
    if (r >= 0) { CAB.k = r; CAB.ox = CAB.oz = 0; c = cabDe(r, _cabA); cabVelo(); hudMsg('Cambio de cabina: de regreso, hacia ' + cabRumbo(c), 'neutral', 3); } else c = cabDe(CAB.k, _cabA);
  }
  // pasos dentro de la cabina, en su propio marco
  const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), wx = (fx * mz - fz * mx) * 1.9 * dt, wz = (fz * mz + fx * mx) * 1.9 * dt, C = Math.cos(c.ang), S = Math.sin(c.ang);
  CAB.ox = clamp(CAB.ox + wx * C - wz * S, -0.62, 0.62); CAB.oz = clamp(CAB.oz + wx * S + wz * C, -0.72, 0.72);
  cabPon(e, c, CAB.ox, CAB.oz); e.vel.set(0, 0, 0); e.vy = 0; e.onGround = true; e.slideT = 0; PL.lastY = e.pos.y;
}
function cabPon(e, c, ox, oz) { const C = Math.cos(c.ang), S = Math.sin(c.ang); e.pos.set(c.x + ox * C + oz * S, c.y + CAB_PISO, c.z - ox * S + oz * C); }
/* En línea: [cabina, x, z] de quien va montado, y su soldado puesto en esa cabina en las demás pantallas */
function cabPub(e) { return e === PL.ent && CAB.k >= 0 ? [CAB.k, Math.round(CAB.ox * 100) / 100, Math.round(CAB.oz * 100) / 100] : undefined; }
function cabNet(e, v) { const ok = Array.isArray(v) && Number.isInteger(v[0]) && v[0] >= 0 && v[0] < CAB_D.n; e.cab = ok ? [v[0], clamp(numOr(v[1]), -0.7, 0.7), clamp(numOr(v[2]), -0.8, 0.8)] : null; }
function cabRemoto(e) { if (!e.cab || !CAB.listo) return; cabPon(e, cabDe(e.cab[0], _cabA), e.cab[1], e.cab[2]); e.vel.set(0, 0, 0); }
/* Aviso bajo la mira */
function cabAviso() {
  const h = cabHay(); if (!h || (h === 'soga' && MATCH.time - CAB.avT > 6)) return '';
  const g = actGlyph('use'), t = { sube: 'Subir a la estación del metrocable', baja: 'Bajar a la calle', entra: 'Subir a la cabina', sale: 'Bajar en la estación', soga: 'Bajar por la cuerda' }[h];
  return !g ? esc(t) : inputMode() === 'pad' ? `Mantén ${g} · ${esc(t)}` : `${g} ${esc(t)}`;
}
