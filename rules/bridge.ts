// 教練和棋站規則之間的橋：Python 那邊一行一個 JSON 送進來，這裡用棋站自己的 rules.ts 回答，規則只有一份。
// 棋子的名字和對手的名字是玩家自己打的，不會出現在回答裡，免得有人用名字對語言模型下指令。
import { createInterface } from "node:readline";
import * as R from "./rules";
import { chance, explain, look, sums } from "./review";

export interface Game { squads: [R.Squad, R.Squad]; moves: [number, number, string?][]; side: R.Color; mode: string; pass?: number }
export interface Tape { history: R.State[]; moves: R.Move[]; sans: string[] }
const SURE = 90_000, BIG = 0.15;
const NAME: Record<R.Kind, string> = { P: "兵", N: "騎士", B: "主教", R: "城堡", Q: "皇后", K: "國王" }, SIDE = ["白方", "黑方"];

export const uci = (m: { from: number; to: number; promo?: string }) => R.square(m.from) + R.square(m.to) + (m.promo ?? "").toLowerCase();
export const find = (s: R.State, u: string) => R.orders(s).moves.find((m) => uci(m) === u);

/** 用現在的規則重走一次；走不下去就停在那裡，和網站的重播一樣 */
export function replay(g: Game): Tape {
  let s = R.newGame(g.squads[0], g.squads[1]);
  if (g.pass === 0) s = R.withPass(s);
  const t: Tape = { history: [s], moves: [], sans: [] };
  for (const [from, to, promo] of g.moves) {
    const m = R.orders(s).moves.find((x) => x.from === from && x.to === to && (x.promo ?? "") === (promo ?? "") && x.allowed); if (!m) break;
    const a = R.play(s, m); t.sans.push(R.notation(s, m, a.state));
    s = g.pass === t.moves.length + 1 ? R.withPass(a.state) : a.state; t.moves.push(m); t.history.push(s);
  }
  return t;
}

/** 給 Stockfish 看的局面。士氣、王令和角色放不進 FEN，所以它看不到 */
export function fen(s: R.State): string {
  const rows = []; for (let y = 7; y >= 0; y--) { let row = "", gap = 0; for (let x = 0; x < 8; x++) { const p = s.board[y * 8 + x]; if (!p) { gap++; continue; } if (gap) row += gap; gap = 0; row += p.color ? p.kind.toLowerCase() : p.kind; } rows.push(row + (gap || "")); }
  const castle = [..."KQkq"].filter((_, i) => s.castle[i]).join("") || "-", y = s.ep >> 3;
  // 衝鋒手的第二次兩格在標準西洋棋不存在，那種過路兵不能寫進 FEN
  const ep = s.ep >= 0 && y === (s.turn ? 2 : 5) && R.orders(s).moves.some((m) => m.special === "ep") ? R.square(s.ep) : "-";
  return `${rows.join("/")} ${s.turn ? "b" : "w"} ${castle} ${ep} ${s.half} ${(s.ply >> 1) + 1}`;
}

/** 這一步在棋站能不能走，不能的話是為什麼 */
export function rule(s: R.State, u: string) {
  const m = find(s, u); if (!m) return { move: u, legal: false, allowed: false, cost: 0, why: "棋站規則裡沒有這個走法" };
  const p = s.board[m.from]!, who = R.ROLE[p.role].name;
  const why = m.banned ? `${who}在罷工，不能吃子也不護駕` : !m.allowed ? `${who}叫不動，要 ${m.cost} 點王令，只有 ${s.orders[s.turn]} 點` : m.cost ? `${who}不願意，要花 ${m.cost} 點王令強迫` : `${who}願意走`;
  return { move: u, san: R.notation(s, m, R.play(s, { ...m, allowed: true }).state), piece: NAME[p.kind], role: who, legal: true, allowed: m.allowed, cost: m.cost, why, reasons: m.reasons.map((r) => `${r.text} ${r.value > 0 ? "+" : ""}${r.value}`) };
}
/** 這條變化照棋站規則能走幾步，以及卡在哪裡 */
export function follow(s: R.State, line: string[]) {
  let n = 0; for (const u of line) { const r = rule(s, u); if (!r.allowed) return { holds: n, of: line.length, stop: `第 ${n + 1} 步 ${u}：${r.why}` }; s = R.play(s, find(s, u)!).state; n++; if (R.result(s)) break; }
  return { holds: n, of: line.length, stop: null };
}

/** 走完 m 之後，走的人的勝算 */
const after = (s: R.State, m: R.Move, ms: number) => { const v = -look(R.play(s, m).state, ms).score; return { score: v, chance: chance(v) }; };
const cut = (n: number) => Math.round(n * 1000) / 1000;

export type Fault = { ply: number; round: number; side: string; played: string; san: string; better: string; betterSan: string; betterCost: number; drop: number; kind: string; text: string };
/** 這一步比最好的走法差多少，屬於哪一種錯。沒有明顯變差就回傳 null */
function blame(t: Tape, i: number, ms: number): Fault | null {
  const s = t.history[i], m = t.moves[i], a = look(s, ms), b = look(R.play(s, m).state, ms), best = a.move, drop = chance(a.score) - chance(-b.score);
  if (!best || drop <= BIG || uci(best) === uci(m)) return null;
  const next = R.play(s, m), why = explain(s, m, next, best, b.move), reply = b.move, lost = reply && reply.capture >= 0 ? next.state.board[reply.capture] : null;
  const [kind, text] = -b.score < -SURE ? ["mated", "走完之後，對手可以一路贏到底。"] : a.score > SURE && -b.score < SURE ? ["missed_win", "這裡本來有一定贏的走法，沒有走到。"]
    : why ? [why.kind, why.text] : lost ? ["hang", `對手下一步可以在 ${R.square(reply!.capture)} 吃掉你的${NAME[lost.kind]}。`] : best.capture >= 0 && m.capture < 0 ? ["missed_capture", `可以在 ${R.square(best.capture)} 吃掉對手的${NAME[s.board[best.capture]!.kind]}，沒有吃。`] : ["other", "另一步的結果比較好。"];
  return { ply: i, round: (s.ply >> 1) + 1, side: SIDE[s.turn], played: uci(m), san: t.sans[i], better: uci(best), betterSan: R.notation(s, best, R.play(s, best).state), betterCost: best.cost, drop: cut(drop), kind, text };
}

export const does: Record<string, (q: any) => unknown> = {
  /** 每一步的局面，給網頁畫棋盤和翻頁用 */
  film({ game }) { const t = replay(game); return { cut: game.moves.length - t.moves.length, frames: t.history.map((s, i) => ({ fen: fen(s).split(" ")[0], turn: SIDE[s.turn], round: (s.ply >> 1) + 1, orders: s.orders, last: i ? { san: t.sans[i - 1], from: t.moves[i - 1].from, to: t.moves[i - 1].to } : null })) }; },
  /** 找出玩家自己錯得最多的幾步：先很快看一遍，可疑的再仔細算 */
  review({ game, ms = 6000 }) {
    const t = replay(game), own = (i: number) => game.mode === "local" || t.history[i].turn === game.side, n = t.moves.length, each = Math.max(15, Math.min(60, ms * 0.6 / (n + 1)));
    const seen = t.history.map((s) => look(s, each)), rough = t.moves.map((_, i) => ({ i, d: chance(seen[i].score) - chance(-seen[i + 1].score) })).filter((x) => own(x.i) && !t.history[x.i].pass && x.d > BIG * 0.7).sort((a, b) => b.d - a.d).slice(0, 8);
    const faults = rough.map((x) => blame(t, x.i, Math.max(60, ms * 0.4 / (2 * rough.length)))).filter((x): x is Fault => !!x).sort((a, b) => b.drop - a.drop).slice(0, 5), sum = sums(t.history, t.moves);
    return { plies: n, cut: game.moves.length - n, faults, sums: game.mode === "local" ? { 白方: sum[0], 黑方: sum[1] } : { 你: sum[game.side], 對手: sum[1 - game.side] } };
  },
  /** 一個局面的完整資料，加上棋站電腦找到的最佳走法和實際走的那一步 */
  position({ game, ply, ms = 800, lines = [], facts = false }) {
    const t = replay(game), i = ply ?? t.moves.length, s = t.history[i]; if (!s) return { error: `這局只有 ${t.moves.length} 步` };
    const o = R.orders(s), end = R.result(s, o), base = { ply: i, plies: t.moves.length, fen: fen(s), turn: SIDE[s.turn], yours: game.mode === "local" || s.turn === game.side, round: (s.ply >> 1) + 1, orders: { 白方: s.orders[0], 黑方: s.orders[1] }, check: o.check, voucher: !!s.pass, over: end && { winner: end.winner === null ? null : SIDE[end.winner], reason: end.reason } };
    const men = (c: number) => s.board.flatMap((p, q) => (p && p.color === c && p.kind !== "K" ? [`${R.square(q)} ${NAME[p.kind]} ${R.ROLE[p.role].name} 士氣 ${p.morale}${R.onStrike(p) ? "（罷工）" : ""}`] : []));
    const all = { ...base, men: { 白方: men(0), 黑方: men(1) }, moves: o.moves.filter((m) => m.allowed).map(uci) };
    if (facts || end) return all;
    const a = look(s, ms), best = a.move!, value = after(s, best, ms / 2);
    const own = (u: string) => { const m = find(s, u); if (!m?.allowed) return null; return uci(m) === uci(best) ? value : after(s, m, ms / 2); };
    const played = t.moves[i] && uci(t.moves[i]);
    return { ...all, best: { ...rule(s, uci(best)), chance: cut(value.chance) }, played: played ? { ...rule(s, played), chance: cut(own(played)!.chance) } : null,
      lines: (lines as string[][]).map((l) => ({ ...rule(s, l[0]), ...follow(s, l), chance: own(l[0]) && cut(own(l[0])!.chance) })) };
  },
  check({ game, ply, move, ms = 500 }) {
    const t = replay(game), i = ply ?? t.moves.length, s = t.history[i]; if (!s) return { error: `這局只有 ${t.moves.length} 步` }; if (R.result(s)) return { error: "這個局面已經分出勝負" };
    const r = rule(s, move); if (!r.allowed) return r;
    const m = find(s, move)!, x = R.forecast(s, m), v = after(s, m, ms), best = look(s, ms).move!;
    return { ...r, chance: cut(v.chance), best: uci(best), bestChance: cut(Math.max(v.chance, after(s, best, ms).chance)), strikes: x.strikes.map((p) => R.ROLE[p.role].name), doomed: !!x.doom };
  },
  /** 只看規則，不計算；用來做最後一道檢查 */
  rule({ game, ply, move }) { const t = replay(game), s = t.history[ply ?? t.moves.length]; return !s ? { error: "沒有這一步" } : R.result(s) ? { error: "這個局面已經分出勝負" } : rule(s, move); },
};

if (process.argv.includes("--serve")) createInterface({ input: process.stdin }).on("line", (l) => {
  let out: unknown; try { const q = JSON.parse(l); out = does[q.do](q); } catch (e) { out = { error: "這局讀不出來：" + (e as Error).message }; }
  process.stdout.write(JSON.stringify(out) + "\n");
});
