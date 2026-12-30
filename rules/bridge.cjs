var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// rules/bridge.ts
var bridge_exports = {};
__export(bridge_exports, {
  does: () => does,
  fen: () => fen,
  find: () => find,
  follow: () => follow,
  replay: () => replay,
  rule: () => rule,
  uci: () => uci
});
module.exports = __toCommonJS(bridge_exports);
var import_node_readline = require("node:readline");

// rules/rules.ts
var ROLES = [
  { id: "recruit", kind: "P", name: "新兵", badge: "新", rarity: "普通", base: 2, cost: 0, trait: "渴望證明自己，第一次吃子時士氣加 2 而不是加 1。", yes: "是！我會努力的。", no: "那裡太危險了，我還不想死。" },
  { id: "charger", kind: "P", name: "衝鋒手", badge: "衝", rarity: "普通", base: 2, cost: 1, trait: "前 10 回合難度減 1。第一步走兩格後，前 10 回合內可以再走一次兩格。第 10 回合結束還沒動過，士氣減 1。", yes: "讓我衝！現在就衝！", no: "衝是要衝，但不是去送死。" },
  { id: "coward", kind: "P", name: "膽小鬼", badge: "膽", rarity: "普通", base: 1, cost: 0, trait: "平常很難叫動。走到己方算起第五橫排時豁出去，士氣變成 3。", yes: "真、真的安全嗎？好吧。", no: "不要不要不要，那邊有人在看我！" },
  { id: "martyr", kind: "P", name: "殉國者", badge: "殉", rarity: "精銳", base: 3, cost: 1, trait: "危險難度減 1。陣亡時，2 格內的同伴士氣加 1，國王得 1 點王令。寧可犧牲也不愛殺人，吃子的難度加 1。", yes: "若能為國而死，此生無憾。", no: "我願意死，但要死得有價值。" },
  { id: "veteran", kind: "P", name: "老兵", badge: "老", rarity: "精銳", base: 3, cost: 1, trait: "同伴陣亡不影響他。但他最恨被逼，被王令強迫時士氣減 2。", yes: "見多了，走吧。", no: "陛下，這種命令我以前見過，沒人回來。" },
  { id: "ambitious", kind: "P", name: "野心家", badge: "野", rarity: "傳奇", base: 2, cost: 1, trait: "每走一步士氣加 1。升變時全軍加 1；被己方別的兵搶先升變，士氣歸零。", yes: "再往前一步，就離王座更近。", no: "我還有大好前程，不能死在這裡。" },
  { id: "loner", kind: "N", name: "獨行俠", badge: "獨", rarity: "普通", base: 2, cost: 0, trait: "同伴陣亡不影響他。", yes: "我一個人去就好。", no: "一個人行動，不代表要一個人去死。" },
  { id: "oathkeeper", kind: "N", name: "守誓者", badge: "誓", rarity: "精銳", base: 3, cost: 0, trait: "不屑欺負弱小，吃兵的難度加 2。", yes: "以騎士之名。", no: "這有違我的誓言。" },
  { id: "madhorse", kind: "N", name: "瘋馬", badge: "瘋", rarity: "傳奇", base: 3, cost: 2, trait: "危險難度減 2。後退的難度加 2。", yes: "哈哈哈！人越多越好！", no: "後退？我不認識這兩個字。" },
  { id: "scholar", kind: "B", name: "學者", badge: "學", rarity: "普通", base: 2, cost: 0, trait: "不吃子的走法難度減 1，吃子加 1。", yes: "換個角度看，很合理。", no: "用暴力解決？恕難從命。" },
  { id: "chaplain", kind: "B", name: "隨軍牧師", badge: "牧", rarity: "精銳", base: 2, cost: 1, trait: "2 格內的同伴不會因為有人陣亡而降士氣。不願動手，吃子的難度加 1。", yes: "願光與你我同在。", no: "我得留下來照顧傷者。" },
  { id: "zealot", kind: "B", name: "狂信者", badge: "狂", rarity: "傳奇", base: 3, cost: 2, trait: "能將軍時難度減 3。討厭後退，每次後退後士氣減 1。", yes: "異端的王，跪下吧！", no: "神沒有指示我這麼做。" },
  { id: "gatekeeper", kind: "R", name: "守門人", badge: "守", rarity: "普通", base: 2, cost: 0, trait: "在己方半場危險難度減 1，進入敵方半場難度加 1。", yes: "這扇門交給我。", no: "我的職責是守城，不是出城。" },
  { id: "sieger", kind: "R", name: "攻城手", badge: "攻", rarity: "精銳", base: 3, cost: 1, trait: "進入敵方半場難度減 1，前 10 回合難度加 1。", yes: "城牆？我看是磚頭。", no: "器械還沒準備好，再等等。" },
  { id: "ironwall", kind: "R", name: "鐵壁", badge: "鐵", rarity: "傳奇", base: 3, cost: 2, trait: "相鄰的同伴不會因為有人陣亡而降士氣。盔甲笨重，一次走超過 3 格時難度加 1。", yes: "站到我身後。", no: "我一走，後面的人怎麼辦？" },
  { id: "general", kind: "Q", name: "女將軍", badge: "將", rarity: "普通", base: 2, cost: 0, trait: "沒有特殊個性。", yes: "遵命，陛下。", no: "陛下，這是拿整個王國去賭。" },
  { id: "strategist", kind: "Q", name: "慎謀者", badge: "謀", rarity: "精銳", base: 3, cost: 1, trait: "走進危險格時，難度再加 1。", yes: "已在計算之中。", no: "這一步的代價，您算過嗎？" },
  { id: "avenger", kind: "Q", name: "復仇女王", badge: "仇", rarity: "傳奇", base: 2, cost: 2, trait: "附近同伴陣亡時，士氣加 1 而不是減 1。不肯後退，後退的難度加 1。", yes: "他們會付出代價。", no: "還不是時候，我的恨意還不夠。" },
  { id: "king", kind: "K", name: "國王", badge: "王", rarity: "國王", base: 3, cost: 0, trait: "就是你本人，永遠聽令。", yes: "朕親自去。", no: "" }
];
var ROLE = Object.fromEntries(ROLES.map((r) => [r.id, r]));
var COMMON = { P: "recruit", N: "loner", B: "scholar", R: "gatekeeper", Q: "general", K: "king" };
var MAX_MORALE = 3;
var START_ORDERS = 3;
var MAX_ORDERS = 5;
var PERIOD = 10;
var MAX_SAME_PAWN = 3;
var STRUCK = "國王被將軍，能救他的棋子都在罷工";
var KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
var STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
var DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
var ALL = [...STRAIGHT, ...DIAGONAL];
var file = (q) => q & 7;
var rank = (q) => q >> 3;
var on = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
var distance = (a, b) => Math.max(Math.abs(file(a) - file(b)), Math.abs(rank(a) - rank(b)));
var square = (q) => "abcdefgh"[file(q)] + (rank(q) + 1);
var round = (s) => (s.ply >> 1) + 1;
var ownRank = (q, c) => c ? 8 - rank(q) : rank(q) + 1;
var BACK = ["R", "N", "B", "Q", "K", "B", "N", "R"];
var kindAt = (i) => i < 8 ? BACK[i] : "P";
var onStrike = (p) => p.kind !== "K" && p.morale === 0;
var refuses = (s, p) => onStrike(p) && !(s.pass && p.color === s.turn);
var withPass = (s) => ({ ...s, pass: true });
var forceDrop = (p) => p.role === "veteran" ? 2 : 1;
function squadError(sq) {
  if (sq.length !== 16) return "隊伍需要 16 枚棋子";
  const n = {};
  for (let i = 0; i < 16; i++) {
    const r = ROLE[sq[i].role];
    if (!r || r.kind !== kindAt(i)) return "角色和位置不符";
    if (i >= 8 && (n[r.id] = (n[r.id] ?? 0) + 1) > MAX_SAME_PAWN) return `同一種兵最多 ${MAX_SAME_PAWN} 個`;
  }
  return null;
}
function newPiece(id, color, kind, role = COMMON[kind], name = "") {
  return { id, color, kind, role, name, morale: ROLE[role].base, moved: false, kills: 0, born: kind, dash: 0 };
}
function newGame(white, black) {
  const err = squadError(white) ?? squadError(black);
  if (err) throw new Error(err);
  const board = Array(64).fill(null);
  [white, black].forEach((sq, c) => sq.forEach((slot, i) => {
    const q = c ? i < 8 ? 56 + i : 40 + i : i;
    board[q] = newPiece(c * 16 + i, c, kindAt(i), slot.role, slot.name);
  }));
  const s = { board, turn: 0, castle: [true, true, true, true], ep: -1, half: 0, ply: 0, orders: [START_ORDERS, START_ORDERS], seen: {}, lost: [[], []] };
  s.seen[positionKey(s)] = 1;
  return s;
}
function attacked(b, q, by) {
  const x = file(q), y = rank(q), g = by ? -1 : 1;
  const is = (a, c, kinds) => {
    if (!on(a, c)) return false;
    const p = b[c * 8 + a];
    return !!p && p.color === by && kinds.includes(p.kind);
  };
  if (is(x - 1, y - g, "P") || is(x + 1, y - g, "P")) return true;
  if (KNIGHT.some(([a, c]) => is(x + a, y + c, "N"))) return true;
  if (ALL.some(([a, c]) => is(x + a, y + c, "K"))) return true;
  for (const [dirs, kinds] of [[STRAIGHT, "RQ"], [DIAGONAL, "BQ"]])
    for (const [a, c] of dirs)
      for (let i = x + a, j = y + c; on(i, j); i += a, j += c)
        if (b[j * 8 + i]) {
          if (is(i, j, kinds)) return true;
          break;
        }
  return false;
}
var kingSquare = (b, c) => b.findIndex((p) => p?.kind === "K" && p.color === c);
var inCheck = (s, c = s.turn) => attacked(s.board, kingSquare(s.board, c), 1 - c);
function pseudo(s) {
  const out = [], b = s.board, me = s.turn, foe = 1 - me, g = me ? -1 : 1;
  b.forEach((p, q) => {
    if (!p || p.color !== me) return;
    const x = file(q), y = rank(q);
    const add = (to, capture = -1, special) => {
      if (p.kind === "P" && ownRank(to, me) === 8) for (const promo of ["Q", "R", "B", "N"]) out.push({ from: q, to, capture, promo });
      else out.push({ from: q, to, capture, special });
    };
    const tryTo = (a, c) => {
      if (!on(a, c)) return false;
      const t = c * 8 + a, o = b[t];
      if (!o) {
        add(t);
        return true;
      }
      if (o.color !== me) add(t, t);
      return false;
    };
    if (p.kind === "P") {
      const one = q + 8 * g, two = q + 16 * g;
      if (!b[one]) {
        add(one);
        if (ownRank(q, me) === 2 && !b[two]) add(two, -1, "double");
        else if (p.role === "charger" && p.dash === 1 && round(s) <= 10 && on(x, y + 2 * g) && ownRank(two, me) < 8 && !b[two]) add(two, -1, "dash");
      }
      for (const d of [-1, 1]) if (on(x + d, y + g)) {
        const t = one + d;
        if (b[t]?.color === foe) add(t, t);
        else if (t === s.ep) add(t, t - 8 * g, "ep");
      }
    } else if (p.kind === "N" || p.kind === "K") {
      for (const [a, c] of p.kind === "N" ? KNIGHT : ALL) tryTo(x + a, y + c);
      if (p.kind === "K") {
        const r = me * 56, k = me * 2, free = (...qs) => qs.every((i) => !b[r + i]);
        const safe = (...qs) => qs.every((i) => !attacked(b, r + i, foe));
        if (s.castle[k] && free(5, 6) && safe(4, 5)) add(r + 6, -1, "castle");
        if (s.castle[k + 1] && free(1, 2, 3) && safe(4, 3)) add(r + 2, -1, "castle");
      }
    } else {
      const dirs = p.kind === "R" ? STRAIGHT : p.kind === "B" ? DIAGONAL : ALL;
      for (const [a, c] of dirs) for (let i = x + a, j = y + c; tryTo(i, j); i += a, j += c) ;
    }
  });
  return out;
}
function place(b, m) {
  const n = b.slice();
  if (m.capture >= 0) n[m.capture] = null;
  n[m.to] = m.promo ? { ...n[m.from], kind: m.promo } : n[m.from];
  n[m.from] = null;
  if (m.special === "castle") {
    const short = m.to > m.from, a = short ? m.from + 3 : m.from - 4, z = short ? m.from + 1 : m.from - 1;
    n[z] = n[a];
    n[a] = null;
  }
  return n;
}
function judge(s, m, after2 = place(s.board, m)) {
  const p = s.board[m.from], me = p.color, foe = 1 - me, r = [];
  if (p.kind === "K") return { difficulty: 0, reasons: r };
  const add = (text, value) => {
    if (value) r.push({ text, value });
  };
  const threatened = attacked(after2, m.to, foe), covered = threatened && attacked(after2, m.to, me);
  const danger = !threatened ? 0 : covered ? 1 : 3;
  const captured = m.capture >= 0, enemyHalf = ownRank(m.to, me) >= 5, back = ownRank(m.to, me) < ownRank(m.from, me);
  add(covered ? "落點被攻擊，有同伴保護" : "落點被攻擊，沒人保護", danger);
  const ease = (n) => add(`${ROLE[p.role].name}不怕危險`, -Math.min(danger, n));
  add("可以吃掉敵子", captured ? -1 : 0);
  switch (p.role) {
    case "charger":
      if (round(s) <= 10) add("衝鋒手急著上場", -1);
      break;
    case "martyr":
      ease(1);
      if (captured) add("殉國者不愛殺人", 1);
      break;
    case "chaplain":
      if (captured) add("牧師不願動手", 1);
      break;
    case "ironwall":
      if (distance(m.from, m.to) > 3) add("鐵壁走不了太遠", 1);
      break;
    case "avenger":
      if (back) add("復仇女王不肯後退", 1);
      break;
    case "oathkeeper":
      if (captured && s.board[m.capture].kind === "P") add("守誓者不屑吃兵", 2);
      break;
    case "madhorse":
      ease(2);
      if (back) add("瘋馬討厭後退", 2);
      break;
    case "scholar":
      captured ? add("學者不愛動手", 1) : add("學者喜歡和平的走法", -1);
      break;
    case "zealot":
      if (attacked(after2, kingSquare(after2, foe), me)) add("狂信者能將軍", -3);
      break;
    case "gatekeeper":
      enemyHalf ? add("守門人不想離開家", 1) : ease(1);
      break;
    case "sieger":
      if (enemyHalf) add("攻城手想攻進敵營", -1);
      if (round(s) <= 10) add("攻城手還在準備", 1);
      break;
    case "strategist":
      if (danger) add("慎謀者不愛冒險", 1);
      break;
  }
  return { difficulty: Math.max(0, r.reduce((a, b) => a + b.value, 0)), reasons: r };
}
function orders(s) {
  const me = s.turn, check = inCheck(s), moves2 = [];
  for (const m of pseudo(s)) {
    const after2 = place(s.board, m);
    if (attacked(after2, kingSquare(after2, me), 1 - me)) continue;
    const j = judge(s, m, after2), p = s.board[m.from];
    const cost = check || p.kind === "K" ? 0 : Math.max(refuses(s, p) ? 1 : 0, j.difficulty - p.morale);
    const banned = refuses(s, p) && (check || m.capture >= 0);
    moves2.push({ ...m, ...j, cost, banned, allowed: !banned && cost <= s.orders[me] });
  }
  const loyal = moves2.some((m) => m.allowed) ? [] : moves2.filter((m) => !refuses(s, s.board[m.from])), rally = loyal.length > 0;
  for (const m of loyal) {
    m.cost = 0;
    m.allowed = true;
  }
  return { moves: moves2, check, rally };
}
function forecast(s, m) {
  const me = s.turn, r = play(s, { ...m, allowed: true }), was = new Map(s.board.flatMap((p) => p ? [[p.id, p]] : []));
  const strikes = r.state.board.filter((p) => !!p && p.color === me && onStrike(p) && !onStrike(was.get(p.id)));
  let doom = null;
  if (!result(r.state) && r.state.board.some((p) => p && p.color === me && p.morale < 2 && p.kind !== "K")) for (const x of orders(r.state).moves) {
    if (!x.allowed) continue;
    const n = play(r.state, x).state;
    if (inCheck(n) && result(n)?.reason === STRUCK) {
      doom = x;
      break;
    }
  }
  return { after: r.state, changes: r.changes, strikes, doom };
}
function positionKey(s) {
  const b = s.board.map((p) => p ? p.color ? p.kind.toLowerCase() : p.kind : ".").join("");
  const g = s.turn ? -1 : 1;
  const ep = s.ep >= 0 && [-1, 1].some((d) => {
    const x = file(s.ep) + d, y = rank(s.ep) - g;
    const p = on(x, y) ? s.board[y * 8 + x] : null;
    return p?.kind === "P" && p.color === s.turn;
  }) ? s.ep : -1;
  return b + s.turn + s.castle.map(Number).join("") + ep;
}
function play(s, m) {
  if (!m.allowed) throw new Error("這枚棋子叫不動");
  const me = s.turn, foe = 1 - me, events = [];
  const n = {
    ...s,
    board: s.board.map((p) => p ? { ...p } : null),
    castle: [...s.castle],
    orders: [...s.orders],
    seen: { ...s.seen },
    lost: [[...s.lost[0]], [...s.lost[1]]]
  };
  if (n.pass) {
    delete n.pass;
    events.push({ type: "pass", color: me, text: "用了神秘禮券，這一步沒有人罷工" });
  }
  const start = /* @__PURE__ */ new Map();
  for (const p of n.board) if (p) start.set(p.id, p.morale);
  const mover = n.board[m.from];
  const victim = m.capture >= 0 ? n.board[m.capture] : null;
  const who = (p) => `${ROLE[p.role].name}${p.name ? "「" + p.name + "」" : ""}`;
  const changes = [];
  const set = (p, to, why) => {
    if (p.kind === "K") return;
    const now = Math.max(0, Math.min(MAX_MORALE, to)), amount = now - p.morale;
    p.morale = now;
    if (amount) changes.push({ id: p.id, name: who(p), amount, now, why, color: p.color, at: -1 });
  };
  const shift2 = (p, d, why) => set(p, p.morale + d, why);
  if (m.cost) {
    n.orders[me] -= m.cost;
    events.push({ type: "force", color: me, text: `花 ${m.cost} 點王令，強迫${who(mover)}上路` });
  }
  if (victim) {
    n.lost[foe].push(victim);
    n.board[m.capture] = null;
    events.push({ type: "capture", color: me, text: `${who(mover)}在 ${square(m.capture)} 擊倒${who(victim)}` });
    const near = [];
    n.board.forEach((p, q) => {
      if (p && p.color === foe && p.kind !== "K" && distance(q, m.capture) <= 2) near.push([p, q]);
    });
    if (victim.role === "martyr") {
      near.forEach(([p]) => shift2(p, 1, `受到${who(victim)}殉國鼓舞`));
      n.orders[foe] = Math.min(MAX_ORDERS, n.orders[foe] + 1);
      events.push({ type: "martyr", color: foe, text: `${who(victim)}為國捐軀，國王得 1 點王令` });
    } else {
      const guard = (q) => n.board.some((p, z) => !!p && p.color === foe && (p.role === "ironwall" && distance(z, q) === 1 || p.role === "chaplain" && distance(z, q) <= 2));
      const calm = [];
      for (const [p, q] of near) {
        if (p.role === "avenger") shift2(p, 1, `要為${who(victim)}復仇`);
        else if (p.role === "veteran" || p.role === "loner" || guard(q)) {
          if (p.morale) calm.push(p);
        } else shift2(p, -1, `附近的${who(victim)}陣亡`);
      }
      if (calm.length) events.push({ type: "calm", color: foe, text: `${calm.map(who).join("、")}靠個性或同伴穩住，士氣沒有下降` });
    }
  }
  n.board[m.from] = null;
  n.board[m.to] = mover;
  mover.moved = true;
  if (m.special === "double") mover.dash = 1;
  if (m.special === "dash") {
    mover.dash = 2;
    events.push({ type: "dash", color: me, text: `${who(mover)}再次衝鋒兩格` });
  }
  if (m.special === "castle") {
    const short = m.to > m.from, a = short ? m.from + 3 : m.from - 4, z = short ? m.from + 1 : m.from - 1;
    n.board[z] = n.board[a];
    n.board[a] = null;
    n.board[z].moved = true;
    events.push({ type: "castle", color: me, text: "王車易位" });
  }
  if (m.cost) shift2(mover, -forceDrop(mover), "被王令強迫");
  if (victim) {
    const first = mover.role === "recruit" && !mover.kills;
    shift2(mover, first ? 2 : 1, first ? "第一次吃掉敵子" : "吃掉敵子");
    mover.kills++;
  }
  if (mover.role === "ambitious") shift2(mover, 1, "野心家每走一步都更有鬥志");
  if (mover.role === "zealot" && ownRank(m.to, me) < ownRank(m.from, me)) shift2(mover, -1, "狂信者不甘心後退");
  if (mover.role === "coward" && ownRank(m.to, me) === 5) set(mover, MAX_MORALE, "走到第五橫排，豁出去了");
  if (m.promo) {
    const old = mover.role, label = who(mover);
    mover.kind = m.promo;
    mover.role = COMMON[m.promo];
    set(mover, MAX_MORALE, "升變");
    events.push({ type: "promote", color: me, text: `${label}升變為${ROLE[mover.role].name}` });
    for (const p of n.board) if (p && p.color === me) {
      if (p.role === "ambitious") set(p, 0, "被別的兵搶先升變");
      else if (old === "ambitious" && p !== mover) shift2(p, 1, `${label}升變，全軍振奮`);
    }
  }
  const touch = (q) => q === m.from || q === m.to;
  if (touch(4)) n.castle[0] = n.castle[1] = false;
  if (touch(60)) n.castle[2] = n.castle[3] = false;
  if (touch(7)) n.castle[0] = false;
  if (touch(0)) n.castle[1] = false;
  if (touch(63)) n.castle[2] = false;
  if (touch(56)) n.castle[3] = false;
  n.ep = m.special === "double" || m.special === "dash" ? (m.from + m.to) / 2 : -1;
  n.half = victim || mover.born === "P" && s.board[m.from].kind === "P" ? 0 : s.half + 1;
  n.ply++;
  n.turn = foe;
  if (n.ply % PERIOD === 0) {
    n.orders = n.orders.map((o) => Math.min(MAX_ORDERS, o + 1));
    for (const p of n.board) if (p && p.kind !== "K" && p.morale < ROLE[p.role].base) shift2(p, 1, "過了 5 回合，低落的士氣恢復");
    events.push({ type: "period", text: `第 ${n.ply / 2} 回合結束，雙方各得 1 點王令` });
    if (n.ply === 20) {
      for (const p of n.board) if (p?.role === "charger" && !p.moved) shift2(p, -1, "前 10 回合都沒出動，等得不耐煩");
    }
  }
  for (const p of n.board) if (p && onStrike(p) && start.get(p.id) > 0) events.push({ type: "strike", color: p.color, text: `${who(p)}士氣歸零，罷工了` });
  const key = positionKey(n);
  n.seen[key] = (n.seen[key] ?? 0) + 1;
  for (const c of changes) c.at = n.board.findIndex((p) => p?.id === c.id);
  const deltas = [];
  for (const p of n.board) if (p && p.morale !== start.get(p.id)) deltas.push({ id: p.id, amount: p.morale - start.get(p.id) });
  return { state: n, events, deltas, changes };
}
function result(s, o = orders(s)) {
  if (!o.moves.length) return o.check ? { winner: 1 - s.turn, reason: "將死" } : { winner: null, reason: "逼和" };
  if (!o.moves.some((m) => m.allowed)) return o.check ? { winner: 1 - s.turn, reason: STRUCK } : { winner: null, reason: "剩下的棋子都在罷工，無子可走" };
  if (s.half >= 100) return { winner: null, reason: "50 回合沒有吃子或動兵" };
  if (s.seen[positionKey(s)] >= 3) return { winner: null, reason: "同一局面出現三次" };
  const rest = [];
  s.board.forEach((p, q) => {
    if (p && p.kind !== "K") rest.push([p, q]);
  });
  const shade = (q) => (file(q) + rank(q)) % 2;
  if (!rest.length || rest.length === 1 && "NB".includes(rest[0][0].kind) || rest.every(([p, q]) => p.kind === "B" && shade(q) === shade(rest[0][1])))
    return { winner: null, reason: "雙方子力都不足以將死" };
  return null;
}
function notation(s, m, next) {
  const p = s.board[m.from], to = square(m.to), take = m.capture >= 0 ? "x" : "", r = result(next);
  const tail = r?.winner != null ? "#" : inCheck(next) ? "+" : "";
  if (m.special === "castle") return (m.to > m.from ? "O-O" : "O-O-O") + tail;
  if (p.kind === "P") return (take ? square(m.from)[0] + "x" : "") + to + (m.promo ? "=" + m.promo : "") + tail;
  const twins = orders(s).moves.filter((x) => x.to === m.to && x.from !== m.from && s.board[x.from].kind === p.kind).map((x) => x.from), at = square(m.from);
  const mark = !twins.length ? "" : twins.every((q) => file(q) !== file(m.from)) ? at[0] : twins.every((q) => rank(q) !== rank(m.from)) ? at[1] : at;
  return p.kind + mark + take + to + tail;
}

// rules/ai-deep.ts
var P = 1;
var N = 2;
var B = 3;
var Q = 5;
var K = 6;
var KIND = "-PNBRQK";
var DOUBLE = 1;
var DASH = 2;
var EP = 3;
var CASTLE = 4;
var RID = {};
var BASE = new Int8Array(32);
var COMMON2 = new Int8Array(8);
ROLES.forEach((r, i) => {
  RID[r.id] = i + 1;
  BASE[i + 1] = r.base;
});
for (let k = 1; k <= 6; k++) COMMON2[k] = RID[COMMON[KIND[k]]];
var { recruit, charger, coward, martyr, veteran, ambitious, loner, oathkeeper, madhorse, scholar, chaplain, zealot, gatekeeper, sieger, ironwall, strategist, avenger } = RID;
var M1 = 1 << 9;
var MORALE = 7 << 9;
var MOVED = 1 << 12;
var KILLED = 1 << 13;
var TOP = MAX_MORALE;
var moraleOf = (p) => p >> 9 & 7;
var roleOf = (p) => p >> 4 & 31;
var shift = (p, d) => {
  const m = moraleOf(p) + d;
  return p & ~MORALE | (m < 0 ? 0 : m > TOP ? TOP : m) * M1;
};
var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
var RAY = [];
var HOP = [];
var STEP = [];
var NEAR = [];
var LINE = new Uint8Array(4096);
var DIST = new Uint8Array(4096);
for (let q = 0; q < 64; q++) {
  const x = q & 7, y = q >> 3, at = (a, b) => a >= 0 && a < 8 && b >= 0 && b < 8 ? b * 8 + a : -1;
  RAY[q] = DIRS.map(([a, b]) => {
    const l = [];
    for (let i = 1, t; (t = at(x + a * i, y + b * i)) >= 0; i++) {
      l.push(t);
      LINE[q * 64 + t] = 1;
    }
    return l;
  });
  HOP[q] = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].map(([a, b]) => at(x + a, y + b)).filter((t) => t >= 0);
  STEP[q] = DIRS.map(([a, b]) => at(x + a, y + b)).filter((t) => t >= 0);
  NEAR[q] = [];
  for (let t = 0; t < 64; t++) {
    DIST[q * 64 + t] = distance(q, t);
    if (distance(q, t) <= 2) NEAR[q].push(t);
  }
}
var blank = () => ({ b: new Int32Array(64), turn: 0, castle: 0, ep: -1, half: 0, ply: 0, o0: 0, o1: 0, k0: 0, k1: 0, rep: 0, h1: 0, h2: 0 });
var mix = (h, x) => {
  h = Math.imul(h ^ x, 1540483477);
  return h ^ h >>> 15;
};
var Z = new Int32Array(64 * 16);
{
  let x = 625341585;
  for (let i = 0; i < Z.length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    Z[i] = x;
  }
}
function sign(s) {
  const b = s.b;
  let rep = 0, h1 = 17, h2 = 91;
  for (let q = 0; q < 64; q++) {
    const p = b[q];
    if (p) {
      rep ^= Z[q * 16 + (p & 15)];
      h1 = mix(h1, p * 64 + q);
      h2 = Math.imul(h2 + p, 461845907) ^ h2 >>> 13 ^ q;
    }
  }
  let ep = -1;
  if (s.ep >= 0) {
    const x = s.ep & 7, r = s.ep + (s.turn ? 8 : -8), mine = P | s.turn << 3;
    if (x > 0 && (b[r - 1] & 15) === mine || x < 7 && (b[r + 1] & 15) === mine) ep = s.ep;
  }
  s.rep = mix(mix(rep, s.turn | s.castle << 1), ep + 1);
  const rest = s.turn | s.castle << 1 | s.ep + 1 << 5 | s.o0 << 12 | s.o1 << 15 | s.ply % 10 << 18 | Math.min(s.ply, 21) << 22;
  s.h1 = mix(h1, rest);
  s.h2 = mix(h2, rest ^ 1013904242);
}
function repOf(key) {
  let rep = 0;
  for (let q = 0; q < 64; q++) {
    const c = key[q];
    if (c !== ".") {
      const k = KIND.indexOf(c.toUpperCase());
      rep ^= Z[q * 16 + (k | (c === c.toUpperCase() ? 0 : 8))];
    }
  }
  const castle = [65, 66, 67, 68].reduce((n, i, j) => n | +key[i] << j, 0);
  return mix(mix(rep, +key[64] | castle << 1), +key.slice(69) + 1);
}
function pack(s, n = blank()) {
  s.board.forEach((p, q) => {
    n.b[q] = p ? KIND.indexOf(p.kind) | p.color << 3 | RID[p.role] << 4 | p.morale << 9 | (p.moved ? MOVED : 0) | (p.kills ? KILLED : 0) | p.dash << 14 : 0;
    if (p?.kind === "K") {
      if (p.color) n.k1 = q;
      else n.k0 = q;
    }
  });
  n.turn = s.turn;
  n.castle = s.castle.reduce((a, c, i) => a | +c << i, 0);
  n.ep = s.ep;
  n.half = s.half;
  n.ply = s.ply;
  n.o0 = s.orders[0];
  n.o1 = s.orders[1];
  sign(n);
  return n;
}
function attacked2(b, q, by) {
  const c = by << 3, x = q & 7, back = by ? q + 8 : q - 8;
  if (back >= 0 && back < 64 && (x > 0 && (b[back - 1] & 15) === (P | c) || x < 7 && (b[back + 1] & 15) === (P | c))) return true;
  const hop = HOP[q];
  for (let i = 0; i < hop.length; i++) if ((b[hop[i]] & 15) === (N | c)) return true;
  const rays = RAY[q];
  for (let d = 0; d < 8; d++) {
    const ray = rays[d], slide = d < 4 ? 4 : B;
    for (let i = 0; i < ray.length; i++) {
      const p = b[ray[i]] & 15;
      if (!p) continue;
      if ((p & 8) === c) {
        const k = p & 7;
        if (k === Q || k === slide || k === K && !i) return true;
      }
      break;
    }
  }
  return false;
}
var checked = (s) => attacked2(s.b, s.turn ? s.k1 : s.k0, 1 - s.turn);
var legal = 0;
function moves(s, out, check, noisy = false) {
  const b = s.b, me = s.turn, mine = me << 3, foe = 1 - me, g = me ? -8 : 8, purse = me ? s.o1 : s.o0, king = me ? s.k1 : s.k0, early = s.ply < 20;
  let n = 0, held = 0;
  legal = 0;
  const add = (from, to, cap, promo, special) => {
    const p = b[from], kind = p & 7;
    const free = check || kind === K, risky = check || kind === K || special === EP || LINE[king * 64 + from] === 1;
    const role = roleOf(p), row = me ? 8 - (to >> 3) : (to >> 3) + 1, was = me ? 8 - (from >> 3) : (from >> 3) + 1;
    let other = cap >= 0 ? -1 : 0, ease = 0;
    if (!free) switch (role) {
      case charger:
        if (early) other--;
        break;
      case martyr:
        ease = 1;
        if (cap >= 0) other++;
        break;
      case chaplain:
        if (cap >= 0) other++;
        break;
      case ironwall:
        if (DIST[from * 64 + to] > 3) other++;
        break;
      case avenger:
        if (row < was) other++;
        break;
      case oathkeeper:
        if (cap >= 0 && (b[cap] & 7) === P) other += 2;
        break;
      case madhorse:
        ease = 2;
        if (row < was) other += 2;
        break;
      case scholar:
        other += cap >= 0 ? 1 : -1;
        break;
      case gatekeeper:
        if (row >= 5) other++;
        else ease = 1;
        break;
      case sieger:
        if (row >= 5) other--;
        if (early) other++;
        break;
    }
    const m = moraleOf(p), strike = kind !== K && !m, sure = free || !strike && other + (role === strategist ? 4 : 3) <= m;
    let cost = 0;
    if (risky || !sure) {
      const eaten = cap >= 0 ? b[cap] : 0;
      if (cap >= 0) b[cap] = 0;
      b[to] = promo ? p & ~7 | promo : p;
      b[from] = 0;
      let rook = -1, home = -1;
      if (special === CASTLE) {
        home = to > from ? from + 3 : from - 4;
        rook = to > from ? from + 1 : from - 1;
        b[rook] = b[home];
        b[home] = 0;
      }
      const bad = risky && attacked2(b, kind === K ? to : king, foe);
      if (!bad && !sure) {
        const danger = attacked2(b, to, foe) ? attacked2(b, to, me) ? 1 : 3 : 0;
        let d = danger + other - Math.min(danger, ease);
        if (role === strategist && danger) d++;
        if (role === zealot && d > m && attacked2(b, me ? s.k0 : s.k1, me)) d -= 3;
        cost = Math.max(strike ? 1 : 0, d - m);
      }
      if (rook >= 0) {
        b[home] = b[rook];
        b[rook] = 0;
      }
      b[from] = p;
      b[to] = 0;
      if (cap >= 0) b[cap] = eaten;
      if (bad) return;
    }
    legal++;
    const mv = from | to << 6 | cap + 1 << 12 | promo << 19 | special << 22;
    if (strike && (check || cap >= 0)) return;
    if (cost <= purse) out[n++] = mv | cost << 25;
    else if (!n && !strike) out[held++] = mv;
  };
  for (let q = 0; q < 64; q++) {
    const p = b[q];
    if (!p || (p & 8) !== mine) continue;
    const kind = p & 7;
    if (kind === P) {
      const one = q + g, x = q & 7, last = one >> 3 === (me ? 0 : 7), row = me ? 7 - (q >> 3) : q >> 3;
      const push = (to, cap, sp) => {
        if (!last) add(q, to, cap, 0, sp);
        else for (let k = Q; k >= N; k--) if (!noisy || k === Q) add(q, to, cap, k, 0);
      };
      if (!b[one]) {
        if (!noisy || last) push(one, -1, 0);
        const two = one + g;
        if (!noisy && two >= 0 && two < 64 && !b[two]) {
          if (row === 1) add(q, two, -1, 0, DOUBLE);
          else if (roleOf(p) === charger && (p >> 14 & 3) === 1 && early && row + 2 < 7) add(q, two, -1, 0, DASH);
        }
      }
      for (let d = -1; d <= 1; d += 2) if (x + d >= 0 && x + d < 8) {
        const t = one + d;
        if (b[t]) {
          if ((b[t] & 8) !== mine) push(t, t, 0);
        } else if (t === s.ep) add(q, t, t - g, 0, EP);
      }
    } else if (kind === N || kind === K) {
      const l = kind === N ? HOP[q] : STEP[q];
      for (let i = 0; i < l.length; i++) {
        const t = l[i], o = b[t];
        if (!o) {
          if (!noisy) add(q, t, -1, 0, 0);
        } else if ((o & 8) !== mine) add(q, t, t, 0, 0);
      }
      if (kind === K && !noisy && !check) {
        const r = me * 56, c = s.castle >> me * 2;
        if (c & 1 && !b[r + 5] && !b[r + 6] && !attacked2(b, r + 5, foe)) add(q, r + 6, -1, 0, CASTLE);
        if (c & 2 && !b[r + 1] && !b[r + 2] && !b[r + 3] && !attacked2(b, r + 3, foe)) add(q, r + 2, -1, 0, CASTLE);
      }
    } else for (let d = kind === B ? 4 : 0, e = kind === 4 ? 4 : 8; d < e; d++) {
      const ray = RAY[q][d];
      for (let i = 0; i < ray.length; i++) {
        const t = ray[i], o = b[t];
        if (!o) {
          if (!noisy) add(q, t, -1, 0, 0);
          continue;
        }
        if ((o & 8) !== mine) add(q, t, t, 0, 0);
        break;
      }
    }
  }
  return n || (noisy ? 0 : held);
}
function play2(s, m, n) {
  const from = m & 63, to = m >> 6 & 63, cap = (m >> 12 & 127) - 1, promo = m >> 19 & 7, special = m >> 22 & 7, cost = m >> 25 & 15;
  const b = n.b, me = s.turn, foe = 1 - me << 3;
  b.set(s.b);
  n.o0 = s.o0;
  n.o1 = s.o1;
  n.k0 = s.k0;
  n.k1 = s.k1;
  if (cost) {
    if (me) n.o1 -= cost;
    else n.o0 -= cost;
  }
  let p = b[from];
  const kind = p & 7, role = roleOf(p), eaten = cap >= 0 ? b[cap] : 0;
  if (eaten) {
    b[cap] = 0;
    const near = NEAR[cap], hero = roleOf(eaten) === martyr;
    if (hero) {
      if (me) n.o0 = Math.min(MAX_ORDERS, n.o0 + 1);
      else n.o1 = Math.min(MAX_ORDERS, n.o1 + 1);
    }
    for (let i = 0; i < near.length; i++) {
      const q = near[i], v = b[q];
      if (!v || (v & 8) !== foe || (v & 7) === K) continue;
      const r = roleOf(v);
      if (hero || r === avenger) {
        b[q] = shift(v, 1);
        continue;
      }
      if (r === veteran || r === loner) continue;
      let guard = false;
      const l = NEAR[q];
      for (let j = 0; j < l.length && !guard; j++) {
        const w = b[l[j]];
        if (w && (w & 8) === foe) {
          const z = roleOf(w);
          guard = z === chaplain || z === ironwall && DIST[q * 64 + l[j]] === 1;
        }
      }
      if (!guard) b[q] = shift(v, -1);
    }
  }
  b[from] = 0;
  if (kind === K) {
    if (me) n.k1 = to;
    else n.k0 = to;
  }
  if (special === DOUBLE) p = p & ~(3 << 14) | 1 << 14;
  else if (special === DASH) p = p & ~(3 << 14) | 2 << 14;
  if (special === CASTLE) {
    const a = to > from ? from + 3 : from - 4, z = to > from ? from + 1 : from - 1;
    b[z] = b[a] | MOVED;
    b[a] = 0;
  }
  if (kind !== K) {
    if (cost) p = shift(p, role === veteran ? -2 : -1);
    if (eaten) p = shift(p, role === recruit && !(p & KILLED) ? 2 : 1);
    const row = me ? 8 - (to >> 3) : (to >> 3) + 1;
    if (role === ambitious) p = shift(p, 1);
    else if (role === zealot && (me ? to > from && to >> 3 > from >> 3 : to >> 3 < from >> 3)) p = shift(p, -1);
    else if (role === coward && row === 5) p = shift(p, 8);
  }
  if (eaten) p |= KILLED;
  p |= MOVED;
  if (promo) {
    p = p & ~(7 | 31 << 4 | MORALE) | promo | COMMON2[promo] << 4 | TOP * M1;
    for (let q = 0; q < 64; q++) {
      const v = b[q];
      if (v && (v & 8) === me << 3) {
        if (roleOf(v) === ambitious) b[q] = v & ~MORALE;
        else if (role === ambitious && (v & 7) !== K) b[q] = shift(v, 1);
      }
    }
  }
  b[to] = p;
  let c = s.castle;
  if (c) {
    if (from === 4 || to === 4) c &= ~3;
    if (from === 60 || to === 60) c &= ~12;
    if (from === 7 || to === 7) c &= ~1;
    if (from === 0 || to === 0) c &= ~2;
    if (from === 63 || to === 63) c &= ~4;
    if (from === 56 || to === 56) c &= ~8;
  }
  n.castle = c;
  n.ep = special === DOUBLE || special === DASH ? from + to >> 1 : -1;
  n.half = eaten || kind === P ? 0 : s.half + 1;
  n.ply = s.ply + 1;
  n.turn = 1 - me;
  if (n.ply % PERIOD === 0) {
    n.o0 = Math.min(MAX_ORDERS, n.o0 + 1);
    n.o1 = Math.min(MAX_ORDERS, n.o1 + 1);
    for (let q = 0; q < 64; q++) {
      let v = b[q];
      if (!v || (v & 7) === K) continue;
      if (moraleOf(v) < BASE[roleOf(v)]) v += M1;
      if (n.ply === 20 && roleOf(v) === charger && !(v & MOVED)) v = shift(v, -1);
      b[q] = v;
    }
  }
  sign(n);
}
var VALUE = [0, 100, 325, 335, 500, 950, 0];
var PHASE = [0, 0, 1, 1, 2, 4, 0];
var WEIGHT = {
  order: 22,
  // 士氣 0 到 3：越低越叫不動，越大的棋子叫不動損失越大
  mood: [[0, 0, 0, 0], [-10, -5, 0, 5], [-26, -12, 0, 8], [-26, -12, 0, 8], [-28, -13, 0, 9], [-48, -22, 0, 14]],
  passed: [0, 5, 8, 16, 34, 62, 105, 0],
  shield: 9,
  open: 14,
  pair: 28,
  lone: 11,
  twin: 10
};
var files = [new Int8Array(10), new Int8Array(10)];
var far = [new Int8Array(10), new Int8Array(10)];
var PST = new Int16Array(7 * 64);
for (let q = 0; q < 64; q++) {
  const x = q & 7, y = q >> 3, mid = Math.min(x, 7 - x) + Math.min(y, 7 - y);
  PST[64 + q] = [0, 0, 2, 7, 14, 24, 40, 0][y] + (x === 3 || x === 4 ? [0, -16, 4, 16, 16, 10, 0, 0][y] : 0);
  PST[128 + q] = mid * 9 - 30 - (y === 0 ? 6 : 0);
  PST[192 + q] = mid * 5 - 12 - (y === 0 ? 9 : 0);
  PST[256 + q] = (y === 6 ? 20 : 0) + (x === 3 || x === 4 ? 6 : 0);
  PST[320 + q] = mid * 2 - 4;
}
var SIEGE = Int16Array.from({ length: 64 }, (_, n) => Math.min(420, Math.round(n * n / 2.6)));
var FORCE = [0, 0, 2, 2, 3, 4, 0];
var heat = new Int16Array(2);
var crowd = new Int8Array(2);
function judge2(s, sharp = false) {
  const b = s.b, W = WEIGHT;
  let v = (s.o0 - s.o1) * W.order, phase = 0, men = 0, bw = 0, bb = 0;
  if (sharp) {
    heat.fill(0);
    crowd.fill(0);
  }
  files[0].fill(0);
  files[1].fill(0);
  far[0].fill(-1);
  far[1].fill(-1);
  for (let q = 0; q < 64; q++) {
    const p = b[q];
    if (!p) continue;
    const k = p & 7, c = p >> 3 & 1;
    phase += PHASE[k];
    if (k !== K) men += k === P || k > B ? 9 : 1;
    if (k === B) c ? bb++ : bw++;
    if (k === P) {
      const x = (q & 7) + 1, y = c ? 7 - (q >> 3) : q >> 3;
      files[c][x]++;
      far[c][x] = Math.max(far[c][x], 7 - y);
    }
  }
  if (men < 2) return 0;
  const late = Math.max(0, 24 - phase) / 24;
  for (let q = 0; q < 64; q++) {
    const p = b[q];
    if (!p) continue;
    const k = p & 7, c = p >> 3 & 1, at = c ? q ^ 56 : q, x = (q & 7) + 1, y = at >> 3;
    let n;
    if (k === K) {
      let safe = y ? -26 * y : x > 6 || x < 4 ? 26 : 0;
      const f = c ? -8 : 8, own = P | c << 3;
      if (y < 2) {
        for (let d = -1; d <= 1; d++) if (x + d > 0 && x + d < 9) {
          if ((b[q + f + d] & 15) === own || (b[q + 2 * f + d] & 15) === own) safe += W.shield;
          else if (!files[c][x + d]) safe -= W.shield;
        }
      }
      const mid = Math.min(x - 1, 8 - x) + Math.min(y, 7 - y);
      n = safe * (1 - late) + (mid * 10 - 25) * late;
    } else {
      n = VALUE[k] + PST[k * 64 + at] + W.mood[k][moraleOf(p)];
      if (k === P) {
        const e = far[1 - c];
        if (e[x - 1] <= y && e[x] <= y && e[x + 1] <= y) n += W.passed[y] * (0.6 + 0.8 * late);
        if (!files[c][x - 1] && !files[c][x + 1]) n -= W.lone;
        if (files[c][x] > 1) n -= W.twin;
      } else if (k === 4 && !files[c][x]) n += files[1 - c][x] ? W.open / 2 : W.open;
      else if (k !== 4) {
        let r = 0;
        if (k === N) {
          const l = HOP[q];
          for (let i = 0; i < l.length; i++) if (!b[l[i]] || (b[l[i]] >> 3 & 1) !== c) r++;
          n += (r - 4) * 3;
        } else {
          for (let d = 4; d < 8; d++) {
            const l = RAY[q][d];
            for (let i = 0; i < l.length; i++) {
              r++;
              if (b[l[i]]) break;
            }
          }
          n += (r - 6) * (k === B ? 4 : 1);
        }
      }
      if (sharp && k !== P) {
        const o = c ? s.k0 : s.k1, own = P | 1 - c << 3, back = c ? q - 8 : q + 8, z = q & 7;
        let hit = 0, r = 0;
        if (k === N) {
          const l = HOP[q];
          for (let i = 0; i < l.length; i++) if (DIST[l[i] * 64 + o] <= 1) hit++;
        } else for (let d = k === B ? 4 : 0, e = k === 4 ? 4 : 8; d < e; d++) {
          const l = RAY[q][d];
          for (let i = 0; i < l.length; i++) {
            r++;
            if (DIST[l[i] * 64 + o] <= 1) hit++;
            if (b[l[i]]) break;
          }
        }
        if (k === 4) n += (r - 7) * (late > 0.5 ? 4 : 2);
        if (hit && moraleOf(p)) {
          crowd[c]++;
          heat[c] += FORCE[k] * Math.min(hit, 3);
        }
        if (back >= 0 && back < 64 && (z > 0 && (b[back - 1] & 15) === own && moraleOf(b[back - 1]) || z < 7 && (b[back + 1] & 15) === own && moraleOf(b[back + 1]))) n -= k < 4 ? 28 : 42;
      }
    }
    v += c ? -n : n;
  }
  v += ((bw > 1 ? 1 : 0) - (bb > 1 ? 1 : 0)) * W.pair;
  if (sharp) {
    for (let c = 0; c < 2; c++) if (crowd[c] > 1) v += (c ? -1 : 1) * SIEGE[Math.min(63, heat[c])] * (1 - late * 0.7);
    return Math.round(s.turn ? -v : v) + 10;
  }
  return Math.round(s.turn ? -v : v);
}
var Late = class extends Error {
};
var MATE = 1e5;
var DEEP = 60;
var table = (size) => ({ size, key: new Int32Array(size), move: new Int32Array(size), score: new Int32Array(size), info: new Int16Array(size), ply: 99999 });
var plain = null;
var keen = null;
var LESS = Array.from({ length: 64 }, (_, d) => Array.from({ length: 64 }, (_2, i) => d && i ? Math.floor(0.6 + Math.log(d) * Math.log(i) / 2.1) : 0));
var stack = Array.from({ length: DEEP + 4 }, blank);
var lists = stack.map(() => []);
var ranks = stack.map(() => []);
function dig(root, ms, random, wobble = 5, sharp = false) {
  const T = sharp ? keen ??= table(1 << 20) : plain ??= table(1 << 19), { key: tKey, move: tMove, score: tScore, info: tInfo, size: SIZE } = T;
  if (!sharp || root.ply < T.ply) tInfo.fill(0);
  T.ply = root.ply;
  const end = Date.now() + ms, seen = new Map(Object.entries(root.seen).map(([k2, n]) => [repOf(k2), n])), good = new Int32Array(8192), killers = new Int32Array(2 * (DEEP + 4)), replies = new Int32Array(8192), line = new Int32Array(DEEP + 4);
  pack(root, stack[0]);
  let nodes = 0;
  const tick = () => {
    if (++nodes % 512 === 0 && Date.now() > end) throw new Late();
  };
  const again = (at) => {
    const s = stack[at];
    for (let i = at - 2; i >= 0 && i >= at - s.half; i -= 2) if (stack[i].rep === s.rep) return true;
    return (seen.get(s.rep) ?? 0) >= 2;
  };
  function rank2(at, n, first) {
    const l = lists[at], r = ranks[at], b = stack[at].b;
    for (let i = 0; i < n; i++) {
      const m = l[i], cap = m >> 12 & 127, cost = m >> 25 & 15;
      r[i] = m === first ? 1e9 : cap ? 1e7 + VALUE[b[cap - 1] & 7] * 16 - VALUE[b[m & 63] & 7] - cost * 300 : m >> 19 & 4 ? 9e6 : m === killers[at * 2] ? 8e6 : m === killers[at * 2 + 1] ? 7e6 : sharp && at && m === replies[line[at - 1] & 4095 | stack[at].turn << 12] ? 6e6 : good[m & 4095 | stack[at].turn << 12] - cost * 50;
    }
  }
  const take = (at, i, n) => {
    const l = lists[at], r = ranks[at];
    let j = i;
    for (let k2 = i + 1; k2 < n; k2++) if (r[k2] > r[j]) j = k2;
    if (j !== i) {
      const a = l[i], c = r[i];
      l[i] = l[j];
      r[i] = r[j];
      l[j] = a;
      r[j] = c;
    }
    return l[i];
  };
  function quiet(at, a, b) {
    tick();
    const s = stack[at], check = checked(s);
    let still = -Infinity;
    if (!check || at >= DEEP) {
      still = judge2(s, sharp);
      if (still >= b || at >= DEEP) return still;
      if (still > a) a = still;
    }
    const n = moves(s, lists[at], check, !check);
    if (check && !n) return at - MATE;
    rank2(at, n, 0);
    let top = still;
    for (let i = 0; i < n; i++) {
      const m = take(at, i, n), cap = m >> 12 & 127;
      if (!check && !(m >> 19 & 7) && still + VALUE[s.b[cap - 1] & 7] + 150 < a) continue;
      if (sharp && !check && !(m >> 19 & 7) && VALUE[s.b[cap - 1] & 7] + 60 < VALUE[s.b[m & 63] & 7] && guarded(s, m >> 6 & 63)) continue;
      play2(s, m, stack[at + 1]);
      const v = -quiet(at + 1, -b, -a);
      if (v > top) {
        top = v;
        if (v > a) a = v;
        if (v >= b) return v;
      }
    }
    return top;
  }
  function search(at, depth, a, b, pass) {
    const s = stack[at];
    if (s.half >= 100 || again(at)) return 0;
    const check = checked(s);
    if (check) depth++;
    if (depth <= 0 || at >= DEEP) return quiet(at, a, b);
    tick();
    const slot = s.h1 & SIZE - 1, wide = b - a > 1;
    let first = 0;
    if (tInfo[slot] && tKey[slot] === s.h2) {
      first = tMove[slot];
      const d = tInfo[slot] >> 2, f = tInfo[slot] & 3;
      let v = tScore[slot];
      if (v > MATE - 500) v -= at;
      else if (v < 500 - MATE) v += at;
      if (!wide && d >= depth && s.half < 80 && (f === 1 || f === 2 && v >= b || f === 3 && v <= a)) return v;
    }
    const still = check ? -Infinity : judge2(s, sharp);
    if (!wide && !check && Math.abs(b) < MATE - 500) {
      if (depth <= (sharp ? 6 : 3) && still - (sharp ? 85 : 110) * depth >= b) return still;
      if (pass && depth >= 3 && still >= b && heavy(s)) {
        const t = stack[at + 1];
        t.b.set(s.b);
        t.turn = 1 - s.turn;
        t.castle = s.castle;
        t.ep = -1;
        t.half = 0;
        t.ply = s.ply;
        t.o0 = s.o0;
        t.o1 = s.o1;
        t.k0 = s.k0;
        t.k1 = s.k1;
        sign(t);
        line[at] = 0;
        if (-search(at + 1, depth - 3 - (depth >> 2) - (sharp ? Math.min(2, Math.floor((still - b) / 200)) : 0), -b, 1 - b, false) >= b) return b;
      }
    }
    if (sharp && !first && depth >= 4) depth--;
    const n = moves(s, lists[at], check);
    if (!n) return check ? at - MATE : 0;
    rank2(at, n, first);
    let tried = 0;
    let top = -Infinity, pick = 0, kind = 3;
    for (let i = 0; i < n; i++) {
      const m = take(at, i, n), calm = !(m >> 12 & 127) && !(m >> 19 & 7);
      if (calm && !check && !wide && depth <= 2 && i > 0 && top > 500 - MATE && still + 120 * depth <= a) continue;
      if (sharp && calm && !check && !wide && top > 500 - MATE) {
        if (depth <= 4 && tried >= 4 + depth * depth) continue;
        if (depth <= 5 && i > 0 && still + 90 + 90 * depth <= a) continue;
      }
      if (calm) tried++;
      play2(s, m, stack[at + 1]);
      line[at] = m;
      let v;
      if (!i) v = -search(at + 1, depth - 1, -b, -a, true);
      else {
        let less = calm && !check && depth >= 3 && i >= 3 ? 1 + (i >= 10 ? 1 : 0) + (depth >= 6 && i >= 6 ? 1 : 0) : 0;
        if (less && wide) less--;
        if (sharp && calm && !check && depth >= 3 && i >= 2) {
          const g = good[m & 4095 | s.turn << 12];
          less = LESS[Math.min(63, depth)][Math.min(63, i)] - (wide ? 1 : 0) - (ranks[at][i] >= 6e6 || g > 2e3 ? 1 : 0) + (g < 0 ? 1 : 0);
          less = Math.max(0, Math.min(depth - 2, less));
        }
        v = -search(at + 1, depth - 1 - less, -a - 1, -a, true);
        if (v > a && less) v = -search(at + 1, depth - 1, -a - 1, -a, true);
        if (v > a && v < b) v = -search(at + 1, depth - 1, -b, -a, true);
      }
      if (v > top) {
        top = v;
        pick = m;
        if (v > a) {
          a = v;
          kind = 1;
        }
        if (v >= b) {
          kind = 2;
          if (calm) {
            if (killers[at * 2] !== m) {
              killers[at * 2 + 1] = killers[at * 2];
              killers[at * 2] = m;
            }
            const g = m & 4095 | s.turn << 12;
            good[g] += depth * depth;
            if (sharp) {
              if (at) replies[line[at - 1] & 4095 | s.turn << 12] = m;
              for (let j = 0; j < i; j++) {
                const o = lists[at][j];
                if (!(o >> 12 & 127) && !(o >> 19 & 7)) good[o & 4095 | s.turn << 12] -= depth * depth;
              }
            }
            if (good[g] > 5e6) for (let j = 0; j < 8192; j++) good[j] >>= 1;
          }
          break;
        }
      }
    }
    tKey[slot] = s.h2;
    tMove[slot] = pick;
    tInfo[slot] = depth << 2 | kind;
    tScore[slot] = top > MATE - 500 ? top + at : top < 500 - MATE ? top - at : top;
    return top;
  }
  const count = moves(stack[0], lists[0], checked(stack[0]));
  let list = lists[0].slice(0, count).map((m) => ({ m, r: Math.floor(random() * wobble), v: 0 })), done = 0;
  rank2(0, count, 0);
  const start = new Map(list.map((x, i) => [x.m, ranks[0][i]]));
  list.sort((x, y) => start.get(y.m) - start.get(x.m));
  let best = list[0];
  for (let depth = 1; depth < 40; depth++) {
    let top = -Infinity, lead = null;
    try {
      for (const x of list) {
        play2(stack[0], x.m, stack[1]);
        line[0] = x.m;
        let v;
        if (!lead) v = -search(1, depth - 1, -Infinity, Infinity, true);
        else {
          const a = top - x.r;
          v = -search(1, depth - 1, -a - 1, -a, true);
          if (v > a) v = -search(1, depth - 1, -Infinity, -a, true);
        }
        if (v + x.r > top) {
          top = v + x.r;
          lead = x;
          x.v = v;
        }
      }
    } catch (e) {
      if (!(e instanceof Late)) throw e;
      if (lead) best = lead;
      break;
    }
    best = lead;
    done = depth;
    list = [best, ...list.filter((x) => x !== best)];
    if (Math.abs(best.v) > MATE - 500 || count === 1 || Date.now() > end - ms * (sharp ? 0.3 : 0.4)) break;
  }
  const k = best.m >> 19 & 7;
  return { from: best.m & 63, to: best.m >> 6 & 63, promo: k ? KIND[k] : void 0, score: best.v, depth: done, nodes };
}
function guarded(s, q) {
  const back = s.turn ? q - 8 : q + 8, own = P | 1 - s.turn << 3, x = q & 7;
  return back >= 0 && back < 64 && (x > 0 && (s.b[back - 1] & 15) === own || x < 7 && (s.b[back + 1] & 15) === own);
}
function heavy(s) {
  for (let q = 0; q < 64; q++) {
    const p = s.b[q];
    if (p && (p >> 3 & 1) === s.turn && (p & 7) > P && (p & 7) < K) return true;
  }
  return false;
}

// rules/review.ts
var NAME = { P: "兵", N: "騎士", B: "主教", R: "城堡", Q: "皇后", K: "國王" };
var chance = (v) => 1 / (1 + Math.exp(-Math.max(-3e3, Math.min(3e3, v)) / 260));
function look(s, ms) {
  const o = orders(s), r = result(s, o);
  if (r) return { score: r.winner === null ? 0 : r.winner === s.turn ? 1e5 : -1e5, move: null };
  const d = dig(s, ms, () => 0, 1);
  return { score: d.score, move: o.moves.find((m) => m.allowed && m.from === d.from && m.to === d.to && m.promo === d.promo) };
}
var shaken = (r, c) => {
  const l = r.changes.filter((x) => x.color === c && x.amount < 0);
  return { men: new Set(l.map((x) => x.id)).size, off: l.filter((x) => !x.now).length };
};
function sums(history, moves2) {
  const out = [0, 1].map(() => ({ moves: 0, takes: 0, spent: 0, forced: 0, worth: 0, struck: 0, caused: 0 }));
  moves2.forEach((m, i) => {
    const me = history[i].turn, x = out[me];
    x.moves++;
    if (m.capture >= 0) x.takes++;
    if (m.cost) {
      x.spent += m.cost;
      x.forced++;
      x.worth++;
    }
    for (const e of play(history[i], m).events) if (e.type === "strike") {
      out[e.color].struck++;
      if (e.color !== me) x.caused++;
    }
  });
  return out;
}
function explain(s, m, next, best, reply) {
  const me = s.turn, foe = 1 - me, his = ["白方", "黑方"][foe], mover = s.board[m.from], who = ROLE[mover.role].name;
  const back = reply ? play(next.state, reply) : null, end = back && result(back.state), lost = reply && reply.capture >= 0 ? next.state.board[reply.capture] : null;
  const off = next.changes.some((x) => x.id === mover.id) && onStrike(next.state.board[m.to]);
  if (end?.reason === STRUCK && end.winner === foe) return { kind: "mood", text: `走完之後，${his}一將軍就贏了，因為能救國王的人都在罷工。` };
  if (m.cost && !best.cost) return { kind: "order", text: `花了 ${m.cost} 點王令強迫${who}${off ? "，他還因此罷工" : ""}。另一步不用花王令，結果更好。` };
  if (m.cost && off) return { kind: "mood", text: `強迫${who}之後，他的士氣歸零，罷工了，後面就幫不上忙。` };
  if (back && lost) {
    const x = shaken(back, me);
    if (x.men > 1 || x.off) return { kind: "guard", text: `${his}下一步可以吃掉 ${square(reply.capture)} 的${NAME[lost.kind]}，讓你 ${x.men} 個人洩氣${x.off ? `，其中 ${x.off} 個罷工` : ""}。` };
  }
  return null;
}

// rules/bridge.ts
var SURE = 9e4;
var BIG = 0.15;
var NAME2 = { P: "兵", N: "騎士", B: "主教", R: "城堡", Q: "皇后", K: "國王" };
var SIDE = ["白方", "黑方"];
var uci = (m) => square(m.from) + square(m.to) + (m.promo ?? "").toLowerCase();
var find = (s, u) => orders(s).moves.find((m) => uci(m) === u);
function replay(g) {
  let s = newGame(g.squads[0], g.squads[1]);
  if (g.pass === 0) s = withPass(s);
  const t = { history: [s], moves: [], sans: [] };
  for (const [from, to, promo] of g.moves) {
    const m = orders(s).moves.find((x) => x.from === from && x.to === to && (x.promo ?? "") === (promo ?? "") && x.allowed);
    if (!m) break;
    const a = play(s, m);
    t.sans.push(notation(s, m, a.state));
    s = g.pass === t.moves.length + 1 ? withPass(a.state) : a.state;
    t.moves.push(m);
    t.history.push(s);
  }
  return t;
}
function fen(s) {
  const rows = [];
  for (let y2 = 7; y2 >= 0; y2--) {
    let row = "", gap = 0;
    for (let x = 0; x < 8; x++) {
      const p = s.board[y2 * 8 + x];
      if (!p) {
        gap++;
        continue;
      }
      if (gap) row += gap;
      gap = 0;
      row += p.color ? p.kind.toLowerCase() : p.kind;
    }
    rows.push(row + (gap || ""));
  }
  const castle = [..."KQkq"].filter((_, i) => s.castle[i]).join("") || "-", y = s.ep >> 3;
  const ep = s.ep >= 0 && y === (s.turn ? 2 : 5) && orders(s).moves.some((m) => m.special === "ep") ? square(s.ep) : "-";
  return `${rows.join("/")} ${s.turn ? "b" : "w"} ${castle} ${ep} ${s.half} ${(s.ply >> 1) + 1}`;
}
function rule(s, u) {
  const m = find(s, u);
  if (!m) return { move: u, legal: false, allowed: false, cost: 0, why: "棋站規則裡沒有這個走法" };
  const p = s.board[m.from], who = ROLE[p.role].name;
  const why = m.banned ? `${who}在罷工，不能吃子也不護駕` : !m.allowed ? `${who}叫不動，要 ${m.cost} 點王令，只有 ${s.orders[s.turn]} 點` : m.cost ? `${who}不願意，要花 ${m.cost} 點王令強迫` : `${who}願意走`;
  return { move: u, san: notation(s, m, play(s, { ...m, allowed: true }).state), piece: NAME2[p.kind], role: who, legal: true, allowed: m.allowed, cost: m.cost, why, reasons: m.reasons.map((r) => `${r.text} ${r.value > 0 ? "+" : ""}${r.value}`) };
}
function follow(s, line) {
  let n = 0;
  for (const u of line) {
    const r = rule(s, u);
    if (!r.allowed) return { holds: n, of: line.length, stop: `第 ${n + 1} 步 ${u}：${r.why}` };
    s = play(s, find(s, u)).state;
    n++;
    if (result(s)) break;
  }
  return { holds: n, of: line.length, stop: null };
}
var after = (s, m, ms) => {
  const v = -look(play(s, m).state, ms).score;
  return { score: v, chance: chance(v) };
};
var cut = (n) => Math.round(n * 1e3) / 1e3;
function blame(t, i, ms) {
  const s = t.history[i], m = t.moves[i], a = look(s, ms), b = look(play(s, m).state, ms), best = a.move, drop = chance(a.score) - chance(-b.score);
  if (!best || drop <= BIG || uci(best) === uci(m)) return null;
  const next = play(s, m), why = explain(s, m, next, best, b.move), reply = b.move, lost = reply && reply.capture >= 0 ? next.state.board[reply.capture] : null;
  const [kind, text] = -b.score < -SURE ? ["mated", "走完之後，對手可以一路贏到底。"] : a.score > SURE && -b.score < SURE ? ["missed_win", "這裡本來有一定贏的走法，沒有走到。"] : why ? [why.kind, why.text] : lost ? ["hang", `對手下一步可以在 ${square(reply.capture)} 吃掉你的${NAME2[lost.kind]}。`] : best.capture >= 0 && m.capture < 0 ? ["missed_capture", `可以在 ${square(best.capture)} 吃掉對手的${NAME2[s.board[best.capture].kind]}，沒有吃。`] : ["other", "另一步的結果比較好。"];
  return { ply: i, round: (s.ply >> 1) + 1, side: SIDE[s.turn], played: uci(m), san: t.sans[i], better: uci(best), betterSan: notation(s, best, play(s, best).state), betterCost: best.cost, drop: cut(drop), kind, text };
}
var does = {
  /** 每一步的局面，給網頁畫棋盤和翻頁用 */
  film({ game }) {
    const t = replay(game);
    return { cut: game.moves.length - t.moves.length, frames: t.history.map((s, i) => ({ fen: fen(s).split(" ")[0], turn: SIDE[s.turn], round: (s.ply >> 1) + 1, orders: s.orders, last: i ? { san: t.sans[i - 1], from: t.moves[i - 1].from, to: t.moves[i - 1].to } : null })) };
  },
  /** 找出玩家自己錯得最多的幾步：先很快看一遍，可疑的再仔細算 */
  review({ game, ms = 6e3 }) {
    const t = replay(game), own = (i) => game.mode === "local" || t.history[i].turn === game.side, n = t.moves.length, each = Math.max(15, Math.min(60, ms * 0.6 / (n + 1)));
    const seen = t.history.map((s) => look(s, each)), rough = t.moves.map((_, i) => ({ i, d: chance(seen[i].score) - chance(-seen[i + 1].score) })).filter((x) => own(x.i) && !t.history[x.i].pass && x.d > BIG * 0.7).sort((a, b) => b.d - a.d).slice(0, 8);
    const faults = rough.map((x) => blame(t, x.i, Math.max(60, ms * 0.4 / (2 * rough.length)))).filter((x) => !!x).sort((a, b) => b.drop - a.drop).slice(0, 5), sum = sums(t.history, t.moves);
    return { plies: n, cut: game.moves.length - n, faults, sums: game.mode === "local" ? { 白方: sum[0], 黑方: sum[1] } : { 你: sum[game.side], 對手: sum[1 - game.side] } };
  },
  /** 一個局面的完整資料，加上棋站電腦找到的最佳走法和實際走的那一步 */
  position({ game, ply, ms = 800, lines = [], facts = false }) {
    const t = replay(game), i = ply ?? t.moves.length, s = t.history[i];
    if (!s) return { error: `這局只有 ${t.moves.length} 步` };
    const o = orders(s), end = result(s, o), base = { ply: i, plies: t.moves.length, fen: fen(s), turn: SIDE[s.turn], yours: game.mode === "local" || s.turn === game.side, round: (s.ply >> 1) + 1, orders: { 白方: s.orders[0], 黑方: s.orders[1] }, check: o.check, voucher: !!s.pass, over: end && { winner: end.winner === null ? null : SIDE[end.winner], reason: end.reason } };
    const men = (c) => s.board.flatMap((p, q) => p && p.color === c && p.kind !== "K" ? [`${square(q)} ${NAME2[p.kind]} ${ROLE[p.role].name} 士氣 ${p.morale}${onStrike(p) ? "（罷工）" : ""}`] : []);
    const all = { ...base, men: { 白方: men(0), 黑方: men(1) }, moves: o.moves.filter((m) => m.allowed).map(uci) };
    if (facts || end) return all;
    const a = look(s, ms), best = a.move, value = after(s, best, ms / 2);
    const own = (u) => {
      const m = find(s, u);
      if (!m?.allowed) return null;
      return uci(m) === uci(best) ? value : after(s, m, ms / 2);
    };
    const played = t.moves[i] && uci(t.moves[i]);
    return {
      ...all,
      best: { ...rule(s, uci(best)), chance: cut(value.chance) },
      played: played ? { ...rule(s, played), chance: cut(own(played).chance) } : null,
      lines: lines.map((l) => ({ ...rule(s, l[0]), ...follow(s, l), chance: own(l[0]) && cut(own(l[0]).chance) }))
    };
  },
  check({ game, ply, move, ms = 500 }) {
    const t = replay(game), i = ply ?? t.moves.length, s = t.history[i];
    if (!s) return { error: `這局只有 ${t.moves.length} 步` };
    if (result(s)) return { error: "這個局面已經分出勝負" };
    const r = rule(s, move);
    if (!r.allowed) return r;
    const m = find(s, move), x = forecast(s, m), v = after(s, m, ms), best = look(s, ms).move;
    return { ...r, chance: cut(v.chance), best: uci(best), bestChance: cut(Math.max(v.chance, after(s, best, ms).chance)), strikes: x.strikes.map((p) => ROLE[p.role].name), doomed: !!x.doom };
  },
  /** 只看規則，不計算；用來做最後一道檢查 */
  rule({ game, ply, move }) {
    const t = replay(game), s = t.history[ply ?? t.moves.length];
    return !s ? { error: "沒有這一步" } : result(s) ? { error: "這個局面已經分出勝負" } : rule(s, move);
  }
};
if (process.argv.includes("--serve")) (0, import_node_readline.createInterface)({ input: process.stdin }).on("line", (l) => {
  let out;
  try {
    const q = JSON.parse(l);
    out = does[q.do](q);
  } catch (e) {
    out = { error: "這局讀不出來：" + e.message };
  }
  process.stdout.write(JSON.stringify(out) + "\n");
});
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  does,
  fen,
  find,
  follow,
  replay,
  rule,
  uci
});
