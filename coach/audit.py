"""每次工具和模型呼叫都記一行 JSON。寫在 data/calls.jsonl。

記的是用了什麼工具、參數、結果和時間，不記問題和回答的內容。
"""
import json
import threading
import time

_lock = threading.Lock()


class Audit:
    def __init__(self, request: str, path: str = ""):
        self.request, self.path, self.rows = request, path, []

    def write(self, event: str, **data) -> None:
        row = {"time": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "event": event, "request": self.request, **data}
        self.rows.append(row)
        if self.path:
            with _lock, open(self.path, "a", encoding="utf-8") as f:
                f.write(json.dumps(row, ensure_ascii=False) + "\n")
