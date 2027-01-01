"""設定都從環境變數來。金鑰不寫進程式，也不寫進紀錄。"""
import os
from dataclasses import dataclass, field
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
SCOPES = ("history:read", "engine:run", "memory:read", "memory:write")


def scopes() -> frozenset:
    """預設全部都給。想讓教練不記得東西，就設 COACH_SCOPES=history:read,engine:run"""
    asked = {x.strip() for x in os.getenv("COACH_SCOPES", ",".join(SCOPES)).split(",") if x.strip()}
    if bad := asked - set(SCOPES):
        raise ValueError(f"COACH_SCOPES 有不認得的權限：{', '.join(sorted(bad))}")
    return frozenset(asked)


@dataclass(frozen=True)
class Config:
    # 空的就不用語言模型，照固定順序呼叫同一組工具
    model: str = field(default_factory=lambda: os.getenv("COACH_MODEL", ""))
    effort: str = field(default_factory=lambda: os.getenv("COACH_EFFORT", "medium"))
    stockfish: str = field(default_factory=lambda: os.getenv("STOCKFISH", "stockfish"))
    node: str = field(default_factory=lambda: os.getenv("NODE", "node"))
    data: Path = field(default_factory=lambda: Path(os.getenv("COACH_DATA", str(HERE / "data"))))
    scopes: frozenset = field(default_factory=scopes)
    # 棋站的網址，只有它的網頁可以連進來（網址列的 strike-chess.諭吉.tw 在程式裡是這樣寫）
    site: str = field(default_factory=lambda: os.getenv("COACH_SITE", "https://strike-chess.xn--9pr509j.tw"))
    bridge: str = str(HERE / "rules" / "bridge.cjs")
