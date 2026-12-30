import * as R from "./rules";
// 綾小路清隆和「　」的思考核心。規則和 rules.ts 完全相同（test/ai.test.ts 逐步比對），只是把棋子壓成整數，才能算得夠深。
// 一枚棋子：kind 0-2｜color 3｜role 4-8｜morale 9-11｜moved 12｜吃過子 13｜dash 14-15
// 一步棋：from 0-5｜to 6-11｜被吃的格子加 1 12-18｜升變 19-21｜特殊 22-24｜王令 25-28

const P = 1, N = 2, B = 3, Q = 5, K = 6, KIND = "-PNBRQK", SPECIAL = ["", "double", "dash", "ep", "castle"];
const DOUBLE = 1, DASH = 2, EP = 3, CASTLE = 4;
const RID: Record<string, number> = {}, BASE = new Int8Array(32), COMMON = new Int8Array(8);
R.ROLES.forEach((r, i) => { RID[r.id] = i + 1; BASE[i + 1] = r.base; });
for (let k = 1; k <= 6; k++) COMMON[k] = RID[R.COMMON[KIND[k] as R.Kind]];
const { recruit, charger, coward, martyr, veteran, ambitious, loner, oathkeeper, madhorse, scholar, chaplain, zealot, gatekeeper, sieger, ironwall, strategist, avenger } = RID;
const M1 = 1 << 9, MORALE = 7 << 9, MOVED = 1 << 12, KILLED = 1 << 13, TOP = R.MAX_MORALE;
const moraleOf = (p: number) => (p >> 9) & 7, roleOf = (p: number) => (p >> 4) & 31;
const shift = (p: number, d: number) => { const m = moraleOf(p) + d; return (p & ~MORALE) | ((m < 0 ? 0 : m > TOP ? TOP : m) * M1); };

// 事先算好每一格能走到哪裡
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const RAY: number[][][] = [], HOP: number[][] = [], STEP: number[][] = [], NEAR: number[][] = [], LINE = new Uint8Array(4096), DIST = new Uint8Array(4096);
for (let q = 0; q < 64; q++) {
  const x = q & 7, y = q >> 3, at = (a: number, b: number) => (a >= 0 && a < 8 && b >= 0 && b < 8 ? b * 8 + a : -1);
  RAY[q] = DIRS.map(([a, b]) => { const l: number[] = []; for (let i = 1, t; (t = at(x + a * i, y + b * i)) >= 0; i++) { l.push(t); LINE[q * 64 + t] = 1; } return l; });
  HOP[q] = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].map(([a, b]) => at(x + a, y + b)).filter((t) => t >= 0);
  STEP[q] = DIRS.map(([a, b]) => at(x + a, y + b)).filter((t) => t >= 0);
  NEAR[q] = []; for (let t = 0; t < 64; t++) { DIST[q * 64 + t] = R.distance(q, t); if (R.distance(q, t) <= 2) NEAR[q].push(t); }
}

export interface Node { b: Int32Array; turn: number; castle: number; ep: number; half: number; ply: number; o0: number; o1: number; k0: number; k1: number; rep: number; h1: number; h2: number }
export const blank = (): Node => ({ b: new Int32Array(64), turn: 0, castle: 0, ep: -1, half: 0, ply: 0, o0: 0, o1: 0, k0: 0, k1: 0, rep: 0, h1: 0, h2: 0 });

const mix = (h: number, x: number) => { h = Math.imul(h ^ x, 0x5bd1e995); return h ^ (h >>> 15); };
const Z = new Int32Array(64 * 16); { let x = 0x2545f491; for (let i = 0; i < Z.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; Z[i] = x; } }
/** rep 等同 rules.ts 的 positionKey；h1、h2 還包含士氣、王令與回合，給暫存表用 */
function sign(s: Node) {
  const b = s.b; let rep = 0, h1 = 17, h2 = 91;
  for (let q = 0; q < 64; q++) { const p = b[q]; if (p) { rep ^= Z[q * 16 + (p & 15)]; h1 = mix(h1, p * 64 + q); h2 = Math.imul(h2 + p, 0x1b873593) ^ (h2 >>> 13) ^ q; } }
  let ep = -1;
  if (s.ep >= 0) { const x = s.ep & 7, r = s.ep + (s.turn ? 8 : -8), mine = P | (s.turn << 3); if ((x > 0 && (b[r - 1] & 15) === mine) || (x < 7 && (b[r + 1] & 15) === mine)) ep = s.ep; }
  s.rep = mix(mix(rep, s.turn | (s.castle << 1)), ep + 1);
  const rest = s.turn | (s.castle << 1) | ((s.ep + 1) << 5) | (s.o0 << 12) | (s.o1 << 15) | ((s.ply % 10) << 18) | (Math.min(s.ply, 21) << 22);
  s.h1 = mix(h1, rest); s.h2 = mix(h2, rest ^ 0x3c6ef372);
}
/** 把 positionKey 的文字換成 rep */
function repOf(key: string): number {
  let rep = 0; for (let q = 0; q < 64; q++) { const c = key[q]; if (c !== ".") { const k = KIND.indexOf(c.toUpperCase()); rep ^= Z[q * 16 + (k | (c === c.toUpperCase() ? 0 : 8))]; } }
  const castle = [65, 66, 67, 68].reduce((n, i, j) => n | (+key[i] << j), 0);
  return mix(mix(rep, +key[64] | (castle << 1)), +key.slice(69) + 1);
}
export function pack(s: R.State, n = blank()): Node {
  s.board.forEach((p, q) => {
    n.b[q] = p ? KIND.indexOf(p.kind) | (p.color << 3) | (RID[p.role] << 4) | (p.morale << 9) | (p.moved ? MOVED : 0) | (p.kills ? KILLED : 0) | (p.dash << 14) : 0;
    if (p?.kind === "K") { if (p.color) n.k1 = q; else n.k0 = q; }
  });
  n.turn = s.turn; n.castle = s.castle.reduce((a, c, i) => a | (+c << i), 0); n.ep = s.ep; n.half = s.half; n.ply = s.ply; n.o0 = s.orders[0]; n.o1 = s.orders[1];
  sign(n); return n;
}

function attacked(b: Int32Array, q: number, by: number): boolean {
  const c = by << 3, x = q & 7, back = by ? q + 8 : q - 8;
  if (back >= 0 && back < 64 && ((x > 0 && (b[back - 1] & 15) === (P | c)) || (x < 7 && (b[back + 1] & 15) === (P | c)))) return true;
  const hop = HOP[q]; for (let i = 0; i < hop.length; i++) if ((b[hop[i]] & 15) === (N | c)) return true;
  const rays = RAY[q];
  for (let d = 0; d < 8; d++) {
    const ray = rays[d], slide = d < 4 ? 4 : B;
    for (let i = 0; i < ray.length; i++) {
      const p = b[ray[i]] & 15; if (!p) continue;
      if ((p & 8) === c) { const k = p & 7; if (k === Q || k === slide || (k === K && !i)) return true; }
      break;
    }
  }
  return false;
}
export const checked = (s: Node) => attacked(s.b, s.turn ? s.k1 : s.k0, 1 - s.turn);

/** 走法寫進 out，回傳數量；noisy 只要吃子與升后。legal 是不管王令時的合法步數 */
export let legal = 0;
export function moves(s: Node, out: number[], check: boolean, noisy = false): number {
  const b = s.b, me = s.turn, mine = me << 3, foe = 1 - me, g = me ? -8 : 8, purse = me ? s.o1 : s.o0, king = me ? s.k1 : s.k0, early = s.ply < 20;
  let n = 0, held = 0; legal = 0;
  const add = (from: number, to: number, cap: number, promo: number, special: number) => {
    const p = b[from], kind = p & 7;
    // 先在盤上試走，看國王安不安全，再算這枚棋子肯不肯
    const free = check || kind === K, risky = check || kind === K || special === EP || LINE[king * 64 + from] === 1;
    const role = roleOf(p), row = me ? 8 - (to >> 3) : (to >> 3) + 1, was = me ? 8 - (from >> 3) : (from >> 3) + 1;
    let other = cap >= 0 ? -1 : 0, ease = 0;
    if (!free) switch (role) {
      case charger: if (early) other--; break;
      case martyr: ease = 1; if (cap >= 0) other++; break;
      case chaplain: if (cap >= 0) other++; break;
      case ironwall: if (DIST[from * 64 + to] > 3) other++; break;
      case avenger: if (row < was) other++; break;
      case oathkeeper: if (cap >= 0 && (b[cap] & 7) === P) other += 2; break;
      case madhorse: ease = 2; if (row < was) other += 2; break;
      case scholar: other += cap >= 0 ? 1 : -1; break;
      case gatekeeper: if (row >= 5) other++; else ease = 1; break;
      case sieger: if (row >= 5) other--; if (early) other++; break;
    }
    const m = moraleOf(p), strike = kind !== K && !m, sure = free || (!strike && other + (role === strategist ? 4 : 3) <= m);
    let cost = 0;
    if (risky || !sure) {
      const eaten = cap >= 0 ? b[cap] : 0; if (cap >= 0) b[cap] = 0;
      b[to] = promo ? (p & ~7) | promo : p; b[from] = 0;
      let rook = -1, home = -1; if (special === CASTLE) { home = to > from ? from + 3 : from - 4; rook = to > from ? from + 1 : from - 1; b[rook] = b[home]; b[home] = 0; }
      const bad = risky && attacked(b, kind === K ? to : king, foe);
      if (!bad && !sure) {
        const danger = attacked(b, to, foe) ? (attacked(b, to, me) ? 1 : 3) : 0;
        let d = danger + other - Math.min(danger, ease);
        if (role === strategist && danger) d++;
        if (role === zealot && d > m && attacked(b, me ? s.k0 : s.k1, me)) d -= 3;
        cost = Math.max(strike ? 1 : 0, d - m);
      }
      if (rook >= 0) { b[home] = b[rook]; b[rook] = 0; }
      b[from] = p; b[to] = 0; if (cap >= 0) b[cap] = eaten;
      if (bad) return;
    }
    legal++;
    const mv = from | (to << 6) | ((cap + 1) << 12) | (promo << 19) | (special << 22);
    if (strike && (check || cap >= 0)) return; // 罷工的棋子不能吃子，也不護駕
    if (cost <= purse) out[n++] = mv | (cost << 25); else if (!n && !strike) out[held++] = mv; // 付不起的先留著，沒有人叫得動時才用
  };
  for (let q = 0; q < 64; q++) {
    const p = b[q]; if (!p || (p & 8) !== mine) continue;
    const kind = p & 7;
    if (kind === P) {
      const one = q + g, x = q & 7, last = (one >> 3) === (me ? 0 : 7), row = me ? 7 - (q >> 3) : q >> 3;
      const push = (to: number, cap: number, sp: number) => { if (!last) add(q, to, cap, 0, sp); else for (let k = Q; k >= N; k--) if (!noisy || k === Q) add(q, to, cap, k, 0); };
      if (!b[one]) {
        if (!noisy || last) push(one, -1, 0);
        const two = one + g;
        if (!noisy && two >= 0 && two < 64 && !b[two]) { if (row === 1) add(q, two, -1, 0, DOUBLE); else if (roleOf(p) === charger && ((p >> 14) & 3) === 1 && early && row + 2 < 7) add(q, two, -1, 0, DASH); }
      }
      for (let d = -1; d <= 1; d += 2) if (x + d >= 0 && x + d < 8) { const t = one + d; if (b[t]) { if ((b[t] & 8) !== mine) push(t, t, 0); } else if (t === s.ep) add(q, t, t - g, 0, EP); }
    } else if (kind === N || kind === K) {
      const l = kind === N ? HOP[q] : STEP[q];
      for (let i = 0; i < l.length; i++) { const t = l[i], o = b[t]; if (!o) { if (!noisy) add(q, t, -1, 0, 0); } else if ((o & 8) !== mine) add(q, t, t, 0, 0); }
      if (kind === K && !noisy && !check) {
        const r = me * 56, c = s.castle >> (me * 2);
        if (c & 1 && !b[r + 5] && !b[r + 6] && !attacked(b, r + 5, foe)) add(q, r + 6, -1, 0, CASTLE);
        if (c & 2 && !b[r + 1] && !b[r + 2] && !b[r + 3] && !attacked(b, r + 3, foe)) add(q, r + 2, -1, 0, CASTLE);
      }
    } else for (let d = kind === B ? 4 : 0, e = kind === 4 ? 4 : 8; d < e; d++) {
      const ray = RAY[q][d];
      for (let i = 0; i < ray.length; i++) { const t = ray[i], o = b[t]; if (!o) { if (!noisy) add(q, t, -1, 0, 0); continue; } if ((o & 8) !== mine) add(q, t, t, 0, 0); break; }
    }
  }
  return n || (noisy ? 0 : held);
}

/** s 走 m，結果寫進 n */
export function play(s: Node, m: number, n: Node) {
  const from = m & 63, to = (m >> 6) & 63, cap = ((m >> 12) & 127) - 1, promo = (m >> 19) & 7, special = (m >> 22) & 7, cost = (m >> 25) & 15;
  const b = n.b, me = s.turn, foe = (1 - me) << 3; b.set(s.b);
  n.o0 = s.o0; n.o1 = s.o1; n.k0 = s.k0; n.k1 = s.k1; if (cost) { if (me) n.o1 -= cost; else n.o0 -= cost; }
  let p = b[from]; const kind = p & 7, role = roleOf(p), eaten = cap >= 0 ? b[cap] : 0;
  if (eaten) {
    b[cap] = 0; const near = NEAR[cap], hero = roleOf(eaten) === martyr;
    if (hero) { if (me) n.o0 = Math.min(R.MAX_ORDERS, n.o0 + 1); else n.o1 = Math.min(R.MAX_ORDERS, n.o1 + 1); }
    for (let i = 0; i < near.length; i++) {
      const q = near[i], v = b[q]; if (!v || (v & 8) !== foe || (v & 7) === K) continue;
      const r = roleOf(v);
      if (hero || r === avenger) { b[q] = shift(v, 1); continue; }
      if (r === veteran || r === loner) continue;
      let guard = false; const l = NEAR[q];
      for (let j = 0; j < l.length && !guard; j++) { const w = b[l[j]]; if (w && (w & 8) === foe) { const z = roleOf(w); guard = z === chaplain || (z === ironwall && DIST[q * 64 + l[j]] === 1); } }
      if (!guard) b[q] = shift(v, -1);
    }
  }
  b[from] = 0;
  if (kind === K) { if (me) n.k1 = to; else n.k0 = to; }
  if (special === DOUBLE) p = (p & ~(3 << 14)) | (1 << 14); else if (special === DASH) p = (p & ~(3 << 14)) | (2 << 14);
  if (special === CASTLE) { const a = to > from ? from + 3 : from - 4, z = to > from ? from + 1 : from - 1; b[z] = b[a] | MOVED; b[a] = 0; }
  if (kind !== K) {
    if (cost) p = shift(p, role === veteran ? -2 : -1);
    if (eaten) p = shift(p, role === recruit && !(p & KILLED) ? 2 : 1);
    const row = me ? 8 - (to >> 3) : (to >> 3) + 1;
    if (role === ambitious) p = shift(p, 1);
    else if (role === zealot && (me ? to > from && (to >> 3) > (from >> 3) : (to >> 3) < (from >> 3))) p = shift(p, -1);
    else if (role === coward && row === 5) p = shift(p, 8);
  }
  if (eaten) p |= KILLED;
  p |= MOVED;
  if (promo) {
    p = (p & ~(7 | (31 << 4) | MORALE)) | promo | (COMMON[promo] << 4) | (TOP * M1);
    for (let q = 0; q < 64; q++) { const v = b[q]; if (v && (v & 8) === me << 3) { if (roleOf(v) === ambitious) b[q] = v & ~MORALE; else if (role === ambitious && (v & 7) !== K) b[q] = shift(v, 1); } }
  }
  b[to] = p;
  let c = s.castle;
  if (c) { if (from === 4 || to === 4) c &= ~3; if (from === 60 || to === 60) c &= ~12; if (from === 7 || to === 7) c &= ~1; if (from === 0 || to === 0) c &= ~2; if (from === 63 || to === 63) c &= ~4; if (from === 56 || to === 56) c &= ~8; }
  n.castle = c; n.ep = special === DOUBLE || special === DASH ? (from + to) >> 1 : -1;
  n.half = eaten || kind === P ? 0 : s.half + 1; n.ply = s.ply + 1; n.turn = 1 - me;
  if (n.ply % R.PERIOD === 0) {
    n.o0 = Math.min(R.MAX_ORDERS, n.o0 + 1); n.o1 = Math.min(R.MAX_ORDERS, n.o1 + 1);
    for (let q = 0; q < 64; q++) { let v = b[q]; if (!v || (v & 7) === K) continue; if (moraleOf(v) < BASE[roleOf(v)]) v += M1; if (n.ply === 20 && roleOf(v) === charger && !(v & MOVED)) v = shift(v, -1); b[q] = v; }
  }
  sign(n);
}

const VALUE = [0, 100, 325, 335, 500, 950, 0], PHASE = [0, 0, 1, 1, 2, 4, 0];
/** 可以調整的評分，比較新舊版本時用 */
export const WEIGHT = {
  order: 22,
  // 士氣 0 到 3：越低越叫不動，越大的棋子叫不動損失越大
  mood: [[0, 0, 0, 0], [-10, -5, 0, 5], [-26, -12, 0, 8], [-26, -12, 0, 8], [-28, -13, 0, 9], [-48, -22, 0, 14]],
  passed: [0, 5, 8, 16, 34, 62, 105, 0], shield: 9, open: 14, pair: 28, lone: 11, twin: 10,
};
const files = [new Int8Array(10), new Int8Array(10)], far = [new Int8Array(10), new Int8Array(10)], PST = new Int16Array(7 * 64);
for (let q = 0; q < 64; q++) {
  const x = q & 7, y = q >> 3, mid = Math.min(x, 7 - x) + Math.min(y, 7 - y);
  PST[64 + q] = [0, 0, 2, 7, 14, 24, 40, 0][y] + (x === 3 || x === 4 ? [0, -16, 4, 16, 16, 10, 0, 0][y] : 0);
  PST[128 + q] = mid * 9 - 30 - (y === 0 ? 6 : 0); PST[192 + q] = mid * 5 - 12 - (y === 0 ? 9 : 0);
  PST[256 + q] = (y === 6 ? 20 : 0) + (x === 3 || x === 4 ? 6 : 0); PST[320 + q] = mid * 2 - 4;
}
/** 圍攻國王的火力換成分數：一兩枚棋子不可怕，一起來才可怕 */
const SIEGE = Int16Array.from({ length: 64 }, (_, n) => Math.min(420, Math.round((n * n) / 2.6))), FORCE = [0, 0, 2, 2, 3, 4, 0];
const heat = new Int16Array(2), crowd = new Int8Array(2);
/** 正分代表輪到走的一方較好。sharp 多看三件事：圍攻國王、城堡的活動空間、被兵威脅的大子 */
export function judge(s: Node, sharp = false): number {
  const b = s.b, W = WEIGHT; let v = (s.o0 - s.o1) * W.order, phase = 0, men = 0, bw = 0, bb = 0;
  if (sharp) { heat.fill(0); crowd.fill(0); } files[0].fill(0); files[1].fill(0); far[0].fill(-1); far[1].fill(-1);
  for (let q = 0; q < 64; q++) {
    const p = b[q]; if (!p) continue; const k = p & 7, c = (p >> 3) & 1;
    phase += PHASE[k]; if (k !== K) men += k === P || k > B ? 9 : 1; if (k === B) c ? bb++ : bw++;
    // far：從對手看來最靠後的兵，用來判斷通路兵
    if (k === P) { const x = (q & 7) + 1, y = c ? 7 - (q >> 3) : q >> 3; files[c][x]++; far[c][x] = Math.max(far[c][x], 7 - y); }
  }
  if (men < 2) return 0;
  const late = Math.max(0, 24 - phase) / 24;
  for (let q = 0; q < 64; q++) {
    const p = b[q]; if (!p) continue; const k = p & 7, c = (p >> 3) & 1, at = c ? q ^ 56 : q, x = (q & 7) + 1, y = at >> 3; let n: number;
    if (k === K) {
      let safe = y ? -26 * y : x > 6 || x < 4 ? 26 : 0; const f = c ? -8 : 8, own = P | (c << 3);
      if (y < 2) for (let d = -1; d <= 1; d++) if (x + d > 0 && x + d < 9) { if ((b[q + f + d] & 15) === own || (b[q + 2 * f + d] & 15) === own) safe += W.shield; else if (!files[c][x + d]) safe -= W.shield; }
      const mid = Math.min(x - 1, 8 - x) + Math.min(y, 7 - y); n = safe * (1 - late) + (mid * 10 - 25) * late;
    } else {
      n = VALUE[k] + PST[k * 64 + at] + W.mood[k][moraleOf(p)];
      if (k === P) {
        const e = far[1 - c]; if (e[x - 1] <= y && e[x] <= y && e[x + 1] <= y) n += W.passed[y] * (0.6 + 0.8 * late);
        if (!files[c][x - 1] && !files[c][x + 1]) n -= W.lone; if (files[c][x] > 1) n -= W.twin;
      } else if (k === 4 && !files[c][x]) n += files[1 - c][x] ? W.open / 2 : W.open;
      else if (k !== 4) {
        // 活動空間
        let r = 0; if (k === N) { const l = HOP[q]; for (let i = 0; i < l.length; i++) if (!b[l[i]] || ((b[l[i]] >> 3) & 1) !== c) r++; n += (r - 4) * 3; }
        else { for (let d = 4; d < 8; d++) { const l = RAY[q][d]; for (let i = 0; i < l.length; i++) { r++; if (b[l[i]]) break; } } n += (r - 6) * (k === B ? 4 : 1); }
      }
      if (sharp && k !== P) {
        const o = c ? s.k0 : s.k1, own = P | ((1 - c) << 3), back = c ? q - 8 : q + 8, z = q & 7; let hit = 0, r = 0;
        if (k === N) { const l = HOP[q]; for (let i = 0; i < l.length; i++) if (DIST[l[i] * 64 + o] <= 1) hit++; }
        else for (let d = k === B ? 4 : 0, e = k === 4 ? 4 : 8; d < e; d++) { const l = RAY[q][d]; for (let i = 0; i < l.length; i++) { r++; if (DIST[l[i] * 64 + o] <= 1) hit++; if (b[l[i]]) break; } }
        if (k === 4) n += (r - 7) * (late > 0.5 ? 4 : 2);
        if (hit && moraleOf(p)) { crowd[c]++; heat[c] += FORCE[k] * Math.min(hit, 3); } // 罷工的棋子不能吃子，嚇不了人
        if (back >= 0 && back < 64 && ((z > 0 && (b[back - 1] & 15) === own && moraleOf(b[back - 1])) || (z < 7 && (b[back + 1] & 15) === own && moraleOf(b[back + 1])))) n -= k < 4 ? 28 : 42;
      }
    }
    v += c ? -n : n;
  }
  v += ((bw > 1 ? 1 : 0) - (bb > 1 ? 1 : 0)) * W.pair;
  if (sharp) { for (let c = 0; c < 2; c++) if (crowd[c] > 1) v += (c ? -1 : 1) * SIEGE[Math.min(63, heat[c])] * (1 - late * 0.7); return Math.round(s.turn ? -v : v) + 10; }
  return Math.round(s.turn ? -v : v);
}

class Late extends Error {}
const MATE = 100_000, DEEP = 60;
interface Table { size: number; key: Int32Array; move: Int32Array; score: Int32Array; info: Int16Array; ply: number } // info = 深度乘 4 加種類
const table = (size: number): Table => ({ size, key: new Int32Array(size), move: new Int32Array(size), score: new Int32Array(size), info: new Int16Array(size), ply: 99_999 });
let plain: Table | null = null, keen: Table | null = null;
/** 「　」用的減層表：越後面、越深的安靜走法，先少看幾層 */
const LESS = Array.from({ length: 64 }, (_, d) => Array.from({ length: 64 }, (_, i) => (d && i ? Math.floor(0.6 + (Math.log(d) * Math.log(i)) / 2.1) : 0)));
const stack = Array.from({ length: DEEP + 4 }, blank), lists: number[][] = stack.map(() => []), ranks: number[][] = stack.map(() => []);

export interface Deep { from: number; to: number; promo?: R.Kind; score: number; depth: number; nodes: number }
/** 在 ms 毫秒內盡量往下算。wobble 讓分數相近的走法輪流出現。sharp 是「　」的算法：記得上一步算過的東西，並且更早放棄沒希望的走法，把時間留給重要的變化 */
export function dig(root: R.State, ms: number, random: () => number, wobble = 5, sharp = false): Deep {
  const T = sharp ? (keen ??= table(1 << 20)) : (plain ??= table(1 << 19)), { key: tKey, move: tMove, score: tScore, info: tInfo, size: SIZE } = T;
  if (!sharp || root.ply < T.ply) tInfo.fill(0); T.ply = root.ply;
  const end = Date.now() + ms, seen = new Map(Object.entries(root.seen).map(([k, n]) => [repOf(k), n])), good = new Int32Array(8192), killers = new Int32Array(2 * (DEEP + 4)), replies = new Int32Array(8192), line = new Int32Array(DEEP + 4);
  pack(root, stack[0]); let nodes = 0;

  const tick = () => { if (++nodes % 512 === 0 && Date.now() > end) throw new Late(); };
  // 重複局面：這條變化裡出現過就當和棋，實際棋局裡出現過兩次也是
  const again = (at: number) => { const s = stack[at]; for (let i = at - 2; i >= 0 && i >= at - s.half; i -= 2) if (stack[i].rep === s.rep) return true; return (seen.get(s.rep) ?? 0) >= 2; };
  function rank(at: number, n: number, first: number) {
    const l = lists[at], r = ranks[at], b = stack[at].b;
    for (let i = 0; i < n; i++) {
      const m = l[i], cap = (m >> 12) & 127, cost = (m >> 25) & 15;
      r[i] = m === first ? 1e9 : cap ? 1e7 + VALUE[b[cap - 1] & 7] * 16 - VALUE[b[m & 63] & 7] - cost * 300 : (m >> 19) & 4 ? 9e6 : m === killers[at * 2] ? 8e6 : m === killers[at * 2 + 1] ? 7e6 : sharp && at && m === replies[(line[at - 1] & 4095) | (stack[at].turn << 12)] ? 6e6 : good[(m & 4095) | (stack[at].turn << 12)] - cost * 50;
    }
  }
  const take = (at: number, i: number, n: number) => { const l = lists[at], r = ranks[at]; let j = i; for (let k = i + 1; k < n; k++) if (r[k] > r[j]) j = k; if (j !== i) { const a = l[i], c = r[i]; l[i] = l[j]; r[i] = r[j]; l[j] = a; r[j] = c; } return l[i]; };

  function quiet(at: number, a: number, b: number): number {
    tick(); const s = stack[at], check = checked(s); let still = -Infinity;
    if (!check || at >= DEEP) { still = judge(s, sharp); if (still >= b || at >= DEEP) return still; if (still > a) a = still; }
    const n = moves(s, lists[at], check, !check); if (check && !n) return at - MATE;
    rank(at, n, 0); let top = still;
    for (let i = 0; i < n; i++) {
      const m = take(at, i, n), cap = (m >> 12) & 127;
      if (!check && !((m >> 19) & 7) && still + VALUE[s.b[cap - 1] & 7] + 150 < a) continue;
      if (sharp && !check && !((m >> 19) & 7) && VALUE[s.b[cap - 1] & 7] + 60 < VALUE[s.b[m & 63] & 7] && guarded(s, (m >> 6) & 63)) continue; // 大子換被兵保護的小子，不划算
      play(s, m, stack[at + 1]); const v = -quiet(at + 1, -b, -a);
      if (v > top) { top = v; if (v > a) a = v; if (v >= b) return v; }
    }
    return top;
  }
  function search(at: number, depth: number, a: number, b: number, pass: boolean): number {
    const s = stack[at];
    if (s.half >= 100 || again(at)) return 0;
    const check = checked(s); if (check) depth++;
    if (depth <= 0 || at >= DEEP) return quiet(at, a, b);
    tick();
    const slot = s.h1 & (SIZE - 1), wide = b - a > 1; let first = 0;
    if (tInfo[slot] && tKey[slot] === s.h2) {
      first = tMove[slot]; const d = tInfo[slot] >> 2, f = tInfo[slot] & 3; let v = tScore[slot]; if (v > MATE - 500) v -= at; else if (v < 500 - MATE) v += at;
      if (!wide && d >= depth && s.half < 80 && (f === 1 || (f === 2 && v >= b) || (f === 3 && v <= a))) return v;
    }
    const still = check ? -Infinity : judge(s, sharp);
    if (!wide && !check && Math.abs(b) < MATE - 500) {
      if (depth <= (sharp ? 6 : 3) && still - (sharp ? 85 : 110) * depth >= b) return still;
      // 讓對手連走兩步還是夠好，就不用細算；只剩兵時不適用
      if (pass && depth >= 3 && still >= b && heavy(s)) {
        const t = stack[at + 1]; t.b.set(s.b); t.turn = 1 - s.turn; t.castle = s.castle; t.ep = -1; t.half = 0; t.ply = s.ply; t.o0 = s.o0; t.o1 = s.o1; t.k0 = s.k0; t.k1 = s.k1; sign(t);
        line[at] = 0; if (-search(at + 1, depth - 3 - (depth >> 2) - (sharp ? Math.min(2, Math.floor((still - b) / 200)) : 0), -b, 1 - b, false) >= b) return b;
      }
    }
    if (sharp && !first && depth >= 4) depth--; // 沒有算過的局面先看淺一點，下一輪再補
    const n = moves(s, lists[at], check); if (!n) return check ? at - MATE : 0;
    rank(at, n, first); let tried = 0; let top = -Infinity, pick = 0, kind = 3;
    for (let i = 0; i < n; i++) {
      const m = take(at, i, n), calm = !((m >> 12) & 127) && !((m >> 19) & 7);
      if (calm && !check && !wide && depth <= 2 && i > 0 && top > 500 - MATE && still + 120 * depth <= a) continue;
      if (sharp && calm && !check && !wide && top > 500 - MATE) { if (depth <= 4 && tried >= 4 + depth * depth) continue; if (depth <= 5 && i > 0 && still + 90 + 90 * depth <= a) continue; }
      if (calm) tried++;
      play(s, m, stack[at + 1]); line[at] = m; let v: number;
      if (!i) v = -search(at + 1, depth - 1, -b, -a, true);
      else {
        let less = calm && !check && depth >= 3 && i >= 3 ? 1 + (i >= 10 ? 1 : 0) + (depth >= 6 && i >= 6 ? 1 : 0) : 0; if (less && wide) less--;
        if (sharp && calm && !check && depth >= 3 && i >= 2) { const g = good[(m & 4095) | (s.turn << 12)]; less = LESS[Math.min(63, depth)][Math.min(63, i)] - (wide ? 1 : 0) - (ranks[at][i] >= 6e6 || g > 2000 ? 1 : 0) + (g < 0 ? 1 : 0); less = Math.max(0, Math.min(depth - 2, less)); }
        v = -search(at + 1, depth - 1 - less, -a - 1, -a, true);
        if (v > a && less) v = -search(at + 1, depth - 1, -a - 1, -a, true);
        if (v > a && v < b) v = -search(at + 1, depth - 1, -b, -a, true);
      }
      if (v > top) {
        top = v; pick = m; if (v > a) { a = v; kind = 1; }
        if (v >= b) { kind = 2; if (calm) { if (killers[at * 2] !== m) { killers[at * 2 + 1] = killers[at * 2]; killers[at * 2] = m; } const g = (m & 4095) | (s.turn << 12); good[g] += depth * depth; if (sharp) { if (at) replies[(line[at - 1] & 4095) | (s.turn << 12)] = m; for (let j = 0; j < i; j++) { const o = lists[at][j]; if (!((o >> 12) & 127) && !((o >> 19) & 7)) good[(o & 4095) | (s.turn << 12)] -= depth * depth; } } if (good[g] > 5e6) for (let j = 0; j < 8192; j++) good[j] >>= 1; } break; }
      }
    }
    tKey[slot] = s.h2; tMove[slot] = pick; tInfo[slot] = (depth << 2) | kind; tScore[slot] = top > MATE - 500 ? top + at : top < 500 - MATE ? top - at : top;
    return top;
  }

  const count = moves(stack[0], lists[0], checked(stack[0])); let list = lists[0].slice(0, count).map((m) => ({ m, r: Math.floor(random() * wobble), v: 0 })), done = 0;
  rank(0, count, 0); const start = new Map(list.map((x, i) => [x.m, ranks[0][i]])); list.sort((x, y) => start.get(y.m)! - start.get(x.m)!);
  let best = list[0];
  for (let depth = 1; depth < 40; depth++) {
    let top = -Infinity, lead: typeof best | null = null;
    try {
      for (const x of list) {
        play(stack[0], x.m, stack[1]); line[0] = x.m; let v: number;
        if (!lead) v = -search(1, depth - 1, -Infinity, Infinity, true);
        else { const a = top - x.r; v = -search(1, depth - 1, -a - 1, -a, true); if (v > a) v = -search(1, depth - 1, -Infinity, -a, true); }
        if (v + x.r > top) { top = v + x.r; lead = x; x.v = v; }
      }
    } catch (e) { if (!(e instanceof Late)) throw e; if (lead) best = lead; break; } // 最先算的是上一層的最佳步，所以算到一半的結果也能用
    best = lead!; done = depth; list = [best, ...list.filter((x) => x !== best)];
    if (Math.abs(best.v) > MATE - 500 || count === 1 || Date.now() > end - ms * (sharp ? 0.3 : 0.4)) break;
  }
  const k = (best.m >> 19) & 7;
  return { from: best.m & 63, to: (best.m >> 6) & 63, promo: k ? (KIND[k] as R.Kind) : undefined, score: best.v, depth: done, nodes };
}
/** 這一格有沒有被對手的兵守著 */
function guarded(s: Node, q: number) { const back = s.turn ? q - 8 : q + 8, own = P | ((1 - s.turn) << 3), x = q & 7; return back >= 0 && back < 64 && ((x > 0 && (s.b[back - 1] & 15) === own) || (x < 7 && (s.b[back + 1] & 15) === own)); }
function heavy(s: Node) { for (let q = 0; q < 64; q++) { const p = s.b[q]; if (p && ((p >> 3) & 1) === s.turn && (p & 7) > P && (p & 7) < K) return true; } return false; }
/** 測試比對用 */
export const unpack = (m: number) => ({ from: m & 63, to: (m >> 6) & 63, capture: ((m >> 12) & 127) - 1, promo: (m >> 19) & 7 ? KIND[(m >> 19) & 7] : undefined, special: SPECIAL[(m >> 22) & 7] || undefined, cost: (m >> 25) & 15 });
