"""玩家放進來的對局和教練的記憶，都存在這台電腦的 data/coach.json，不會傳到別的地方。"""
import json
import os
import re
import threading
import time
from pathlib import Path

GAMES, SLIPS, PAGE = 200, 300, 30


class StoreError(Exception):
    pass


def clean(g: object) -> dict:
    """只留下棋需要的欄位。名字一律丟掉：那是玩家打的字，不該進到語言模型"""
    try:
        moves, squads = g["moves"], g["squads"]
        good = (
            re.fullmatch(r"[a-f0-9]{12}", g["id"]) and g["mode"] in ("online", "local", "bot") and g["side"] in (0, 1) and g["result"] in ("win", "loss", "draw")
            and 1 <= len(moves) <= 1000 and len(squads) == 2 and all(len(q) == 16 for q in squads)
            and all(len(m) in (2, 3) and all(type(n) is int and 0 <= n < 64 for n in m[:2]) and (len(m) == 2 or m[2] in ("N", "B", "R", "Q")) for m in moves)
        )
        if not good:
            raise ValueError
        at, level, stop = g.get("at"), g.get("level"), g.get("pass")
        return {
            "id": g["id"], "mode": g["mode"], "side": g["side"], "result": g["result"], "moves": moves,
            "at": at if type(at) is int and 0 < at < 10**13 else int(time.time() * 1000), "level": level if isinstance(level, str) and re.fullmatch(r"[a-z]{1,16}", level) else None,
            "squads": [[{"role": re.fullmatch(r"[a-z]{1,16}", x["role"])[0], "name": ""} for x in q] for q in squads], **({"pass": stop} if type(stop) is int and 0 <= stop < len(moves) else {}),
        }
    except (KeyError, TypeError, ValueError, IndexError) as e:
        raise StoreError("這不是「會罷工的西洋棋」的棋局，請從棋站重新下載") from e


class Store:
    def __init__(self, folder: Path):
        folder.mkdir(parents=True, exist_ok=True)
        self._path, self._lock = folder / "coach.json", threading.RLock()
        self._d = json.loads(self._path.read_text("utf-8")) if self._path.exists() else {"games": {}, "slips": {}}

    def _save(self) -> None:
        new = self._path.with_suffix(".tmp")
        new.write_text(json.dumps(self._d, ensure_ascii=False), "utf-8")
        os.replace(new, self._path)

    def add(self, g: dict) -> None:
        with self._lock:
            games = self._d["games"]
            games[g["id"]] = g
            for old in sorted(games.values(), key=lambda x: x["at"])[: max(0, len(games) - GAMES)]:
                del games[old["id"]]
            self._save()

    def games(self, skip: int = 0) -> dict:
        with self._lock:
            all_ = sorted(self._d["games"].values(), key=lambda x: -x["at"])
        page = [{"id": g["id"], "date": time.strftime("%Y-%m-%d", time.localtime(g["at"] / 1000)), "mode": g["mode"], "level": g["level"], "side": "both" if g["mode"] == "local" else "black" if g["side"] else "white", "result": g["result"], "plies": len(g["moves"])} for g in all_[skip : skip + PAGE]]
        return {"total": len(all_), "next": skip + PAGE if skip + PAGE < len(all_) else None, "games": page}

    def game(self, id: str) -> dict:
        with self._lock:
            if id not in self._d["games"]:
                raise StoreError("找不到這一局")
            return self._d["games"][id]

    def recall(self) -> list[dict]:
        with self._lock:
            return list(self._d["slips"].values())

    def record(self, slips: list[dict]) -> int:
        """同一局同一步重看不會重複算"""
        with self._lock:
            for s in slips:
                self._d["slips"][f"{s['game']}:{s['ply']}"] = {"at": self.game(s["game"])["at"], **s}
            for k in sorted(self._d["slips"], key=lambda k: self._d["slips"][k]["at"])[: max(0, len(self._d["slips"]) - SLIPS)]:
                del self._d["slips"][k]
            self._save()
        return len(slips)

    def clear(self) -> None:
        with self._lock:
            self._d = {"games": {}, "slips": {}}
            self._save()
