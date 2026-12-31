/* ==========================================================================
   PARTIDA COMÚN: TODO EL QUE ENTRA CAE EN LA MISMA PARTIDA
   Al abrir el juego se pide un usuario (#comun) y con «Entrar» el servidor (servidor.py, GET /relevo/comun) dice a qué sala ir: la misma
   para todos; otra solo cuando se llena (NET_MAX). El primero que llega la aloja y la lanza enseguida con máquinas; los demás entran a la
   partida en curso, cada uno al equipo con menos gente (netHostMsg), y ocupan el puesto de una máquina (netRebalanceBots).
   Al terminar una partida empieza otra sola, con los equipos parejos (comTick). Si quien la aloja se va, se duerme su celular o se cae,
   el servidor elige a otro que esté jugando y le pasa la partida (netTakeOver); si nadie puede, todos vuelven a entrar solos.
   ========================================================================== */
const COM = { on: false, busy: false, tries: 0, timer: 0, apto: -1, fin: 0 };
const COM_CFG = { map: 's99cc', mode: 'tdm', bots: 1, diff: 1, limit: 75, time: 10 };

function comUrl() { const u = netrUrl(); return u ? u.replace(/^ws/, 'http') + '/comun' : ''; }
/* Usuario: 3 a 16 caracteres, sin palabras vetadas (netClean devuelve entonces «Soldado») */
function comNombre(t) {
  const n = String(t || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  return n.length < 3 ? { err: 'Escribe un usuario de al menos 3 letras.' } : filtreNom(n) ? { err: 'Ese usuario no se puede usar. Prueba con otro.' } : { n };
}
/* Anfitrión: dos jugadores no llevan el mismo usuario (Juan, Juan 2, Juan 3) */
function comUnico(n, id) {
  const hay = new Set([...NET.players.values()].filter((p) => p.id !== id).map((p) => p.n.toLowerCase()));
  let r = n; for (let i = 2; hay.has(r.toLowerCase()); i++) r = n.slice(0, 16 - String(i).length - 1).trim() + ' ' + i;
  return r;
}
/* Anfitrión: equipo de quien llega, el que tenga menos gente; empatados, el que va perdiendo */
function comEquipo() {
  const c = netTeamCounts();
  if (c[0] !== c[1]) return c[1] < c[0] ? 1 : 0;
  return NET.on && MATCH.score[1] < MATCH.score[0] ? 1 : 0;
}
/* Anfitrión, entre partidas: si la gente que se fue dejó los equipos disparejos, pasa al otro lado a los últimos que llegaron */
function comPareja() {
  for (;;) {
    const c = netTeamCounts(), g = c[0] > c[1] ? 0 : 1; if (c[g] - c[1 - g] < 2) return;
    const l = [...NET.players.values()].filter((p) => p.t === g); l[l.length - 1].t = 1 - g;
  }
}

/* ---------- Ventana del usuario ---------- */
function comAbre(msg) {
  if (!comUrl()) { uiGo('play'); return; }
  if (netInLobby()) { uiGo('multi'); return; }
  const el = $('comun'); el.classList.remove('hidden', 'va'); $('comErr').textContent = msg || '';
  $('comName').value = NET.nick || $('netName').value || ''; $('comGo').disabled = false; comGente();
  if (!TOUCH.on) ($('comName').value ? $('comGo') : $('comName')).focus({ preventScroll: true });
}
function comCierra() { $('comun').classList.add('hidden'); }
function comEspera(t) { $('comun').classList.remove('hidden'); $('comun').classList.add('va'); $('comVa').textContent = t; }
async function comGente() {
  try {
    const d = await (await fetch(comUrl().replace(/comun$/, 'estado'), { cache: 'no-store' })).json(), n = d.jugadores | 0;
    $('comN').textContent = n > 1 ? `${n} personas jugando ahora` : n ? 'Hay 1 persona jugando ahora' : 'Nadie en la partida todavía. Empiezas contra máquinas y los demás van entrando.';
  } catch (e) { $('comN').textContent = ''; }
}
function comEnvia() {
  const r = comNombre($('comName').value);
  if (r.err) { $('comErr').textContent = r.err; if (!TOUCH.on) $('comName').focus(); return; }
  $('comErr').textContent = ''; $('netName').value = r.n; netNick(); $('comName').blur(); sfxUi('go');
  enterGameFullscreen(); // dentro del toque del jugador, el navegador lo permite
  COM.on = true; COM.tries = 0; comEntra();
}

/* ---------- Entrar ---------- */
function comLuego(ms) { clearTimeout(COM.timer); COM.timer = setTimeout(comEntra, ms); }
async function comEntra() {
  COM.timer = 0;
  if (!COM.on || COM.busy || NET.role !== 'off' || MATCH.state !== 'menu') return;
  if (document.hidden) return; // celular guardado: entra al volver (visibilitychange)
  COM.busy = true; comEspera('Entrando a la partida...');
  let r = null;
  try { const q = await fetch(comUrl(), { cache: 'no-store' }); if (q.ok) r = await q.json(); } catch (e) { r = null; }
  COM.busy = false;
  if (!COM.on || NET.role !== 'off' || MATCH.state !== 'menu') return;
  if (r && r.rol === 'host') {
    netHost({ comun: true, srv: true, quick: true, code: r.cod, key: r.key, cfg: COM_CFG }); NET.comun = NET.role === 'host';
  } else if (r && r.rol === 'guest') {
    netJoinLobby(r.cod); if (NET.role === 'client') { NET.comun = true; NET.srv = true; NET.quickJoin = true; }
  } else { // abriéndose, cambiando de anfitrión, o sin red
    if (++COM.tries > 40) { comSale(); comAbre('No se pudo entrar. Revisa tu internet e intenta de nuevo.'); return; }
    comLuego(r ? 700 : 2000);
  }
}
/* Deja la partida común del todo (vuelve al menú); el servidor la pasa a otro si yo la alojaba */
function comSale() { COM.on = false; COM.tries = 0; clearTimeout(COM.timer); comCierra(); if (NET.comun) netReset(); }
/* La sala se cerró sin que yo lo pidiera (netReset): se vuelve a entrar, repartiendo los intentos para no llegar todos a la vez */
function comPerdida() {
  if (!COM.on) return;
  if (++COM.tries > 40) { COM.on = false; if (MATCH.state === 'menu') comAbre('No se pudo entrar. Revisa tu internet e intenta de nuevo.'); return; }
  comLuego(400 + Math.random() * 900);
}

/* ---------- Cada segundo ---------- */
/* ¿Podría yo seguir la partida si el anfitrión se va? 0 no, 1 celular, 3 computador */
function comApto() {
  const viva = NET.on && !MATCH.fin && ['playing', 'paused', 'killcam'].includes(MATCH.state);
  return !viva || document.hidden ? 0 : TOUCH.on ? 1 : 3;
}
function comTick() {
  if (!COM.on) return;
  if (NET.role === 'off') { if (!COM.busy && MATCH.state === 'menu' && !COM.timer) comLuego(800); return; }
  if (!NET.comun) return;
  if (NET.on) { COM.tries = 0; }
  if (NET.role === 'client') {
    const a = comApto(), c = NET.hostConn;
    if (c && c.ctl && c.open && (a !== COM.apto || c !== COM.conn)) { COM.apto = a; COM.conn = c; c.ctl('apto' + NETR_SEP + a); }
    if (NET.joined && !NET.on && !UI.flow && !UI.busy && MATCH.state === 'menu') netJoinRunning(); // orden de salida perdida
    return;
  }
  if (NET.relay) NET.relay.ctl('vivo');
  if (MATCH.state === 'ended' && END.t > 0 && document.hidden) toMenu(); // pestaña de fondo: el contador de los resultados no corre
  if (NET.phase === 'lobby' && NET.joined && !NET.quick && !NET.on && MATCH.state === 'menu' && !UI.flow && !UI.busy) { comPareja(); netLaunch(); }
}
/* Celular que se va a segundo plano: ya no puede alojar, pasa la partida a otro si lo hay */
function comVista() {
  if (!COM.on) return;
  if (document.hidden) { if (NET.comun && NET.role === 'host' && TOUCH.on && NET.relay) NET.relay.ctl('cede'); }
  else if (NET.role === 'off') comLuego(300);
  comTick();
}
function comInit() {
  $('comGo').addEventListener('click', comEnvia);
  $('comName').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); comEnvia(); } });
  $('comOtro').addEventListener('click', () => { comSale(); if (MATCH.state === 'menu') uiGo('play'); });
  $('comMenu').addEventListener('click', () => { comSale(); });
  $('comNo').addEventListener('click', () => { comSale(); if (MATCH.state === 'menu') uiOpen('main'); });
  document.addEventListener('visibilitychange', comVista);
  setInterval(comTick, 1000);
}
