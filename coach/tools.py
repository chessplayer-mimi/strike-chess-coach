"""教練能用的工具，以及每個工具需要的權限。

沒有權限的工具不會給模型看，硬要呼叫也會被拒絕。工具只能讀玩家放進來的對局，碰不到其他檔案，也不能上網。
"""
import json
import time
from collections import Counter
from dataclasses import dataclass
from typing import Callable

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from .audit import Audit
from .engines import EngineError, Rules, Stockfish
from .store import Store, StoreError

KINDS = {
    "order": "王令可以省下來", "mood": "士氣沒顧好", "guard": "沒防到士氣連鎖", "mated": "讓對手有必勝的走法", "missed_win": "錯過必勝的走法",
    "hang": "送子", "missed_capture": "該吃沒吃", "other": "其他較差的走法",
}
CLOSE = 0.03  # Stockfish 的走法在棋站算起來差不多好，就採用它


class Args(BaseModel):
    model_config = ConfigDict(extra="forbid")


GAME = Field(pattern=r"^[a-f0-9]{12}$", description="list_games 給的對局編號")
PLY = Field(ge=0, le=1000, description="第幾步之前的局面，從 0 開始，0 是開局")
MOVE = Field(pattern=r"^[a-h][1-8][a-h][1-8][nbrq]?$", description="走法，例如 e2e4；升變寫成 e7e8q")


class ListGames(Args):
    skip: int = Field(0, ge=0, le=1000, description="跳過最近幾局")


class ReviewGame(Args):
    game_id: str = GAME


class Analyze(Args):
    game_id: str = GAME
    ply: int = PLY


class CheckMove(Args):
    game_id: str = GAME
    ply: int = PLY
    move: str = MOVE


class Recall(Args):
    pass


class Record(Args):
    game_id: str = GAME
    plies: list[int] = Field(min_length=1, max_length=5, description="review_game 找到的哪幾步，填 ply")


class Advice(Args):
    reply: str = Field(min_length=1, max_length=4000, description="給玩家看的完整回答")
    game_id: str | None = Field(None, pattern=r"^[a-f0-9]{12}$", description="建議的走法屬於哪一局；沒有建議走法就填 null")
    ply: int | None = Field(None, ge=0, le=1000, description="建議的走法是哪一步之前的局面")
    move: str | None = Field(None, pattern=r"^[a-h][1-8][a-h][1-8][nbrq]?$", description="建議的走法；沒有就填 null")


@dataclass(frozen=True)
class Tool:
    args: type[Args]
    scope: str | None
    limit: int  # 一次提問最多用幾次
    about: str
    run: Callable


class Denied(Exception):
    pass


class Toolbox:
    """一次提問用一個，記得這次看過什麼、每個工具用了幾次。"""

    def __init__(self, scopes: frozenset, store: Store, rules: Rules, fish: Stockfish, audit: Audit):
        self.scopes, self.store, self.rules, self.fish, self.audit = scopes, store, rules, fish, audit
        self.used, self._games, self._slips, self.advice = Counter(), {}, {}, None
        self._saved: set = set()
        self.focus: str | None = None  # 正在談的那一局，不算進「以前」

    def allowed(self) -> dict[str, Tool]:
        return {n: t for n, t in TOOLS.items() if t.scope is None or t.scope in self.scopes}

    def schemas(self) -> list[dict]:
        return [{"name": n, "description": t.about, "input_schema": t.args.model_json_schema()} for n, t in self.allowed().items()]

    def call(self, name: str, raw: object, by: str = "model") -> tuple[str, bool]:
        """回傳（結果, 有沒有失敗）。不管成功、失敗或被拒絕都會記一筆。"""
        began, args, outcome = time.monotonic(), None, "ok"
        try:
            tool = TOOLS.get(name)
            if not tool or name not in self.allowed():
                raise Denied("沒有這個工具，或這次沒有權限使用")
            if self.used[name] >= tool.limit:
                raise Denied(f"{name} 這次最多用 {tool.limit} 次，已經用完了，請用手上的資料回答")
            self.used[name] += 1
            args = tool.args.model_validate(raw)
            out = tool.run(self, args)
            if isinstance(out, dict) and out.get("error"):
                outcome = "error"
        except Denied as e:
            out, outcome = {"error": str(e)}, "denied"
        except ValidationError as e:
            out, outcome = {"error": "參數不對：" + "；".join(f"{'.'.join(map(str, x['loc']))} {x['msg']}" for x in e.errors())}, "invalid"
        except (StoreError, EngineError) as e:
            out, outcome = {"error": f"暫時查不到：{e}"}, "error"
        # 模型亂填的參數可能是任何文字，沒通過檢查就不寫進紀錄
        safe = args.model_dump(exclude={"reply"}) if args else None
        text = json.dumps(out, ensure_ascii=False)
        self.audit.write("tool", tool=name if name in TOOLS else "unknown", by=by, args=safe, outcome=outcome, ms=round((time.monotonic() - began) * 1000), size=len(text))
        return text, outcome != "ok"

    def game(self, id: str) -> dict:
        if id not in self._games:
            self._games[id] = self.store.game(id)
        return self._games[id]

    # ---- 工具本體 ----
    def list_games(self, a: ListGames) -> dict:
        d = self.store.games(a.skip)
        return {"total": d["total"], "next_skip": d["next"], "games": d["games"]}

    def review_game(self, a: ReviewGame) -> dict:
        r = self.rules.ask("review", game=self.game(a.game_id), ms=5000)
        for f in r.get("faults", []):
            f["meaning"] = KINDS[f["kind"]]
            self._slips[a.game_id, f["ply"]] = f
        return r

    def analyze_position(self, a: Analyze) -> dict:
        game = self.game(a.game_id)
        facts = self.rules.ask("position", game=game, ply=a.ply, facts=True)
        if facts.get("error") or facts["over"]:
            return facts
        lines = self.fish.look(facts["fen"])
        p = self.rules.ask("position", game=game, ply=a.ply, ms=800, lines=[x["line"] for x in lines or []])
        views = [{**x, **y} for x, y in zip(lines or [], p.pop("lines"))]
        for v in views:
            v.pop("line")
        best = p.pop("best")
        first = views[0] if views else None
        # Stockfish 看不到士氣，所以它的首選要同時符合：棋站准走、不花王令、後續變化走得通、棋站的電腦也覺得差不多好
        sound = bool(first and first["allowed"] and not first["cost"] and first["holds"] == first["of"] and first["chance"] >= best["chance"] - CLOSE)
        p["stockfish"] = {"usable": sound, "note": "標準西洋棋的意見，在這個局面也適用" if sound else "它不知道士氣和王令，這個局面不能直接照做" if first else "Stockfish 沒有算出走法", "top": views}
        p["site_best"] = best
        p["suggestion"] = {"move": first["move"] if sound else best["move"], "san": first["san"] if sound else best["san"], "from": "Stockfish" if sound else "棋站規則的電腦", "chance": first["chance"] if sound else best["chance"], "cost": 0 if sound else best["cost"], "why": first["why"] if sound else best["why"]}
        return p

    def check_move(self, a: CheckMove) -> dict:
        return self.rules.ask("check", game=self.game(a.game_id), ply=a.ply, move=a.move)

    def recall_mistakes(self, _: Recall) -> dict:
        slips = [s for s in self.store.recall() if s["game"] != self.focus]
        count, recent = Counter(s["kind"] for s in slips), sorted(slips, key=lambda s: -s["at"])
        return {"total": len(slips), "games": len({s["game"] for s in slips}), "habits": [{"kind": k, "meaning": KINDS[k], "times": n, "games": len({s["game"] for s in slips if s["kind"] == k}), "latest": next({"game_id": s["game"], "ply": s["ply"], "played": s["san"]} for s in recent if s["kind"] == k)} for k, n in count.most_common() if k in KINDS]}

    def record_mistakes(self, a: Record) -> dict:
        """只能記引擎在這次提問裡確認過的錯誤，模型不能自己編，也不能寫自由文字進記憶"""
        new = [(a.game_id, p) for p in dict.fromkeys(a.plies)]
        if missing := [p for g, p in new if (g, p) not in self._slips]:
            return {"error": f"ply {missing} 不是 review_game 確認過的錯誤，不能記"}
        n = self.store.record([{"game": g, "ply": p, **{k: self._slips[g, p][k] for k in ("kind", "san", "drop")}} for g, p in new])
        self._saved.update(new)
        return {"saved": n}

    def give_advice(self, a: Advice) -> dict:
        """最後一道檢查：建議的走法要真的走得了"""
        if a.move:
            if a.game_id is None or a.ply is None:
                return {"error": "有建議走法時，game_id 和 ply 都要填"}
            r = self.rules.ask("rule", game=self.game(a.game_id), ply=a.ply, move=a.move)
            if r.get("error") or not r["allowed"]:
                return {"error": f"{a.move} 在棋站走不了：{r.get('error') or r['why']}。請換一步，或不要建議走法"}
            self.advice = {"reply": a.reply, "move": {"game_id": a.game_id, "ply": a.ply, "uci": a.move, "san": r["san"], "cost": r["cost"]}}
        else:
            self.advice = {"reply": a.reply, "move": None}
        return {"ok": True}

    def settle(self) -> None:
        """這次確認過但沒有記下來的錯誤，由程式補記。記憶不靠模型記得要記"""
        if "memory:write" not in self.scopes:
            return
        left: dict[str, list[int]] = {}
        for g, p in self._slips.keys() - self._saved:
            left.setdefault(g, []).append(p)
        for g, plies in left.items():
            self.call("record_mistakes", {"game_id": g, "plies": sorted(plies)}, by="server")


TOOLS: dict[str, Tool] = {
    "list_games": Tool(ListGames, "history:read", 5, "列出玩家交給教練的對局，最新的在前面，一次 30 局。", Toolbox.list_games),
    "review_game": Tool(ReviewGame, "engine:run", 3, "把整局看過一遍，找出玩家勝算掉最多的幾步（最多 5 步）、錯在哪一類、怎麼走比較好，以及雙方王令和罷工的統計。大約 5 秒。", Toolbox.review_game),
    "analyze_position": Tool(Analyze, "engine:run", 6, "分析某一步之前的局面：Stockfish 的前三名走法、每個走法在棋站規則下能不能走和要花多少王令、棋站規則電腦的最佳走法，以及實際走的那一步。yours 是 false 時，這個局面輪到對手走，勝算也是對手的。suggestion 是綜合兩者的建議。", Toolbox.analyze_position),
    "check_move": Tool(CheckMove, "engine:run", 10, "檢查一個走法在棋站能不能走、勝算多少、會不會讓自己人罷工。玩家問「如果我走這步呢」時用。", Toolbox.check_move),
    "recall_mistakes": Tool(Recall, "memory:read", 2, "讀出玩家在其他對局常犯的錯誤，依次數排列，不含正在看的這一局。", Toolbox.recall_mistakes),
    "record_mistakes": Tool(Record, "memory:write", 3, "把 review_game 找到的錯誤記進玩家的長期記憶。只能記 review_game 確認過的。", Toolbox.record_mistakes),
    "give_advice": Tool(Advice, None, 4, "交出最後的回答。每次都用這個結束。建議的走法會先檢查走不走得了，不行的話要換一步。", Toolbox.give_advice),
}
