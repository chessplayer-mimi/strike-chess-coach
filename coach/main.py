"""教練的網頁和服務，只給這台電腦自己用。執行：python -m coach"""
import json
import secrets
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, JSONResponse, Response
from pydantic import BaseModel, ConfigDict, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .agent import Ask, Unavailable, answer
from .audit import Audit
from .config import Config
from .engines import EngineError, Rules, Stockfish
from .store import Store, StoreError, clean
from .tools import KINDS, Toolbox

cfg = Config()
store, rules, fish = Store(cfg.data), Rules(cfg.node, cfg.bridge), Stockfish(cfg.stockfish)
ID = r"^[a-f0-9]{12}$"


@asynccontextmanager
async def life(_: FastAPI):
    yield
    rules.close()
    fish.close()


app = FastAPI(title="西洋棋教練", lifespan=life, docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])


# 棋站重播對局時可以直接問這裡，但只能用這幾項：看教練在不在、放進一局、提問。看不到別的對局和記憶，也不能清除
FROM_SITE = {"/hello": "GET", "/games": "POST", "/ask": "POST"}


@app.middleware("http")
async def same_site(request: Request, go):
    """別的網站可以叫瀏覽器連到這台電腦，所以只收自己網頁和棋站送來的"""
    origin = request.headers.get("origin")
    if not origin or origin == f"{request.url.scheme}://{request.headers.get('host')}":
        return await go(request)
    asked = request.headers.get("access-control-request-method") if request.method == "OPTIONS" else request.method
    if origin != cfg.site or FROM_SITE.get(request.url.path) != asked:
        return JSONResponse({"detail": "other_site"}, 403)
    out = Response(status_code=204) if request.method == "OPTIONS" else await go(request)
    out.headers.update({"access-control-allow-origin": origin, "access-control-allow-methods": asked, "access-control-allow-headers": "content-type", "vary": "origin"})
    return out


@app.get("/hello")
def hello() -> dict:
    return {"coach": 1, "model": bool(cfg.model)}


class Paste(BaseModel):
    text: str = Field(max_length=30_000)


class Question(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question: str = Field(min_length=1, max_length=500)
    game_id: str | None = Field(None, pattern=ID)
    ply: int | None = Field(None, ge=0, le=1000)
    lang: str = Field("zh", pattern="^(zh|en)$")


@app.get("/", response_class=HTMLResponse)
def page() -> str:
    return Path(__file__).with_name("page.html").read_text("utf-8")


@app.get("/games")
def games(skip: int = 0) -> dict:
    return {**store.games(max(0, skip)), "model": cfg.model}


@app.post("/games")
def add(p: Paste) -> dict:
    try:
        d = json.loads(p.text)
        g = clean(d.get("game") if isinstance(d, dict) and d.get("strike_chess") == 1 else None)
        film = rules.ask("film", game=g)
    except (ValueError, StoreError) as e:
        raise HTTPException(400, "這不是「會罷工的西洋棋」的棋局，請從棋站重新下載") from e
    except EngineError as e:
        raise HTTPException(502, str(e)) from e
    if film.get("error") or len(film["frames"]) < 2:
        raise HTTPException(400, "這局和教練知道的規則不合，看不了")
    store.add(g)
    return {"id": g["id"], "cut": film["cut"]}


@app.get("/games/{id}")
def film(id: str) -> dict:
    try:
        g = store.game(id)
        return {**rules.ask("film", game=g), "side": g["side"], "mode": g["mode"]}
    except StoreError as e:
        raise HTTPException(404, str(e)) from e
    except EngineError as e:
        raise HTTPException(502, str(e)) from e


@app.post("/ask")
def ask(q: Question) -> dict:
    audit = Audit(secrets.token_hex(6), str(cfg.data / "calls.jsonl"))
    try:
        out = answer(Ask(q.question, q.game_id, q.ply, q.lang), Toolbox(cfg.scopes, store, rules, fish, audit), cfg)
    except Unavailable as e:
        raise HTTPException(502, "連不上語言模型。請確認 Ollama 開著、模型名稱正確，或把 COACH_MODEL 拿掉") from e
    audit.write("ask", outcome="failed" if out.get("failed") else "ok", mode=out["mode"], calls=len(out["tools"]))
    return out


@app.get("/memory")
def memory() -> dict:
    n: dict[str, int] = {}
    for s in store.recall():
        n[s["kind"]] = n.get(s["kind"], 0) + 1
    return {"total": sum(n.values()), "kinds": [{"name": KINDS[k], "times": v} for k, v in sorted(n.items(), key=lambda x: -x[1])]}


@app.post("/forget")
def forget() -> dict:
    store.clear()
    return {"ok": True}
