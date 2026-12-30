"""固定棋局的考試：建議的走法有幾成是對的。照棋站規則算，不是照標準西洋棋。

    python eval/run.py                    # 教練的分析工具（不用語言模型，免費）
    COACH_MODEL=... python eval/run.py --model   # 加考整個 Agent（用付費 API 的話會收費）

合規率：建議的走法在棋站真的走得了。正確率：建議的走法在答案裡，走不了的算錯。
"""
import argparse
import json
import math
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from coach.agent import Ask, client, talk  # noqa: E402
from coach.audit import Audit  # noqa: E402
from coach.config import Config  # noqa: E402
from coach.engines import Rules, Stockfish  # noqa: E402
from coach.tools import Toolbox  # noqa: E402

HERE = Path(__file__).resolve().parent
KINDS = {"win": "必勝題", "save": "保命題", "clash": "規則衝突題", "plain": "一般題"}
cfg = Config()


class Desk:
    """考場裡的資料：只有這一題的棋局，沒有記憶"""

    def __init__(self, item):
        self.item = item

    def games(self, skip=0):
        return {"total": 1, "next": None, "games": [{"id": self.item["id"], "plies": len(self.item["moves"])}]}

    def game(self, id):
        return {"mode": "bot", "side": len(self.item["moves"]) % 2, "moves": self.item["moves"], "squads": self.item["squads"]}


def share(items: list, model: bool) -> list[dict]:
    rules, fish, out = Rules(cfg.node, cfg.bridge), Stockfish(cfg.stockfish), []
    for x in items:
        audit = Audit("eval")
        box = Toolbox(frozenset({"history:read", "engine:run"}), Desk(x), rules, fish, audit)
        ply = len(x["moves"])
        text, bad = box.call("analyze_position", {"game_id": x["id"], "ply": ply}, by="eval")
        p = json.loads(text)
        if bad:
            raise RuntimeError(text)
        top = p["stockfish"]["top"]
        row = {"id": x["id"], "kind": x["kind"], "proof": x["proof"], "luck": len(x["good"]) / x["allowed"], "stockfish": top[0]["move"] if top else None, "tools": p["suggestion"]["move"], "from": p["suggestion"]["from"]}
        if model:
            ask = Ask("這個局面輪到我走，我該走哪一步？", x["id"], ply)
            r = talk(ask, Toolbox(box.scopes, box.store, rules, fish, audit), cfg, client())
            row["agent"] = r["move"]["uci"] if r["move"] and r["move"]["ply"] == ply else None
            row["tokens"] = [sum(a.get(k, 0) for a in audit.rows) for k in ("tokens_in", "tokens_cached", "tokens_out")]
        for who in ("stockfish", "tools", "agent"):
            if who in row:
                ok = bool(row[who]) and rules.ask("rule", game=box.game(x["id"]), ply=ply, move=row[who]).get("allowed", False)
                row[who + "_legal"], row[who + "_right"] = ok, ok and row[who] in x["good"]
        out.append(row)
    rules.close()
    fish.close()
    return out


def spread(k: int, n: int) -> str:
    """95% 信賴區間（Wilson）：題目不多，要看得出誤差有多大"""
    p, z = k / n, 1.96
    mid, half = (p + z * z / (2 * n)) / (1 + z * z / n), z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return f"{k}/{n} = {p:.0%}（{mid - half:.0%} 到 {mid + half:.0%}）"


def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("--model", action="store_true")
    a.add_argument("--jobs", type=int, default=min(4, os.cpu_count() or 1))
    a.add_argument("--least", type=float, default=0, help="工具的正確率低於這個數字就算沒過，給自動測試用")
    o = a.parse_args()
    if o.model and not cfg.model:
        a.error("--model 要先設定 COACH_MODEL")
    items = json.loads((HERE / "positions.json").read_text())
    with ThreadPoolExecutor(o.jobs) as pool:
        rows = [r for part in pool.map(lambda i: share(items[i :: o.jobs], o.model), range(o.jobs)) for r in part]
    names = {"stockfish": "只聽 Stockfish", "tools": "教練的分析工具", **({"agent": f"整個 Agent（{cfg.model}）"} if o.model else {})}
    print(f"共 {len(rows)} 題。隨便選一步的正確率是 {sum(r['luck'] for r in rows) / len(rows):.0%}\n")
    for who, name in names.items():
        print(name)
        print("  合規率", spread(sum(r[who + "_legal"] for r in rows), len(rows)))
        print("  正確率", spread(sum(r[who + "_right"] for r in rows), len(rows)))
        for k, label in KINDS.items():
            if part := [r for r in rows if r["kind"] == k]:
                print(f"    {label}", spread(sum(r[who + "_right"] for r in part), len(part)))
    (HERE / "last.json").write_text(json.dumps(sorted(rows, key=lambda r: r["id"]), ensure_ascii=False, indent=1))
    if (score := sum(r["tools_right"] for r in rows) / len(rows)) < o.least:
        sys.exit(f"沒過：{score:.0%} 低於 {o.least:.0%}")


if __name__ == "__main__":
    main()
