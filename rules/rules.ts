// 規則核心：不碰畫面，之後電腦對手與線上伺服器可以共用。
// 格子編號 0 = a1，7 = h1，63 = h8。

export type Color = 0 | 1; // 0 白，1 黑
export type Kind = "P" | "N" | "B" | "R" | "Q" | "K";
export type Rarity = "普通" | "精銳" | "傳奇" | "國王";

export interface Role {
  id: string; kind: Kind; name: string; badge: string; rarity: Rarity; base: number;
  cost: number; // 編隊時要花的軍費，和稀有度分開，之後可以單獨調整
  trait: string; yes: string; no: string;
}

export const ROLES: Role[] = [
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

  { id: "king", kind: "K", name: "國王", badge: "王", rarity: "國王", base: 3, cost: 0, trait: "就是你本人，永遠聽令。", yes: "朕親自去。", no: "" },
];
export const ROLE: Record<string, Role> = Object.fromEntries(ROLES.map((r) => [r.id, r]));
export const COMMON: Record<Kind, string> = { P: "recruit", N: "loner", B: "scholar", R: "gatekeeper", Q: "general", K: "king" };

export const MAX_MORALE = 3, START_ORDERS = 3, MAX_ORDERS = 5, PERIOD = 10, MAX_SAME_PAWN = 3, MAX_COST = 8;

export interface Piece {
  id: number; color: Color; kind: Kind; role: string; name: string; morale: number;
  moved: boolean; kills: number; born: Kind;
  dash: 0 | 1 | 2; // 0 沒走過兩格，1 走過一次，2 已用掉衝鋒
  cause?: { side: "war" | "march" | "guard" | "gold"; by: number }; // 只有叛亂模式會用，規則本身不看它
}
export interface Reason { text: string; value: number }
export interface Move {
  from: number; to: number; promo?: Kind; capture: number; // capture = 被吃棋子所在格，沒有則 -1
  special?: "double" | "dash" | "ep" | "castle";
  difficulty: number; reasons: Reason[];
  cost: number;         // 要付的王令
  allowed: boolean;     // 付得起，也沒有被罷工擋下
  banned: boolean;      // 罷工的棋子不能吃子，也不護駕，花王令都沒用
}
export interface State {
  board: (Piece | null)[]; turn: Color;
  castle: [boolean, boolean, boolean, boolean]; // 白短、白長、黑短、黑長
  ep: number; half: number; ply: number; orders: [number, number];
  seen: Record<string, number>; lost: [Piece[], Piece[]];
  pass?: boolean; // 輪到的一方用了「神秘禮券」：這一步沒有人罷工
}
export interface GameEvent { type: string; text: string; color?: Color }
export interface Delta { id: number; amount: number }
/** 一次士氣變化和它的原因 */
export interface Change extends Delta { name: string; now: number; why: string; color: Color; at: number } // at：走完後他站的格子
export const STRUCK = "國王被將軍，能救他的棋子都在罷工";
export type Result = null | { winner: Color | null; reason: string };

const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ALL = [...STRAIGHT, ...DIAGONAL];
const file = (q: number) => q & 7, rank = (q: number) => q >> 3;
const on = (x: number, y: number) => x >= 0 && x < 8 && y >= 0 && y < 8;
export const distance = (a: number, b: number) => Math.max(Math.abs(file(a) - file(b)), Math.abs(rank(a) - rank(b)));
export const square = (q: number) => "abcdefgh"[file(q)] + (rank(q) + 1);
export const round = (s: State) => (s.ply >> 1) + 1;
/** 從己方算起的橫排，1 到 8 */
const ownRank = (q: number, c: Color) => (c ? 8 - rank(q) : rank(q) + 1);

const BACK: Kind[] = ["R", "N", "B", "Q", "K", "B", "N", "R"];
export const kindAt = (i: number): Kind => (i < 8 ? BACK[i] : "P");

/** squad[0..7] 是底線 a 到 h，squad[8..15] 是兵 a 到 h */
export interface Slot { role: string; name: string }
export type Squad = Slot[];

export const squadCost = (sq: Squad) => sq.reduce((n, x) => n + (ROLE[x.role]?.cost ?? 0), 0);
/** 能不能上場：結構正確，而且軍費沒超過上限。開局按鈕與之後的伺服器都要檢查 */
export function readyError(sq: Squad): string | null {
  const over = squadCost(sq) - MAX_COST;
  return squadError(sq) ?? (over > 0 ? `軍費超出 ${over} 點` : null);
}
/** 士氣歸零就罷工：連安全的格子也至少要花 1 點王令，不能吃子，國王被將軍時也不護駕 */
export const onStrike = (p: Pick<Piece, "kind" | "morale">) => p.kind !== "K" && p.morale === 0;
/** 這個局面裡他是不是真的不肯動；神秘禮券只對正要走的一方有效 */
export const refuses = (s: State, p: Piece) => onStrike(p) && !(s.pass && p.color === s.turn);
/** 還沒走之前拿出神秘禮券：罷工的人這一步照常聽令、吃子、護駕，走完就失效 */
export const withPass = (s: State): State => ({ ...s, pass: true });
/** 被王令強迫後士氣要減多少 */
export const forceDrop = (p: Piece) => (p.role === "veteran" ? 2 : 1);

/** 士氣的說法，畫面和說明頁共用 */
export const MOOD_NAMES = ["罷工", "動搖", "穩定", "高昂"];

/** 只檢查結構（位置、數量），編隊到一半超出軍費也能顯示 */
export function squadError(sq: Squad): string | null {
  if (sq.length !== 16) return "隊伍需要 16 枚棋子";
  const n: Record<string, number> = {};
  for (let i = 0; i < 16; i++) {
    const r = ROLE[sq[i].role];
    if (!r || r.kind !== kindAt(i)) return "角色和位置不符";
    if (i >= 8 && (n[r.id] = (n[r.id] ?? 0) + 1) > MAX_SAME_PAWN) return `同一種兵最多 ${MAX_SAME_PAWN} 個`;
  }
  return null;
}

export function newPiece(id: number, color: Color, kind: Kind, role = COMMON[kind], name = ""): Piece {
  return { id, color, kind, role, name, morale: ROLE[role].base, moved: false, kills: 0, born: kind, dash: 0 };
}

export function newGame(white: Squad, black: Squad): State {
  const err = squadError(white) ?? squadError(black);
  if (err) throw new Error(err);
  const board: (Piece | null)[] = Array(64).fill(null);
  ([white, black] as Squad[]).forEach((sq, c) => sq.forEach((slot, i) => {
    const q = c ? (i < 8 ? 56 + i : 40 + i) : i;
    board[q] = newPiece(c * 16 + i, c as Color, kindAt(i), slot.role, slot.name);
  }));
  const s: State = { board, turn: 0, castle: [true, true, true, true], ep: -1, half: 0, ply: 0, orders: [START_ORDERS, START_ORDERS], seen: {}, lost: [[], []] };
  s.seen[positionKey(s)] = 1;
  return s;
}

export function attacked(b: (Piece | null)[], q: number, by: Color): boolean {
  const x = file(q), y = rank(q), g = by ? -1 : 1;
  const is = (a: number, c: number, kinds: string) => {
    if (!on(a, c)) return false;
    const p = b[c * 8 + a];
    return !!p && p.color === by && kinds.includes(p.kind);
  };
  if (is(x - 1, y - g, "P") || is(x + 1, y - g, "P")) return true;
  if (KNIGHT.some(([a, c]) => is(x + a, y + c, "N"))) return true;
  if (ALL.some(([a, c]) => is(x + a, y + c, "K"))) return true;
  for (const [dirs, kinds] of [[STRAIGHT, "RQ"], [DIAGONAL, "BQ"]] as [number[][], string][])
    for (const [a, c] of dirs)
      for (let i = x + a, j = y + c; on(i, j); i += a, j += c)
        if (b[j * 8 + i]) { if (is(i, j, kinds)) return true; break; }
  return false;
}
const kingSquare = (b: (Piece | null)[], c: Color) => b.findIndex((p) => p?.kind === "K" && p.color === c);
export const inCheck = (s: State, c: Color = s.turn) => attacked(s.board, kingSquare(s.board, c), (1 - c) as Color);

type Raw = Pick<Move, "from" | "to" | "promo" | "capture" | "special">;

function pseudo(s: State): Raw[] {
  const out: Raw[] = [], b = s.board, me = s.turn, foe = (1 - me) as Color, g = me ? -1 : 1;
  b.forEach((p, q) => {
    if (!p || p.color !== me) return;
    const x = file(q), y = rank(q);
    const add = (to: number, capture = -1, special?: Raw["special"]) => {
      if (p.kind === "P" && ownRank(to, me) === 8) for (const promo of ["Q", "R", "B", "N"] as Kind[]) out.push({ from: q, to, capture, promo });
      else out.push({ from: q, to, capture, special });
    };
    const tryTo = (a: number, c: number) => {
      if (!on(a, c)) return false;
      const t = c * 8 + a, o = b[t];
      if (!o) { add(t); return true; }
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
        const r = me * 56, k = me * 2, free = (...qs: number[]) => qs.every((i) => !b[r + i]);
        const safe = (...qs: number[]) => qs.every((i) => !attacked(b, r + i, foe));
        if (s.castle[k] && free(5, 6) && safe(4, 5)) add(r + 6, -1, "castle");
        if (s.castle[k + 1] && free(1, 2, 3) && safe(4, 3)) add(r + 2, -1, "castle");
      }
    } else {
      const dirs = p.kind === "R" ? STRAIGHT : p.kind === "B" ? DIAGONAL : ALL;
      for (const [a, c] of dirs) for (let i = x + a, j = y + c; tryTo(i, j); i += a, j += c);
    }
  });
  return out;
}

/** 只搬棋子，不算士氣 */
function place(b: (Piece | null)[], m: Raw): (Piece | null)[] {
  const n = b.slice();
  if (m.capture >= 0) n[m.capture] = null;
  n[m.to] = m.promo ? { ...n[m.from]!, kind: m.promo } : n[m.from];
  n[m.from] = null;
  if (m.special === "castle") {
    const short = m.to > m.from, a = short ? m.from + 3 : m.from - 4, z = short ? m.from + 1 : m.from - 1;
    n[z] = n[a]; n[a] = null;
  }
  return n;
}

export function judge(s: State, m: Raw, after: (Piece | null)[] = place(s.board, m)): { difficulty: number; reasons: Reason[] } {
  const p = s.board[m.from]!, me = p.color, foe = (1 - me) as Color, r: Reason[] = [];
  if (p.kind === "K") return { difficulty: 0, reasons: r };
  const add = (text: string, value: number) => { if (value) r.push({ text, value }); };
  const threatened = attacked(after, m.to, foe), covered = threatened && attacked(after, m.to, me);
  const danger = !threatened ? 0 : covered ? 1 : 3;
  const captured = m.capture >= 0, enemyHalf = ownRank(m.to, me) >= 5, back = ownRank(m.to, me) < ownRank(m.from, me);
  add(covered ? "落點被攻擊，有同伴保護" : "落點被攻擊，沒人保護", danger);
  const ease = (n: number) => add(`${ROLE[p.role].name}不怕危險`, -Math.min(danger, n));
  add("可以吃掉敵子", captured ? -1 : 0);
  switch (p.role) {
    case "charger": if (round(s) <= 10) add("衝鋒手急著上場", -1); break;
    case "martyr": ease(1); if (captured) add("殉國者不愛殺人", 1); break;
    case "chaplain": if (captured) add("牧師不願動手", 1); break;
    case "ironwall": if (distance(m.from, m.to) > 3) add("鐵壁走不了太遠", 1); break;
    case "avenger": if (back) add("復仇女王不肯後退", 1); break;
    case "oathkeeper": if (captured && s.board[m.capture]!.kind === "P") add("守誓者不屑吃兵", 2); break;
    case "madhorse": ease(2); if (back) add("瘋馬討厭後退", 2); break;
    case "scholar": captured ? add("學者不愛動手", 1) : add("學者喜歡和平的走法", -1); break;
    case "zealot": if (attacked(after, kingSquare(after, foe), me)) add("狂信者能將軍", -3); break;
    case "gatekeeper": enemyHalf ? add("守門人不想離開家", 1) : ease(1); break;
    case "sieger": if (enemyHalf) add("攻城手想攻進敵營", -1); if (round(s) <= 10) add("攻城手還在準備", 1); break;
    case "strategist": if (danger) add("慎謀者不愛冒險", 1); break;
  }
  return { difficulty: Math.max(0, r.reduce((a, b) => a + b.value, 0)), reasons: r };
}

export interface Orders { moves: Move[]; check: boolean; rally: boolean }

/** 所有合法走法，附上難度與要付的王令。rally = 沒有一步叫得動，所以還有士氣的棋子全部聽令。罷工的棋子不在此列，因此可能一步都不能走，見 result */
export function orders(s: State): Orders {
  const me = s.turn, check = inCheck(s), moves: Move[] = [];
  for (const m of pseudo(s)) {
    const after = place(s.board, m);
    if (attacked(after, kingSquare(after, me), (1 - me) as Color)) continue;
    const j = judge(s, m, after), p = s.board[m.from]!;
    const cost = check || p.kind === "K" ? 0 : Math.max(refuses(s, p) ? 1 : 0, j.difficulty - p.morale);
    const banned = refuses(s, p) && (check || m.capture >= 0);
    moves.push({ ...m, ...j, cost, banned, allowed: !banned && cost <= s.orders[me] });
  }
  const loyal = moves.some((m) => m.allowed) ? [] : moves.filter((m) => !refuses(s, s.board[m.from]!)), rally = loyal.length > 0;
  for (const m of loyal) { m.cost = 0; m.allowed = true; }
  return { moves, check, rally };
}

/** 他有路可走，但一走國王就會被攻擊，或擋不下現在的將軍 */
export function pinned(s: State, from: number): boolean {
  const own = pseudo(s).filter((m) => m.from === from);
  return own.length > 0 && own.every((m) => { const b = place(s.board, m); return attacked(b, kingSquare(b, s.turn), (1 - s.turn) as Color); });
}

export interface Forecast {
  after: State; changes: Change[];
  strikes: Piece[];  // 走完後自己這邊新罷工的人
  doom: Move | null; // 對手下一步這樣將軍，就只剩罷工的人能救國王，直接輸
}
/** 走這一步的後果，下令前給玩家看。只看罷工造成的危險，不提醒一般的將死 */
export function forecast(s: State, m: Move): Forecast {
  const me = s.turn, r = play(s, { ...m, allowed: true }), was = new Map(s.board.flatMap((p) => (p ? [[p.id, p] as const] : [])));
  const strikes = r.state.board.filter((p): p is Piece => !!p && p.color === me && onStrike(p) && !onStrike(was.get(p.id)!));
  let doom: Move | null = null;
  if (!result(r.state) && r.state.board.some((p) => p && p.color === me && p.morale < 2 && p.kind !== "K")) for (const x of orders(r.state).moves) {
    if (!x.allowed) continue;
    const n = play(r.state, x).state;
    if (inCheck(n) && result(n)?.reason === STRUCK) { doom = x; break; }
  }
  return { after: r.state, changes: r.changes, strikes, doom };
}

export function positionKey(s: State): string {
  const b = s.board.map((p) => (p ? (p.color ? p.kind.toLowerCase() : p.kind) : ".")).join("");
  // 過路兵只有真的能吃時才算不同局面
  const g = s.turn ? -1 : 1;
  const ep = s.ep >= 0 && [-1, 1].some((d) => {
    const x = file(s.ep) + d, y = rank(s.ep) - g;
    const p = on(x, y) ? s.board[y * 8 + x] : null;
    return p?.kind === "P" && p.color === s.turn;
  }) ? s.ep : -1;
  return b + s.turn + s.castle.map(Number).join("") + ep;
}

export interface Applied { state: State; events: GameEvent[]; deltas: Delta[]; changes: Change[] }

export function play(s: State, m: Move): Applied {
  if (!m.allowed) throw new Error("這枚棋子叫不動");
  const me = s.turn, foe = (1 - me) as Color, events: GameEvent[] = [];
  const n: State = {
    ...s, board: s.board.map((p) => (p ? { ...p } : null)), castle: [...s.castle], orders: [...s.orders],
    seen: { ...s.seen }, lost: [[...s.lost[0]], [...s.lost[1]]],
  };
  if (n.pass) { delete n.pass; events.push({ type: "pass", color: me, text: "用了神秘禮券，這一步沒有人罷工" }); }
  const start = new Map<number, number>();
  for (const p of n.board) if (p) start.set(p.id, p.morale);
  const mover = n.board[m.from]!;
  const victim = m.capture >= 0 ? n.board[m.capture]! : null;
  const who = (p: Piece) => `${ROLE[p.role].name}${p.name ? "「" + p.name + "」" : ""}`;
  const changes: Change[] = [];
  const set = (p: Piece, to: number, why: string) => {
    if (p.kind === "K") return;
    const now = Math.max(0, Math.min(MAX_MORALE, to)), amount = now - p.morale;
    p.morale = now;
    if (amount) changes.push({ id: p.id, name: who(p), amount, now, why, color: p.color, at: -1 });
  };
  const shift = (p: Piece, d: number, why: string) => set(p, p.morale + d, why);

  if (m.cost) {
    n.orders[me] -= m.cost;
    events.push({ type: "force", color: me, text: `花 ${m.cost} 點王令，強迫${who(mover)}上路` });
  }
  if (victim) {
    n.lost[foe].push(victim);
    n.board[m.capture] = null;
    events.push({ type: "capture", color: me, text: `${who(mover)}在 ${square(m.capture)} 擊倒${who(victim)}` });
    const near: [Piece, number][] = [];
    n.board.forEach((p, q) => { if (p && p.color === foe && p.kind !== "K" && distance(q, m.capture) <= 2) near.push([p, q]); });
    if (victim.role === "martyr") {
      near.forEach(([p]) => shift(p, 1, `受到${who(victim)}殉國鼓舞`));
      n.orders[foe] = Math.min(MAX_ORDERS, n.orders[foe] + 1);
      events.push({ type: "martyr", color: foe, text: `${who(victim)}為國捐軀，國王得 1 點王令` });
    } else {
      const guard = (q: number) => n.board.some((p, z) => !!p && p.color === foe && ((p.role === "ironwall" && distance(z, q) === 1) || (p.role === "chaplain" && distance(z, q) <= 2)));
      const calm: Piece[] = []; // 本來會降士氣，靠個性或同伴撐住的人
      for (const [p, q] of near) {
        if (p.role === "avenger") shift(p, 1, `要為${who(victim)}復仇`);
        else if (p.role === "veteran" || p.role === "loner" || guard(q)) { if (p.morale) calm.push(p); }
        else shift(p, -1, `附近的${who(victim)}陣亡`);
      }
      if (calm.length) events.push({ type: "calm", color: foe, text: `${calm.map(who).join("、")}靠個性或同伴穩住，士氣沒有下降` });
    }
  }

  // 搬子
  n.board[m.from] = null;
  n.board[m.to] = mover;
  mover.moved = true;
  if (m.special === "double") mover.dash = 1;
  if (m.special === "dash") { mover.dash = 2; events.push({ type: "dash", color: me, text: `${who(mover)}再次衝鋒兩格` }); }
  if (m.special === "castle") {
    const short = m.to > m.from, a = short ? m.from + 3 : m.from - 4, z = short ? m.from + 1 : m.from - 1;
    n.board[z] = n.board[a]; n.board[a] = null; n.board[z]!.moved = true;
    events.push({ type: "castle", color: me, text: "王車易位" });
  }
  // 自己的士氣：先扣強迫，再算吃子與個性
  if (m.cost) shift(mover, -forceDrop(mover), "被王令強迫");
  if (victim) { const first = mover.role === "recruit" && !mover.kills; shift(mover, first ? 2 : 1, first ? "第一次吃掉敵子" : "吃掉敵子"); mover.kills++; }
  if (mover.role === "ambitious") shift(mover, 1, "野心家每走一步都更有鬥志");
  if (mover.role === "zealot" && ownRank(m.to, me) < ownRank(m.from, me)) shift(mover, -1, "狂信者不甘心後退");
  if (mover.role === "coward" && ownRank(m.to, me) === 5) set(mover, MAX_MORALE, "走到第五橫排，豁出去了");
  if (m.promo) {
    const old = mover.role, label = who(mover);
    mover.kind = m.promo; mover.role = COMMON[m.promo]; set(mover, MAX_MORALE, "升變");
    events.push({ type: "promote", color: me, text: `${label}升變為${ROLE[mover.role].name}` });
    for (const p of n.board) if (p && p.color === me) {
      if (p.role === "ambitious") set(p, 0, "被別的兵搶先升變");
      else if (old === "ambitious" && p !== mover) shift(p, 1, `${label}升變，全軍振奮`);
    }
  }

  const touch = (q: number) => q === m.from || q === m.to;
  if (touch(4)) n.castle[0] = n.castle[1] = false;
  if (touch(60)) n.castle[2] = n.castle[3] = false;
  if (touch(7)) n.castle[0] = false;
  if (touch(0)) n.castle[1] = false;
  if (touch(63)) n.castle[2] = false;
  if (touch(56)) n.castle[3] = false;
  n.ep = m.special === "double" || m.special === "dash" ? (m.from + m.to) / 2 : -1;
  n.half = victim || mover.born === "P" && s.board[m.from]!.kind === "P" ? 0 : s.half + 1;
  n.ply++; n.turn = foe;

  if (n.ply % PERIOD === 0) {
    n.orders = n.orders.map((o) => Math.min(MAX_ORDERS, o + 1)) as [number, number];
    for (const p of n.board) if (p && p.kind !== "K" && p.morale < ROLE[p.role].base) shift(p, 1, "過了 5 回合，低落的士氣恢復");
    events.push({ type: "period", text: `第 ${n.ply / 2} 回合結束，雙方各得 1 點王令` });
    if (n.ply === 20) {
      for (const p of n.board) if (p?.role === "charger" && !p.moved) shift(p, -1, "前 10 回合都沒出動，等得不耐煩");
    }
  }
  for (const p of n.board) if (p && onStrike(p) && start.get(p.id)! > 0) events.push({ type: "strike", color: p.color, text: `${who(p)}士氣歸零，罷工了` });
  const key = positionKey(n);
  n.seen[key] = (n.seen[key] ?? 0) + 1;
  for (const c of changes) c.at = n.board.findIndex((p) => p?.id === c.id);
  const deltas: Delta[] = [];
  for (const p of n.board) if (p && p.morale !== start.get(p.id)) deltas.push({ id: p.id, amount: p.morale - start.get(p.id)! });
  return { state: n, events, deltas, changes };
}

export function result(s: State, o: Orders = orders(s)): Result {
  if (!o.moves.length) return o.check ? { winner: (1 - s.turn) as Color, reason: "將死" } : { winner: null, reason: "逼和" };
  if (!o.moves.some((m) => m.allowed)) return o.check ? { winner: (1 - s.turn) as Color, reason: STRUCK } : { winner: null, reason: "剩下的棋子都在罷工，無子可走" };
  if (s.half >= 100) return { winner: null, reason: "50 回合沒有吃子或動兵" };
  if (s.seen[positionKey(s)] >= 3) return { winner: null, reason: "同一局面出現三次" };
  const rest: [Piece, number][] = [];
  s.board.forEach((p, q) => { if (p && p.kind !== "K") rest.push([p, q]); });
  const shade = (q: number) => (file(q) + rank(q)) % 2;
  if (!rest.length || (rest.length === 1 && "NB".includes(rest[0][0].kind)) || rest.every(([p, q]) => p.kind === "B" && shade(q) === shade(rest[0][1])))
    return { winner: null, reason: "雙方子力都不足以將死" };
  return null;
}

/** 標準西洋棋記譜，例如 Nf3、exd5、O-O、a8=Q。next 是走完後的局面，用來加上 + 或 # */
export function notation(s: State, m: Move, next: State): string {
  const p = s.board[m.from]!, to = square(m.to), take = m.capture >= 0 ? "x" : "", r = result(next);
  const tail = r?.winner != null ? "#" : inCheck(next) ? "+" : "";
  if (m.special === "castle") return (m.to > m.from ? "O-O" : "O-O-O") + tail;
  if (p.kind === "P") return (take ? square(m.from)[0] + "x" : "") + to + (m.promo ? "=" + m.promo : "") + tail;
  // 同兵種的另一枚也走得到同一格時，補上直線或橫排來區分
  const twins = orders(s).moves.filter((x) => x.to === m.to && x.from !== m.from && s.board[x.from]!.kind === p.kind).map((x) => x.from), at = square(m.from);
  const mark = !twins.length ? "" : twins.every((q) => file(q) !== file(m.from)) ? at[0] : twins.every((q) => rank(q) !== rank(m.from)) ? at[1] : at;
  return p.kind + mark + take + to + tail;
}
