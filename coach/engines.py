"""兩個引擎：棋站規則（Node 跑 rules/bridge.cjs）與 Stockfish（只懂標準西洋棋）。"""
import json
import select
import subprocess
import threading


class EngineError(Exception):
    pass


class Rules:
    """長駐的 Node 程序，一行問一行答。卡住或壞掉就重開。"""

    def __init__(self, node: str, bridge: str):
        self._cmd, self._p, self._lock = [node, bridge, "--serve"], None, threading.Lock()

    def ask(self, do: str, timeout: float = 30, **data) -> dict:
        with self._lock:
            if not self._p or self._p.poll() is not None:
                self._p = subprocess.Popen(self._cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, bufsize=0)
            try:
                self._p.stdin.write((json.dumps({"do": do, **data}) + "\n").encode())
                line = b""
                while not line.endswith(b"\n"):
                    if not select.select([self._p.stdout], [], [], timeout)[0]:
                        raise EngineError("規則引擎太久沒有回應")
                    chunk = self._p.stdout.read(65536)
                    if not chunk:
                        raise EngineError("規則引擎停了")
                    line += chunk
            except (EngineError, OSError) as e:
                self._p.kill()
                self._p.wait()
                self._p = None
                raise e if isinstance(e, EngineError) else EngineError("規則引擎停了") from e
        return json.loads(line)

    def close(self) -> None:
        with self._lock:
            if self._p:
                self._p.kill()
                self._p.wait()
                self._p = None


class Stockfish:
    """另外一個程式，用 UCI 文字協定溝通。"""

    def __init__(self, path: str):
        self._path, self._p, self._lock = path, None, threading.Lock()

    def _say(self, text: str) -> None:
        self._p.stdin.write((text + "\n").encode())

    def _until(self, word: bytes, timeout: float) -> list[str]:
        out = b""
        while not any(x.startswith(word) for x in out.split(b"\n")[:-1]):
            if not select.select([self._p.stdout], [], [], timeout)[0]:
                raise EngineError("Stockfish 太久沒有回應")
            chunk = self._p.stdout.read(65536)
            if not chunk:
                raise EngineError("Stockfish 停了")
            out += chunk
        return out.decode().splitlines()

    def look(self, fen: str, seconds: float = 0.4, lines: int = 3) -> list[dict]:
        """前幾名走法和後續變化，分數是輪到走的一方的。沒有走法可走時是空的"""
        with self._lock:
            try:
                if not self._p or self._p.poll() is not None:
                    self._p = subprocess.Popen([self._path], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, bufsize=0)
                    self._say("uci")
                    self._until(b"uciok", 10)
                    self._say("setoption name Threads value 1\nsetoption name Hash value 64")
                self._say(f"setoption name MultiPV value {lines}\nucinewgame\nposition fen {fen}\ngo movetime {round(seconds * 1000)}")
                said = self._until(b"bestmove", seconds + 10)
            except (EngineError, OSError) as e:
                self._stop()
                raise e if isinstance(e, EngineError) else EngineError("找不到或打不開 Stockfish，請看 README 的安裝步驟") from e
        found = {}
        for x in said:
            w = x.split()
            if w[:1] != ["info"] or "pv" not in w or "score" not in w or "lowerbound" in w or "upperbound" in w:
                continue
            kind, value = w[w.index("score") + 1 : w.index("score") + 3]
            found[int(w[w.index("multipv") + 1])] = {"line": w[w.index("pv") + 1 :][:6], "pawns": round(int(value) / 100, 2) if kind == "cp" else None, "mate": int(value) if kind == "mate" else None, "depth": int(w[w.index("depth") + 1])}
        return [found[k] for k in sorted(found)]

    def _stop(self) -> None:
        if self._p:
            self._p.kill()
            self._p.wait()
            self._p = None

    def close(self) -> None:
        with self._lock:
            self._stop()
