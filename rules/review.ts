// 對局分析：下完之後找出士氣或王令沒顧好的幾步。單純的西洋棋失誤不列出來。
// 每一步都是把「實際走的」和「電腦找到的」拿去往下算，比較勝算差多少；不是標準答案。
import * as R from "./rules";
import { dig } from "./ai-deep";

export type Kind = "order" | "mood" | "guard";
export const FAULTS: Record<Kind, string> = { order: "王令可以省下來", mood: "士氣沒顧好", guard: "沒防到士氣連鎖" };
/** at：第幾步之前的局面（從 0 起算）；drop：勝算少了多少，0 到 1 */
export interface Fault { at: number; color: R.Color; kind: Kind; drop: number; text: string; from: number; to: number; best: { from: number; to: number; cost: number } }
export interface Sum { moves: number; takes: number; spent: number; forced: number; worth: number; struck: number; caused: number }
export interface Report { faults: Fault[]; sums: [Sum, Sum] }

const NAME: Record<R.Kind, string> = { P: "兵", N: "騎士", B: "主教", R: "城堡", Q: "皇后", K: "國王" };
const BIG = 0.15, KEEP = 5;
/** 分數換成勝算，這樣大勝時少賺一點不會被當成失誤 */
export const chance = (v: number) => 1 / (1 + Math.exp(-Math.max(-3000, Math.min(3000, v)) / 260));
/** 輪到走的一方的分數；棋局已經結束就直接看結果 */
export function look(s: R.State, ms: number): { score: number; move: R.Move | null } {
  const o = R.orders(s), r = R.result(s, o);
  if (r) return { score: r.winner === null ? 0 : r.winner === s.turn ? 100_000 : -100_000, move: null };
  const d = dig(s, ms, () => 0, 1);
  return { score: d.score, move: o.moves.find((m) => m.allowed && m.from === d.from && m.to === d.to && m.promo === d.promo)! };
}
/** 對方有幾個人因為這一步洩氣，其中幾個罷工 */
const shaken = (r: R.Applied, c: R.Color) => { const l = r.changes.filter((x) => x.color === c && x.amount < 0); return { men: new Set(l.map((x) => x.id)).size, off: l.filter((x) => !x.now).length }; };

export function sums(history: R.State[], moves: R.Move[]): [Sum, Sum] {
  const out = [0, 1].map(() => ({ moves: 0, takes: 0, spent: 0, forced: 0, worth: 0, struck: 0, caused: 0 })) as [Sum, Sum];
  moves.forEach((m, i) => {
    const me = history[i].turn, x = out[me]; x.moves++; if (m.capture >= 0) x.takes++; if (m.cost) { x.spent += m.cost; x.forced++; x.worth++; }
    for (const e of R.play(history[i], m).events) if (e.type === "strike") { out[e.color!].struck++; if (e.color !== me) x.caused++; }
  });
  return out;
}

/** 說清楚這一步的士氣或王令可惜在哪裡；和這兩件事無關就回傳 null */
export function explain(s: R.State, m: R.Move, next: R.Applied, best: R.Move, reply: R.Move | null): { kind: Kind; text: string } | null {
  const me = s.turn, foe = (1 - me) as R.Color, his = ["白方", "黑方"][foe], mover = s.board[m.from]!, who = R.ROLE[mover.role].name;
  const back = reply ? R.play(next.state, reply) : null, end = back && R.result(back.state), lost = reply && reply.capture >= 0 ? next.state.board[reply.capture]! : null;
  const off = next.changes.some((x) => x.id === mover.id) && R.onStrike(next.state.board[m.to]!);
  if (end?.reason === R.STRUCK && end.winner === foe) return { kind: "mood", text: `走完之後，${his}一將軍就贏了，因為能救國王的人都在罷工。` };
  if (m.cost && !best.cost) return { kind: "order", text: `花了 ${m.cost} 點王令強迫${who}${off ? "，他還因此罷工" : ""}。另一步不用花王令，結果更好。` };
  if (m.cost && off) return { kind: "mood", text: `強迫${who}之後，他的士氣歸零，罷工了，後面就幫不上忙。` };
  if (back && lost) { const x = shaken(back, me); if (x.men > 1 || x.off) return { kind: "guard", text: `${his}下一步可以吃掉 ${R.square(reply!.capture)} 的${NAME[lost.kind]}，讓你 ${x.men} 個人洩氣${x.off ? `，其中 ${x.off} 個罷工` : ""}。` }; }
  return null;
}

/** 一邊算一邊回報進度（0 到 1），算完回傳報告。ms 是整局大約要花的時間 */
export function* review(history: R.State[], moves: R.Move[], sides: R.Color[], ms = 6000): Generator<number, Report> {
  const each = Math.max(20, Math.min(100, ms / history.length)), seen: ReturnType<typeof look>[] = [];
  for (let i = 0; i < history.length; i++) { seen.push(look(history[i], each)); yield (i + 1) / history.length * 0.8; }
  const out = sums(history, moves), rough = moves.map((m, i) => ({ i, m, drop: chance(seen[i].score) - chance(-seen[i + 1].score) })).filter((x) => sides.includes(history[x.i].turn) && !history[x.i].pass && x.drop > BIG * 0.7 && !!seen[x.i].move && (!!x.m.cost || !!explain(history[x.i], x.m, R.play(history[x.i], x.m), seen[x.i].move!, seen[x.i + 1].move))).sort((a, b) => b.drop - a.drop).slice(0, 10);
  const faults: Fault[] = [];
  for (const [k, { i, m }] of rough.entries()) {
    // 粗算覺得可惜的，再用比較久的時間確認一次，免得冤枉人
    const s = history[i], a = look(s, each * 4), b = look(history[i + 1], each * 4), drop = chance(a.score) - chance(-b.score), best = a.move;
    if (best && drop > BIG && !(best.from === m.from && best.to === m.to)) {
      const why = explain(s, m, R.play(s, m), best, b.move);
      if (why) faults.push({ at: i, color: s.turn, drop, from: m.from, to: m.to, best: { from: best.from, to: best.to, cost: best.cost }, ...why });
      if (m.cost) out[s.turn].worth--;
    }
    yield 0.8 + (k + 1) / rough.length * 0.2;
  }
  return { faults: faults.sort((a, b) => b.drop - a.drop).slice(0, KEEP), sums: out };
}
