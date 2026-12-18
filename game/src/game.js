import { CARDS, CARD_BY_ID } from "./cards.js";
import audio from "./audio.js";
import { el, cardEl, creatureEl, cardBackEl, manaEl, floatNum } from "./render.js";

const $ = (id) => document.getElementById(id), HB = 7, BB = 5, MB = 8, KEY = "lanternfall-record";
let you, opp, T = "you", over = false, pend = null, st = { tu: 0, dmg: 0, cd: 0 }, logS = [];

const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sfx = (n) => audio[n] && audio[n]();
const kw = (c, k) => c && c.keywords && c.keywords.includes(k);
const alv = (u) => u && u.hp > 0;
const rdy = (u) => alv(u) && u.ready && !u.sleepy && !u.att;
const S = (s) => (s === "you" ? you : opp);
const gd = (s) => S(s).board.filter((u) => alv(u) && kw(u.card, "guard"));
const side = () => ({ life: 20, max: 20, mana: 0, mx: 0, deck: shuf(CARDS), hand: [], board: [] });
const log = (t, o) => { logS.push({ text: t, opp: o }); logS.length > 4 && logS.shift(); };
const draw = (s, n = 1) => { const p = S(s); for (let k = 0; k < n; k++) if (p.hand.length < HB && p.deck.length) p.hand.push(p.deck.pop()); s === "you" && sfx("draw"); };
const rec = () => { try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && typeof r.w === "number") return r; } catch (e) {} return { w: 0, l: 0 }; };
const saveRec = (r) => { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) {} };
const renderRec = () => { const r = rec(); $("record-wins").textContent = r.w; $("record-losses").textContent = r.l; };
const playable = (i) => { const c = you.hand[i]; if (!c || you.mana < c.cost) return false; if (c.type === "creature") return you.board.length < BB; if (c.target === "friendly") return you.board.some(alv); return true; };

function renderHand() {
  const f = document.createDocumentFragment(), o = document.createDocumentFragment();
  you.hand.forEach((c, i) => f.append(cardEl(c, { playable: T === "you" && !over ? playable(i) : undefined, selected: !!(pend && pend.k === "play" && pend.i === i), onClick: () => hc(i) })));
  for (let i = 0; i < opp.hand.length; i++) o.append(cardBackEl());
  $("player-hand").replaceChildren(f); $("opp-hand").replaceChildren(o);
}
const renderLog = () => $("combat-log").replaceChildren(...logS.map((l, i) => el("div", "log-line" + (l.opp ? " log-opp" : "") + (i === logS.length - 1 ? " latest" : ""), l.text)));
const banner = (t, e) => { const b = $("turn-banner"); b.textContent = t; b.classList.toggle("enemy", !!e); };
const slam = (t, e) => { const n = el("div", "slam-banner" + (e ? " enemy" : ""), t); $("banner-layer").append(n); setTimeout(() => n.remove(), 1100); };

function tgt(sd, ui) {
  if (!pend) return false;
  if (pend.k === "atk") { if (sd !== "opp") return false; const g = gd("opp"); return g.length ? alv(opp.board[ui]) && kw(opp.board[ui].card, "guard") : alv(opp.board[ui]); }
  const c = you.hand[pend.i]; if (!c || c.type !== "spell") return false;
  if (c.target === "enemy") return sd === "opp" && alv(opp.board[ui]);
  if (c.target === "friendly") return sd === "you" && alv(you.board[ui]);
  return false;
}
function ptgt(sd) {
  if (!pend) return false;
  if (pend.k === "atk") return sd === "opp" && !gd("opp").length;
  const c = you.hand[pend.i]; if (!c || c.type !== "spell") return false;
  if (c.target === "enemy") return sd === "opp";
  if (c.target === "hero") return sd === "you";
  return false;
}
const setP = (n, on) => n.classList.toggle("targetable", !!on);

function renderBoard(sd) {
  const node = $(sd === "you" ? "player-board" : "opp-board"), f = document.createDocumentFragment();
  for (let i = 0; i < BB; i++) {
    const u = S(sd).board[i];
    f.append(u ? creatureEl(u, { enemy: sd === "opp", selected: !!(pend && pend.k === "atk" && sd === "you" && pend.i === i), targetable: tgt(sd, i), onClick: () => bc(sd, i) }) : creatureEl(null, { targetable: tgt(sd, i), onClick: () => bc(sd, i) }));
  }
  node.replaceChildren(f);
}
function renderAll() {
  $("opp-life").textContent = opp.life; $("player-life").textContent = you.life;
  $("opp-deck").textContent = opp.deck.length; $("player-deck").textContent = you.deck.length; $("opp-hand-count").textContent = opp.hand.length;
  manaEl("opp-mana", { cur: opp.mana, max: opp.mx }); manaEl("player-mana", { cur: you.mana, max: you.mx });
  renderHand(); renderBoard("opp"); renderBoard("you"); renderLog();
  banner(T === "you" ? "Your turn" : "Keeper's turn", T === "opp");
  $("end-turn-btn").disabled = T !== "you" || over;
  setP($("opp-portrait"), ptgt("opp")); setP($("player-portrait"), ptgt("you"));
}

function hc(i) {
  const c = you.hand[i]; if (!c || over || T !== "you") return;
  if (pend && pend.k === "play" && pend.i === i) { if (c.type === "spell" && (c.target === "none" || c.target === "hero")) { cast(i, { side: "you", ui: -1 }); return; } pend = null; renderAll(); return; }
  if (!playable(i)) return;
  if (c.type === "creature") { pc(i); return; }
  pend = { k: "play", i }; sfx("draw"); renderAll();
}
function pc(i) {
  const c = you.hand[i]; if (!c || you.mana < c.cost || you.board.length >= BB) return;
  you.mana -= c.cost; you.hand.splice(i, 1);
  you.board.push({ card: c, atk: c.attack, hp: c.health, mh: c.health, ready: kw(c, "swift"), sleepy: !kw(c, "swift"), att: false });
  st.cd++; sfx("play"); log("You play " + c.name); pend = null; renderAll();
}
function cast(i, t) {
  const c = you.hand[i]; if (!c || you.mana < c.cost) return;
  you.mana -= c.cost; you.hand.splice(i, 1); st.cd++; sfx("play");
  const a = c.amount || 0;
  if (c.spell === "damage") { sfx("hit"); if (t.ui < 0) { opp.life -= a; st.dmg += a; floatNum("float-layer", "-" + a, "dmg", 68, 22); log("You blast the Keeper for " + a); } else { const u = opp.board[t.ui]; u.hp -= a; st.dmg += a; u.hp <= 0 && opp.board.splice(t.ui, 1); floatNum("float-layer", "-" + a, "dmg", 50, 30); log("You cast " + c.name); } }
  else if (c.spell === "heal") { you.life = Math.min(you.max, you.life + a); sfx("heal"); floatNum("float-layer", "+" + a, "heal", 32, 66); log("You heal " + a); }
  else if (c.spell === "draw") { draw("you", a); log("You draw " + a); }
  else if (c.spell === "buff") { const u = you.board[t.ui]; if (u) { u.atk += c.bonusAttack || 0; u.mh += c.bonusHealth || 0; u.hp += c.bonusHealth || 0; floatNum("float-layer", "buff", "buff", 50, 50); log("You buff " + u.card.name); } }
  pend = null; renderAll(); chk();
}
function tc(sd, ui) {
  if (!pend) return;
  if (pend.k === "atk") { sd === "opp" && atk("you", pend.i, ui); return; }
  const c = you.hand[pend.i]; if (!c || c.type !== "spell") return;
  if (c.target === "enemy" && sd === "opp") cast(pend.i, { side: sd, ui });
  else if (c.target === "friendly" && sd === "you" && ui >= 0) cast(pend.i, { side: sd, ui });
  else if (c.target === "hero" && sd === "you" && ui < 0) cast(pend.i, { side: sd, ui });
}
function bc(sd, ui) {
  if (over) return;
  if (pend && pend.k === "play") { tc(sd, ui); return; }
  if (sd === "opp") { tc("opp", ui); return; }
  const u = you.board[ui];
  if (pend && pend.k === "atk") { if (pend.i === ui) { pend = null; renderAll(); return; } u && rdy(u) && (pend = { k: "atk", i: ui }, renderAll()); return; }
  if (u && rdy(u)) { pend = { k: "atk", i: ui }; renderAll(); }
}
function atk(sd, ui, ti) {
  const me = S(sd), foe = S(sd === "you" ? "opp" : "you"), u = me.board[ui];
  if (!u || !rdy(u)) return;
  const g = gd(sd === "you" ? "opp" : "you");
  if (g.length && !(ti >= 0 && foe.board[ti] && kw(foe.board[ti].card, "guard"))) return;
  u.att = true; const d = u.atk; sfx("hit");
  const who = sd === "you" ? "You" : "Keeper";
  if (ti < 0) { foe.life -= d; sd === "you" && (st.dmg += d); log(who + "'s " + u.card.name + " hits hero for " + d, sd === "opp"); floatNum("float-layer", "-" + d, "dmg", sd === "you" ? 68 : 32, sd === "you" ? 22 : 66); }
  else { const t = foe.board[ti]; t.hp -= d; u.hp -= t.atk; sd === "you" && (st.dmg += d); kw(u.card, "drain") && (me.life = Math.min(me.max, me.life + d), floatNum("float-layer", "+" + d, "heal", sd === "you" ? 30 : 70, 50)); log(who + "'s " + u.card.name + " hits " + t.card.name, sd === "opp"); floatNum("float-layer", "-" + d, "dmg", 50, 50); }
  me.board = me.board.filter(alv); foe.board = foe.board.filter(alv);
  pend = null; renderAll(); chk();
}
function endTurn() { if (T !== "you" || over) return; pend = null; begin("opp"); }
function begin(sd) {
  T = sd; const p = S(sd);
  p.mx = Math.min(p.mx + 1, MB); p.mana = p.mx;
  p.board.forEach((u) => { u.ready = true; u.sleepy = false; u.att = false; });
  draw(sd); sd === "you" && st.tu++;
  slam(sd === "you" ? "Your Turn" : "Keeper's Turn", sd === "opp"); renderAll();
  sd === "opp" && ai();
}
function ai() {
  const steps = [];
  opp.hand.filter((c) => c.type === "creature").sort((a, b) => b.cost - a.cost).forEach((c) => steps.push(() => aip(c.id)));
  opp.hand.filter((c) => c.type === "spell").forEach((c) => steps.push(() => ais(c.id)));
  opp.board.forEach((u, i) => rdy(u) && steps.push(() => aia(i)));
  let i = 0;
  (function step() { if (over) return; if (i < steps.length) { steps[i++](); renderAll(); setTimeout(step, 650); } else begin("you"); })();
}
function aip(id) {
  const i = opp.hand.findIndex((c) => c.id === id); if (i < 0) return; const c = opp.hand[i];
  if (opp.mana < c.cost || opp.board.length >= BB) return;
  opp.mana -= c.cost; opp.hand.splice(i, 1);
  opp.board.push({ card: c, atk: c.attack, hp: c.health, mh: c.health, ready: kw(c, "swift"), sleepy: !kw(c, "swift"), att: false });
  sfx("play"); log("Keeper plays " + c.name, true);
}
function ais(id) {
  const i = opp.hand.findIndex((c) => c.id === id); if (i < 0) return; const c = opp.hand[i]; if (opp.mana < c.cost) return;
  const sp = () => { opp.mana -= c.cost; opp.hand.splice(i, 1); sfx("play"); };
  if (c.spell === "damage") { const t = you.board.findIndex(alv); sp(); sfx("hit"); if (t >= 0) { you.board[t].hp -= c.amount; you.board[t].hp <= 0 && you.board.splice(t, 1); } else you.life -= c.amount; log("Keeper casts " + c.name, true); }
  else if (c.spell === "heal" && opp.life < opp.max - 3) { sp(); opp.life = Math.min(opp.max, opp.life + c.amount); sfx("heal"); log("Keeper casts " + c.name, true); }
  else if (c.spell === "buff") { const t = opp.board.findIndex(alv); if (t < 0) return; sp(); const u = opp.board[t]; u.atk += c.bonusAttack || 0; u.mh += c.bonusHealth || 0; u.hp += c.bonusHealth || 0; log("Keeper casts " + c.name, true); }
  else if (c.spell === "draw") { sp(); draw("opp", c.amount); log("Keeper casts " + c.name, true); }
}
function aia(i) { const u = opp.board[i]; if (!u || !rdy(u)) return; const g = gd("you"); atk("opp", i, g.length ? you.board.indexOf(g[0]) : -1); }
function chk() { if (!over) { opp.life <= 0 ? end(true) : you.life <= 0 && end(false); } }
function end(win) {
  over = true; pend = null; sfx(win ? "win" : "lose");
  const r = rec(); win ? r.w++ : r.l++; saveRec(r); renderRec();
  const p = $("result-panel"); p.hidden = false; p.classList.toggle("lose", !win);
  $("result-eyebrow").textContent = win ? "The lantern holds" : "The lantern goes dark";
  $("result-title").textContent = win ? "Victory" : "Defeat";
  $("result-flavour").textContent = win ? "You snuffed the Keeper's lantern." : "Your lantern gutters out.";
  const s = $("result-stats"); s.replaceChildren();
  [["Turns", st.tu], ["Damage dealt", st.dmg], ["Cards played", st.cd]].forEach(([k, v]) => { const d = el("div"); d.append(el("dt", "", k), el("dd", "", v)); s.append(d); });
  renderAll();
}
function start() {
  you = side(); opp = side(); T = "you"; over = false; pend = null; st = { tu: 0, dmg: 0, cd: 0 }; logS = [];
  draw("you", 3); draw("opp", 3);
  $("result-panel").hidden = true; $("title-screen").hidden = true; $("table").hidden = false;
  sfx("unlock"); begin("you");
}
const mk = (id, hp, r) => { const c = CARD_BY_ID[id]; return { card: c, atk: c.attack, hp, mh: c.health, ready: r, sleepy: !r, att: !r }; };
const shotHand = () => ["cinder-imp", "cinder-bolt", "brine-ward", "tidal-insight", "falling-star"].map((id) => CARD_BY_ID[id]);
function shot(shot) {
  if (shot === "title") { $("table").hidden = true; $("title-screen").hidden = false; return; }
  document.body.classList.add("shot-mode");
  $("title-screen").hidden = true; $("table").hidden = false;
  you = { life: 16, max: 20, mana: 5, mx: 5, deck: { length: 12 }, hand: shotHand(), board: [mk("lampwick-guard", 2, true), mk("kiln-hound", 2, true), mk("stormglass-oracle", 3, true)] };
  opp = { life: 13, max: 20, mana: 6, mx: 6, deck: { length: 9 }, hand: [0, 0, 0, 0], board: [mk("thorn-sprout", 2, true), mk("briar-stalker", 1, true), mk("hearthgrove-bear", 4, true)] };
  T = "you"; over = false; pend = null; st = { tu: 6, dmg: 14, cd: 7 };
  logS = [{ text: "You play Cinder Imp" }, { text: "Keeper plays Brine Warden", opp: true }, { text: "Your Kiln Hound hits the Keeper" }, { text: "Keeper casts Falling Star", opp: true }];
  renderAll();
  if (shot === "win" || shot === "lose") { over = true; end(shot === "win"); renderAll(); }
}
function mute() { const m = audio.toggleMute ? audio.toggleMute() : false; $("mute-btn").textContent = m ? "Sound Off" : "Sound On"; }
function key(e) {
  if (e.key === "m" || e.key === "M") { mute(); return; }
  if (over) return;
  if (e.key === " ") { e.preventDefault(); endTurn(); return; }
  if (e.key === "Escape") { pend = null; renderAll(); return; }
  const n = parseInt(e.key, 10); n >= 1 && n <= 7 && hc(n - 1);
}
$("start-btn").addEventListener("click", start);
$("play-again-btn").addEventListener("click", start);
$("end-turn-btn").addEventListener("click", endTurn);
$("mute-btn").addEventListener("click", mute);
$("opp-portrait").addEventListener("click", () => tc("opp", -1));
$("player-portrait").addEventListener("click", () => tc("you", -1));
document.addEventListener("keydown", key);
renderRec();
const q = new URLSearchParams(location.search).get("shot");
q ? shot(q) : (($("table").hidden = true), ($("title-screen").hidden = false));
