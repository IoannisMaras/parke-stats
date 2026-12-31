(function () {
'use strict';
const $ = s => document.querySelector(s), N = window.Native, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NAMES = { p2: 'Δίποντο μέσα', m2: 'Δίποντο έξω', p3: 'Τρίποντο μέσα', m3: 'Τρίποντο έξω', p1: 'Βολή μέσα', m1: 'Βολή έξω', or: 'Επιθετικό ριμπάουντ', dr: 'Αμυντικό ριμπάουντ', as: 'Ασίστ', st: 'Κλέψιμο', bl: 'Κόψιμο', to: 'Λάθος', pf: 'Φάουλ', fd: 'Κέρδισε φάουλ', out: 'Βγήκε αλλαγή', in: 'Μπήκε αλλαγή' };
const isTeam = t => /^[ha]\d$/.test(t);
const evName = (e, g) => !isTeam(e.type) ? NAMES[e.type] : e.type[0] === 'h' ? `${g.team} +${e.type[1]}` : `${g.opp} +${e.type[1]}`;
const COLORS = ['#c8323c', '#1f5fc4', '#f4f1e8', '#1c1f24', '#e8a21c', '#1d8a4e', '#6b3fa0', '#e5662a'], SKINS = ['#f0c6a2', '#d9a47a', '#a86e48', '#5f3b28'];
let DB = { games: [], cur: null, last: null, saver: false, picked: false };
try { const s = N ? N.load() : localStorage.getItem('parke'); if (s) DB = Object.assign(DB, JSON.parse(s)); } catch (e) { console.log('load', e); }
const save = () => { try { const s = JSON.stringify(DB); N ? N.save(s) : localStorage.setItem('parke', s); } catch (e) { toast('Δεν αποθηκεύτηκε. Έλεγξε τον χώρο της συσκευής.'); } };
const buzz = ms => { try { N ? N.vibrate(ms) : navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
let S = null, view = 'home', shown = null, G = DB.cur;

const pLabel = (q, g) => q <= 4 ? q + 'η περίοδος' : (q === 5 ? 'Παράταση' : (q - 4) + 'η παράταση');
const pShort = q => q <= 4 ? q + 'η' : 'Π' + (q - 4);
const mmss = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const played = ms => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');

function calc(ev) {
  const c = { p2: 0, m2: 0, p3: 0, m3: 0, p1: 0, m1: 0, or: 0, dr: 0, as: 0, st: 0, bl: 0, to: 0, pf: 0, fd: 0, home: 0, away: 0, pm: 0, on: true, team: false };
  for (const e of ev) {
    const t = e.type, n = +t[1];
    if (t === 'in' || t === 'out') { c.on = t === 'in'; continue; }
    if (isTeam(t)) { c.team = true; if (t[0] === 'h') { c.home += n; if (c.on) c.pm += n; } else { c.away += n; if (c.on) c.pm -= n; } continue; }
    c[t]++; if (t[0] === 'p' && n) { c.home += n; c.pm += n; }
  }
  c.pts = c.p2 * 2 + c.p3 * 3 + c.p1; c.reb = c.or + c.dr;
  c.pir = c.pts + c.reb + c.as + c.st + c.bl + c.fd - c.m2 - c.m3 - c.m1 - c.to - c.pf; return c;
}
const signed = n => n > 0 ? '+' + n : n < 0 ? '−' + -n : '0';

const neg = n => n < 0 ? '−' + -n : String(n);

// ---------- Ρολόι: μετρά με την ώρα της συσκευής, οπότε δεν χάνει αν κλείσει η οθόνη
function settle() {
  if (!G || !G.run) return; const now = Date.now(), el = Math.min(G.clock, Math.max(0, now - G.run)); G.clock -= el; if (calc(G.ev).on) G.played += el; G.run = now;
  if (G.clock <= 0) { G.run = null; buzz(500); toast('Τέλος: ' + pLabel(G.q)); save(); }
}
function toggleClock() {
  settle(); if (G.run) G.run = null; else if (G.clock <= 0) return nextPeriod(); else G.run = Date.now(); buzz(30); save(); ui();
}
function nextPeriod() { settle(); G.run = null; G.q++; G.clock = (G.q > 4 ? 5 : G.min) * 60000; save(); ui(); toast(pLabel(G.q)); }

// ---------- Καταγραφή
let seq = 0;
function rec(type, at) {
  settle(); const before = calc(G.ev), play = !isTeam(type) && type !== 'in' && type !== 'out';
  if (play && !before.on) { push('in'); toast('Ο παίκτης ήταν στον πάγκο, μπήκε ξανά στο παιχνίδι'); }
  push(type, at); const c = calc(G.ev); buzz(play ? 22 : 15); save(); ui(type);
  if (!S) return; const n = +type[1];
  if (/^[pm][123]$/.test(type)) S.play('shot', { pts: n, made: type[0] === 'p', at }); else if (type[0] === 'h') S.play('team', { pts: n }); else if (/^a\d/.test(type)) S.play('opp', { pts: n }); else S.play(type);
  if (play) {
    const mil = [10, 20, 30, 40, 50].find(m => before.pts < m && c.pts >= m), dd = k => [k.pts, k.reb, k.as, k.st, k.bl].filter(v => v >= 10).length;
    if (dd(c) > dd(before) && dd(c) >= 2) S.celebrate(dd(c) === 2 ? 'ΝΤΑΜΠΛ ΝΤΑΜΠΛ' : 'ΤΡΙΠΛ ΝΤΑΜΠΛ'); else if (mil) S.celebrate(mil + ' ΠΟΝΤΟΙ');
    if (type === 'pf' && c.pf === 4) toast('4 φάουλ, προσοχή'); if (type === 'pf' && c.pf === 5) toast('5 φάουλ, αποβάλλεται');
  }
}
function push(type, at) { G.ev.push({ id: Date.now() * 10 + (seq++ % 10), type, q: G.q, c: G.clock, x: at ? +at[0].toFixed(2) : undefined, z: at ? +at[1].toFixed(2) : undefined }); }
function removeEv(id) {
  settle(); const i = G.ev.findIndex(e => e.id === id); if (i < 0) return; const e = G.ev.splice(i, 1)[0]; save(); ui(); buzz(40); toast('Σβήστηκε: ' + evName(e, G));
  if (S) { S.act = null; S.on = calc(G.ev).on; if (S.on) { S.ball.mode = 'dribble'; if (Math.abs(S.pos[0]) > 8) S.pos = [0, 7.2]; } }
}

// ---------- Οθόνη αγώνα
const SHOTS = [['p2', '2', 'μέσα', 'ok'], ['m2', '2', 'έξω', 'no'], ['p3', '3', 'μέσα', 'ok'], ['m3', '3', 'έξω', 'no'], ['p1', '1', 'βολή μέσα', 'ok'], ['m1', '1', 'βολή έξω', 'no']];
const ACTS = [['dr', 'Αμυντικό', 'ριμπάουντ', 'good'], ['or', 'Επιθετικό', 'ριμπάουντ', 'good'], ['as', 'Ασίστ', '', 'good'], ['st', 'Κλέψιμο', '', 'good'], ['bl', 'Κόψιμο', '', 'good'], ['fd', 'Κέρδισε', 'φάουλ', 'good'], ['to', 'Λάθος', '', 'bad'], ['pf', 'Φάουλ', '', 'bad']];
$('#shots').innerHTML = SHOTS.map(([t, n, l, c]) => `<button class="key ${c}" data-t="${t}" aria-label="${NAMES[t]}"><strong>${n}</strong><span>${l}</span><em></em></button>`).join('');
$('#acts').innerHTML = ACTS.map(([t, a, b, c]) => `<button class="key ${c}" data-t="${t}" aria-label="${NAMES[t]}"><span>${a}</span>${b ? `<small>${b}</small>` : ''}<em></em></button>`).join('');
function ui(hit) {
  if (!G) return; const c = calc(G.ev);
  $('#b-home .tn').textContent = G.team; $('#b-away .tn').textContent = G.opp; $('#b-home b').textContent = c.home; $('#b-away b').textContent = c.away; clockUI();
  $('#line').innerHTML = `<span><b>${c.pts}</b> πόντ.</span><span><b>${c.reb}</b> ριμπ.</span><span><b>${c.as}</b> ασ.</span><span class="f" aria-label="${c.pf} φάουλ">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= c.pf ? 'x' : ''}"></i>`).join('')}</span>`;
  document.querySelectorAll('.key[data-t]').forEach(k => { const e = k.querySelector('em'); if (!e) return; const v = c[k.dataset.t] || ''; if (e.textContent !== String(v)) { e.textContent = v; } if (k.dataset.t === hit) { e.classList.remove('bump'); k.classList.remove('hit'); void k.offsetWidth; e.classList.add('bump'); k.classList.add('hit'); } });
  const l = G.ev[G.ev.length - 1]; $('#feed').innerHTML = l ? `<button class="${hit ? 'new' : ''}">${esc(evName(l, G))}, ${pShort(l.q)} ${mmss(l.c)}</button>` : ''; $('#t-undo').disabled = !l;
  $('#t-sub i').textContent = c.on ? 'Βγαίνει αλλαγή' : 'Μπαίνει αλλαγή';
  $('#hint').textContent = DB.picked || G.ev.length > 3 ? '' : 'Πάτα στο γήπεδο για να βάλεις το σημείο του σουτ';
}
function clockUI() { if (!G) return; const b = $('#b-clock'); b.className = G.run ? 'on' : G.clock <= 0 ? 'end' : ''; b.children[0].textContent = mmss(G.clock); b.children[1].textContent = G.clock <= 0 ? 'Επόμενη' : G.run ? pLabel(G.q) : (pShort(G.q) + ', έναρξη'); }
setInterval(() => { if (G && G.run) { settle(); if (view === 'live') clockUI(); if (Math.floor(G.clock / 1000) % 5 === 0) save(); } }, 250);

document.addEventListener('pointerdown', e => { const k = e.target.closest('.key'); if (k) k.classList.add('dn'); });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => setTimeout(() => document.querySelectorAll('.dn').forEach(k => k.classList.remove('dn')), 70));
$('#shots').onclick = $('#acts').onclick = e => { const k = e.target.closest('[data-t]'); if (k) rec(k.dataset.t); };
$('#t-undo').onclick = () => { const l = G.ev[G.ev.length - 1]; if (l) removeEv(l.id); };
$('#t-sub').onclick = () => rec(calc(G.ev).on ? 'out' : 'in');
$('#b-clock').onclick = toggleClock; $('#b-home').onclick = $('#b-away').onclick = scoreSheet; $('#feed').onclick = logSheet; $('#t-menu').onclick = menuSheet;

// Σημείο σουτ: άγγιγμα στο γήπεδο, κάτοψη, άγγιγμα στο σημείο, μέσα ή έξω
let pickAt = null;
$('#gl').addEventListener('click', e => {
  if (view !== 'live' || !S) return;
  if (!document.body.classList.contains('pick')) { S.view = 'pick'; S.mark = null; pickAt = null; S.shots = shotsOf(G); document.body.classList.add('pick'); pickUI(); return; }
  const p = S.pick(e.clientX, e.clientY); if (!p) return; pickAt = p; S.mark = p; buzz(15); pickUI();
});
const shotsOf = g => g.ev.filter(e => e.x !== undefined).map(e => ({ x: e.x, z: e.z, ok: e.type[0] === 'p' }));
function pickUI() { const n = pickAt && Court.isThree(...pickAt) ? 3 : 2; $('#pickbar').innerHTML = pickAt ? `<button class="key ok" data-k="p${n}">${n === 3 ? 'Τρίποντο' : 'Δίποντο'} μέσα</button><button class="key no" data-k="m${n}">Έξω</button><button class="key bad" data-k="x">Άκυρο</button>` : `<p>Πού έγινε το σουτ;</p><button class="key bad" data-k="x">Άκυρο</button>`; }
function endPick() { document.body.classList.remove('pick'); pickAt = null; if (S) { S.view = 'play'; S.mark = null; } }
$('#pickbar').onclick = e => { const k = e.target.closest('[data-k]'); if (!k) return; const at = pickAt, t = k.dataset.k; endPick(); if (t !== 'x') { DB.picked = true; rec(t, at); } };

// ---------- Παράθυρα
function sheet(html, on) { const s = $('#sheet'); s.hidden = false; const c = s.querySelector('.card'); c.innerHTML = html; c.scrollTop = 0; c.onclick = e => { const b = e.target.closest('[data-a]'); if (b) on(b.dataset.a, b); }; }
const closeSheet = () => { $('#sheet').hidden = true; }; $('#sheet .back').onclick = closeSheet;
function menuSheet() {
  sheet(`<h2>${esc(G.name)}, ${esc(G.team)} – ${esc(G.opp)}</h2><div class="opts"><button class="chip prim" data-a="stats">Στατιστικά</button><button class="chip" data-a="log">Φάσεις</button><button class="chip" data-a="score">Σκορ ομάδων</button><button class="chip" data-a="clock">Ρολόι και περίοδος</button><button class="chip wide" data-a="saver">Οικονομία μπαταρίας: ${DB.saver ? 'ναι' : 'όχι'}</button><button class="chip" data-a="home">Αρχική</button><button class="chip warn" data-a="end">Τέλος αγώνα</button></div>`, a => {
    if (a === 'stats') { closeSheet(); openStats(G); } if (a === 'log') logSheet(); if (a === 'score') scoreSheet(); if (a === 'clock') clockSheet();
    if (a === 'saver') { DB.saver = !DB.saver; if (S) S.saver = DB.saver; save(); menuSheet(); } if (a === 'home') { closeSheet(); go('home'); }
    if (a === 'end') ask('Τέλος αγώνα;', 'Ο αγώνας θα αποθηκευτεί στο ιστορικό.', 'Τέλος αγώνα', () => { settle(); G.run = null; G.end = Date.now(); DB.games.unshift(G); const g = G; DB.cur = G = null; save(); openStats(g); });
  });
}
function ask(t, p, yes, fn) { sheet(`<h2>${t}</h2><p style="margin-bottom:14px">${p}</p><div class="opts"><button class="chip" data-a="n">Άκυρο</button><button class="chip warn" data-a="y">${yes}</button></div>`, a => { closeSheet(); if (a === 'y') fn(); }); }
function scoreSheet() {
  const c = calc(G.ev), row = (k, n, v) => `<div class="stp"><span>${esc(n)}</span><b>${v}</b>${[1, 2, 3].map(i => `<button class="chip" data-a="${k}${i}">+${i}</button>`).join('')}</div>`;
  sheet(`<h2>Σκορ ομάδων</h2>${row('h', G.team, c.home)}${row('a', G.opp, c.away)}<p class="note">Οι πόντοι του παίκτη μπαίνουν μόνοι τους. Εδώ βάζεις των συμπαικτών και των αντιπάλων, και βγαίνει το +/−.</p><div class="opts" style="margin-top:12px"><button class="chip" data-a="u">Αναίρεση</button><button class="chip prim" data-a="x">Εντάξει</button></div>`, a => {
    if (a === 'x') return closeSheet(); if (a === 'u') { const l = G.ev[G.ev.length - 1]; if (l) removeEv(l.id); } else rec(a); scoreSheet();
  }); $('#sheet .card').style.animation = 'none'; requestAnimationFrame(() => $('#sheet .card').style.animation = '');
}
function clockSheet() {
  settle(); const adj = ms => { settle(); G.clock = Math.max(0, Math.min(G.min * 60000, G.clock + ms)); if (!G.clock) G.run = null; save(); ui(); clockSheet(); };
  sheet(`<h2>Ρολόι και περίοδος</h2><div class="stp"><span>Περίοδος</span><button class="chip" data-a="q-">−</button><b>${pShort(G.q)}</b><button class="chip" data-a="q+">+</button></div><div class="stp"><span>Λεπτά</span><button class="chip" data-a="m-">−</button><b>${mmss(G.clock)}</b><button class="chip" data-a="m+">+</button></div><div class="stp"><span>Δευτερόλεπτα</span><button class="chip" data-a="t-">−10</button><button class="chip" data-a="s-">−1</button><button class="chip" data-a="s+">+1</button><button class="chip" data-a="t+">+10</button></div><button class="chip prim" style="width:100%;margin-top:8px" data-a="x">Εντάξει</button>`, a => {
    if (a === 'x') return closeSheet(); const d = a[1] === '+' ? 1 : -1; if (a[0] === 'q') { settle(); const q = Math.max(1, G.q + d); if (q !== G.q) { G.q = q; G.run = null; G.clock = (q > 4 ? 5 : G.min) * 60000; } save(); ui(); clockSheet(); } else adj(d * { m: 60000, s: 1000, t: 10000 }[a[0]]);
  });
}
function logSheet() {
  sheet(`<h2>Φάσεις</h2>${G.ev.length ? G.ev.slice().reverse().map(e => `<div class="ev"><time>${pShort(e.q)} ${mmss(e.c)}</time><p>${esc(evName(e, G))}</p><button data-a="${e.id}">Σβήσιμο</button></div>`).join('') : '<p>Δεν έχεις γράψει καμία φάση ακόμη.</p>'}<button class="chip" style="width:100%;margin-top:12px" data-a="x">Κλείσιμο</button>`, a => { if (a === 'x') return closeSheet(); removeEv(+a); logSheet(); });
}
let toT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toT); toT = setTimeout(() => e.classList.remove('on'), 2200); }

// ---------- Στατιστικά
const pct = (a, b) => a + b ? Math.round(a / (a + b) * 100) + '%' : '–';
function openStats(g) {
  if (g === G) settle(); shown = g; const c = calc(g.ev), bar = (n, a, b) => `<span style="text-align:left">${n}</span><i><u style="width:${a + b ? a / (a + b) * 100 : 0}%"></u></i><span>${a}/${a + b}</span><span>${pct(a, b)}</span>`;
  const qs = [...new Set(g.ev.map(e => e.q))].sort((a, b) => a - b), loc = shotsOf(g), all = c.p2 + c.m2 + c.p3 + c.m3;
  $('#stats .panel').innerHTML = `<div class="top"><div><h2>${g.number ? esc(g.number) + ' ' : ''}${esc(g.name)}</h2><p>${esc(g.team)} ${c.home} – ${c.away} ${esc(g.opp)}, ${new Date(g.id).toLocaleDateString('el-GR')}</p></div><button class="chip" data-a="share">Κοινοποίηση</button><button class="chip" data-a="x">Πίσω</button></div>
  <div class="big"><div><b>${c.pts}</b><span>πόντοι</span></div><div><b>${c.reb}</b><span>ριμπάουντ</span></div><div><b>${c.as}</b><span>ασίστ</span></div><div><b>${neg(c.pir)}</b><span>αξιολόγηση</span></div></div>
  <div class="pc">${bar('Δίποντα', c.p2, c.m2)}${bar('Τρίποντα', c.p3, c.m3)}${bar('Βολές', c.p1, c.m1)}</div>
  <h3>Αναλυτικά</h3><div class="pairs">${[['Αμυντικά ριμπ.', c.dr], ['Επιθετικά ριμπ.', c.or], ['Κλεψίματα', c.st], ['Κοψίματα', c.bl], ['Λάθη', c.to], ['Φάουλ', c.pf], ['Κέρδισε φάουλ', c.fd], ['Χρόνος', played(g.played)], ['+/−', c.team ? signed(c.pm) : '–'], ['Σύνολο σουτ', pct(c.p2 + c.p3, c.m2 + c.m3)]].map(([a, b]) => `<p>${a}<b>${b}</b></p>`).join('')}</div>
  ${qs.length ? `<h3>Ανά περίοδο</h3><table><tr><th></th><th>Πόντ.</th><th>Σουτ</th><th>Βολές</th><th>Ριμπ.</th><th>Ασ.</th><th>Αξιολ.</th></tr>${qs.map(q => { const k = calc(g.ev.filter(e => e.q === q)); return `<tr><td>${pShort(q)}</td><td>${k.pts}</td><td>${k.p2 + k.p3}/${k.p2 + k.p3 + k.m2 + k.m3}</td><td>${k.p1}/${k.p1 + k.m1}</td><td>${k.reb}</td><td>${k.as}</td><td>${neg(k.pir)}</td></tr>`; }).join('')}</table>` : ''}
  <p class="note">Στο γήπεδο φαίνονται ${loc.length} από ${all} σουτ, όσα έβαλες με σημείο. Κύκλος: μέσα. Χ: έξω.</p>
  <p class="note">Αξιολόγηση: πόντοι, ριμπάουντ, ασίστ, κλεψίματα, κοψίματα και κερδισμένα φάουλ, μείον άστοχα σουτ και βολές, λάθη και φάουλ. Δεν μετρά τα κοψίματα που δέχτηκε, άρα μπορεί να διαφέρει λίγο από την επίσημη.</p>
  ${g.end ? '<button class="chip warn" style="margin-top:14px" data-a="del">Διαγραφή αγώνα</button>' : ''}`;
  $('#stats .panel').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'x') go(g === G ? 'live' : 'home'); if (a === 'share') share(g); if (a === 'del') ask('Διαγραφή αγώνα;', 'Τα στατιστικά του δεν επανέρχονται.', 'Διαγραφή', () => { DB.games = DB.games.filter(x => x !== g); save(); go('home'); }); };
  go('stats'); $('#stats .panel').scrollTop = 0; if (S) S.shots = loc;
}
function share(g) {
  const c = calc(g.ev), t = `${g.name}${g.number ? ' #' + g.number : ''}\n${g.team} ${c.home} – ${c.away} ${g.opp}\n\nΠόντοι: ${c.pts}\nΔίποντα: ${c.p2}/${c.p2 + c.m2}\nΤρίποντα: ${c.p3}/${c.p3 + c.m3}\nΒολές: ${c.p1}/${c.p1 + c.m1}\nΡιμπάουντ: ${c.reb} (${c.dr} αμ., ${c.or} επ.)\nΑσίστ: ${c.as}\nΚλεψίματα: ${c.st}\nΚοψίματα: ${c.bl}\nΛάθη: ${c.to}\nΦάουλ: ${c.pf} (κέρδισε ${c.fd})\nΧρόνος: ${played(g.played)}\nΑξιολόγηση: ${neg(c.pir)}`;
  if (N) N.share(t); else if (navigator.share) navigator.share({ text: t }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('Αντιγράφηκε'));
}

// ---------- Αρχική
const F = Object.assign({ name: '', number: '', team: '', opp: '', color: COLORS[0], skin: SKINS[1], hair: 'short', min: 10 }, DB.last || {}); if (!DB.cur) F.opp = '';
const looks = () => { if (S) S.setLook({ name: F.name, number: F.number, team: F.team, color: F.color, skin: F.skin, hair: F.hair }); };
for (const k of ['name', 'number', 'team', 'opp']) { const i = $('#f-' + k); i.value = F[k]; i.oninput = () => { F[k] = k === 'number' ? (i.value = i.value.replace(/\D/g, '')) : i.value; looks(); }; }
function choice(id, key, items) { const el = $(id), dr = () => { el.innerHTML = items.map(([v, l]) => l ? `<button type="button" class="${F[key] === v ? 'x' : ''}" data-v="${v}">${l}</button>` : `<button type="button" aria-label="${key === 'color' ? 'Χρώμα φανέλας' : 'Χρώμα δέρματος'} ${v}" class="${F[key] === v ? 'x' : ''}" data-v="${v}" style="background-color:${v}"></button>`).join(''); }; el.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; F[key] = key === 'min' ? +b.dataset.v : b.dataset.v; dr(); looks(); }; dr(); }
choice('#f-color', 'color', COLORS.map(c => [c])); choice('#f-skin', 'skin', SKINS.map(c => [c])); choice('#f-hair', 'hair', [['short', 'Κοντά'], ['tail', 'Αλογοουρά'], ['none', 'Ξυρισμένα']]); choice('#f-min', 'min', [[8, '8'], [10, '10'], [12, '12']]);
$('#setup').onsubmit = e => {
  e.preventDefault(); document.activeElement && document.activeElement.blur();
  const start = () => { G = DB.cur = { id: Date.now(), name: F.name.trim() || 'Παίκτης', number: F.number, team: F.team.trim() || 'Ομάδα', opp: F.opp.trim() || 'Αντίπαλος', color: F.color, skin: F.skin, hair: F.hair, min: F.min, q: 1, clock: F.min * 60000, run: null, played: 0, ev: [] }; DB.last = Object.assign({}, F); save(); go('live'); };
  if (DB.cur) ask('Υπάρχει αγώνας σε εξέλιξη', 'Θα αποθηκευτεί στο ιστορικό και θα ξεκινήσει καινούριος.', 'Νέος αγώνας', () => { settle(); G.run = null; G.end = Date.now(); DB.games.unshift(G); start(); }); else start();
};
function homeUI() {
  $('#resume').innerHTML = DB.cur ? `<button class="go alt">Συνέχεια: ${esc(DB.cur.team)} – ${esc(DB.cur.opp)}</button>` : ''; if (DB.cur) $('#resume button').onclick = () => go('live');
  const L = DB.games, by = {}; L.forEach(g => (by[g.name] = by[g.name] || []).push(calc(g.ev))); const av = (a, k) => (a.reduce((s, c) => s + c[k], 0) / a.length).toFixed(1).replace('.', ',');
  $('#past').innerHTML = L.length ? `<h3>Μέσοι όροι</h3><table><tr><th></th><th>Αγ.</th><th>Πόντ.</th><th>Ριμπ.</th><th>Ασ.</th><th>Αξιολ.</th></tr>${Object.entries(by).map(([n, a]) => `<tr><td>${esc(n)}</td><td>${a.length}</td><td>${av(a, 'pts')}</td><td>${av(a, 'reb')}</td><td>${av(a, 'as')}</td><td>${av(a, 'pir')}</td></tr>`).join('')}</table><h3>Προηγούμενοι αγώνες</h3>${L.map((g, i) => { const c = calc(g.ev); return `<button class="game" data-i="${i}"><b>${c.pts}</b><div><p>${esc(g.name)}, ${esc(g.team)} – ${esc(g.opp)}</p><small>${new Date(g.id).toLocaleDateString('el-GR')}, ${c.reb} ριμπ., ${c.as} ασ.</small></div></button>`; }).join('')}` : '';
  $('#past').onclick = e => { const b = e.target.closest('[data-i]'); if (b) openStats(DB.games[+b.dataset.i]); };
}
function go(v) {
  view = v; document.body.dataset.view = v; endPick(); closeSheet(); if (v === 'home') homeUI(); if (v === 'live') ui();
  if (S) { S.act = null; S.view = { home: 'home', live: 'play', stats: 'chart' }[v]; S.camSnap = v !== 'live'; if (v === 'live') { S.setLook(G); S.on = calc(G.ev).on; S.pos = S.on ? [0, 7.2] : [8.9, 5.2]; S.ball.mode = 'dribble'; S.cam.p = [5, 5, 12]; } if (v === 'home') { looks(); S.on = true; S.pos = [0, 7.6]; } S.lastAct = S.time; }
}
window.onBack = () => { if (!$('#sheet').hidden) return closeSheet(), true; if (document.body.classList.contains('pick')) return endPick(), true; if (view === 'stats') return go(shown === G && G ? 'live' : 'home'), true; if (view === 'live') return go('home'), true; return false; };
window.setInsets = (l, t, r, b) => { const s = document.documentElement.style; s.setProperty('--l', l + 'px'); s.setProperty('--t', t + 'px'); s.setProperty('--r', r + 'px'); s.setProperty('--b', b + 'px'); if (S) S.camSnap = true; };
document.addEventListener('visibilitychange', () => { settle(); save(); if (view === 'live') ui(); });

Promise.all([500, 700, 900].map(w => document.fonts.load(w + ' 20px "Fira Sans"', 'Αα1'))).catch(() => {}).then(() => {
  try { S = new Scene3D($('#gl'), $('#focus')); S.saver = DB.saver; window.S3 = S; } catch (e) { console.log('3D', e); toast('Η συσκευή δεν υποστηρίζει 3D. Η καταγραφή δουλεύει κανονικά.'); }
  go(DB.cur && DB.cur.run ? 'live' : 'home');
});
})();
