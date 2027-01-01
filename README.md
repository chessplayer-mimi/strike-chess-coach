# 西洋棋教練

[會罷工的西洋棋](https://strike-chess.xn--9pr509j.tw)的本地外掛。在棋站下載自己下完的對局，交給裝在自己電腦上的教練，它會告訴你哪一步可以更好，也會記得你常犯的錯。

一般的西洋棋引擎看不到士氣、王令和罷工，建議的走法常常走不了。這個教練會用棋站的規則檢查每一個建議。

棋局和記憶都留在你的電腦上。用免費的本機模型，或不用語言模型，都不會產生費用。

> English: a local coach for [Strike Chess](https://strike-chess.xn--9pr509j.tw). Download a finished game from the site, load it at `http://localhost:8010`, and ask what to improve. Run `docker compose up --build` to start it. The page and answers are in Chinese.

## 安裝

選一種就好。第一次會下載東西，要等幾分鐘。

**用 Docker**

    git clone https://github.com/chessplayer-mimi/strike-chess-coach.git
    cd strike-chess-coach
    docker compose up --build

**不用 Docker（Mac）**，要有 [Homebrew](https://brew.sh)、Python 3.10 以上和 Node.js 20 以上

    brew install stockfish node python
    git clone https://github.com/chessplayer-mimi/strike-chess-coach.git
    cd strike-chess-coach
    python3 -m venv .venv
    .venv/bin/pip install -r requirements.txt
    .venv/bin/python -m coach

再打開 http://localhost:8010 。

## 怎麼跟會罷工的西洋棋搭配

**直接在棋站問**（電腦上的 Chrome 或 Edge）

1. 讓教練開著。到[棋站](https://strike-chess.xn--9pr509j.tw)登入，在首頁打開「戰績和歷史戰局」，重播想問的那一局。以前下的也可以。沒登入的對局不會留下紀錄。
2. 在「問教練」按「連接外掛教練」。瀏覽器會問能不能連到這台電腦上的程式，按允許。
3. 停在想問的那一步，打字問，再按「問外掛教練」。

**下載檔案再放進來**（Safari，或上面的方法連不到時）

1. 在棋站重播那一局，按「下載給教練」。
2. 打開 http://localhost:8010 ，選剛才下載的檔案，可以一次選很多個。
3. 用「上一步」「下一步」停在想問的那一步，按「問教練」。

可以看線上對戰、同機對戰和對電腦的對局。挑戰、戰役這些單人模式有額外的過關條件，外掛教練不懂，所以不能用。

傳給教練的棋局只有走法、角色和勝負，沒有你或對手的名字。

## 接上語言模型

不接也能用：教練會照固定順序分析你停的那一步，但看不懂問題的內容。接上之後才能自由提問。

**免費，在自己的電腦上跑。** 安裝 [Ollama](https://ollama.com)，開一個終端機：

    OLLAMA_CONTEXT_LENGTH=32768 ollama serve

如果顯示 11434 埠已經有人用，先結束選單列上的 Ollama 再執行。另一個終端機：

    ollama pull gemma4:26b

    # 用 Docker
    COACH_MODEL=gemma4:26b docker compose up --build

    # 不用 Docker
    COACH_MODEL=gemma4:26b ANTHROPIC_BASE_URL=http://localhost:11434 ANTHROPIC_API_KEY=ollama .venv/bin/python -m coach

`gemma4:26b` 在 32GB 記憶體的 M5 Mac 上測過，問一步大約要一分半到兩分鐘。換別的模型要選支援工具呼叫（tools）的。

**付費的 Claude。** 設定 `COACH_MODEL=claude-opus-5-6` 和自己的 `ANTHROPIC_API_KEY`；用 Docker 還要設 `ANTHROPIC_BASE_URL=https://api.anthropic.com`。每次提問都會收費，問題和棋局會送到 Anthropic。付費的模型還沒有實際測過。

## 它怎麼想

語言模型用 function calling 呼叫下面的工具，自己不算棋。`analyze_position` 先讓 Stockfish 算前三名走法，再把每一步放進棋站的規則走一次，看准不准走、要花多少王令、後面會不會卡住，並用棋站的電腦算勝算。Stockfish 的首選走得通才採用，不然改用棋站電腦的走法。交出回答前還會再檢查一次，走不了的建議會被退回。

| 工具 | 做什麼 | 權限 | 一次提問最多 |
|---|---|---|---|
| `list_games` | 列出放進來的對局 | `history:read` | 5 |
| `review_game` | 找出整局最可惜的幾步 | `engine:run` | 3 |
| `analyze_position` | 分析一個局面 | `engine:run` | 6 |
| `check_move` | 檢查一個走法 | `engine:run` | 10 |
| `recall_mistakes` | 讀常犯的錯 | `memory:read` | 2 |
| `record_mistakes` | 記下這局的錯 | `memory:write` | 3 |
| `give_advice` | 檢查並交出回答 | 不用 | 4 |

- **權限**：用 `COACH_SCOPES` 調整。例如 `COACH_SCOPES=history:read,engine:run` 就不會有記憶。沒有權限的工具，模型看不到，硬要呼叫也會被拒絕。
- **紀錄**：每次呼叫寫一行到 `data/calls.jsonl`，有工具、參數、結果和毫秒，不記問題和回答。用 Docker 時執行 `docker compose exec coach cat /data/calls.jsonl`。
- **記憶**：只存 `review_game` 確認過的錯誤種類、哪一局和第幾步，最多 300 個。網頁上可以一次清除。
- **連線**：只有這台電腦打得開。棋站的網頁可以放進一局和提問，看不到你放進來的其他對局，也不能清除；其他網站都不能連。棋站換網址時用 `COACH_SITE` 設定，想完全關掉就設成 `COACH_SITE=off`。
- **更新**：`git pull` 之後重新啟動；用 Docker 就再執行一次 `docker compose up --build`。

## 準不準

用 58 題固定棋局考「該走哪一步」，對錯照棋站規則算。

| | 走得了 | 走對 |
|---|---|---|
| 隨便選一步 | | 10% |
| 只聽 Stockfish | 93% 到 95% | 81% 到 84% |
| 只聽棋站的電腦 | 100% | 93% 到 95% |
| 教練的分析工具，不用語言模型 | 100% | 91% 到 93% |
| 接上 `gemma4:26b` | 100% | 97%（56/58） |

看這些數字時要注意：

- 只聽棋站的電腦，成績和教練的分析工具差不多。所以在這些題目上，沒有看出 Stockfish 讓走法變準；它的用處是提供標準西洋棋的意見來對照。
- 「只聽棋站的電腦」用每步 0.1 到 0.8 秒跑了 6 次，其他不接語言模型的兩列在 2026-12-30 各跑了 5 次。最後一列只跑一次，95% 信賴區間是 88% 到 99%，而且 58 題裡有 51 題和工具的建議一樣，不能說語言模型讓走法變準。那次用的是同一套教練放在棋站裡的版本，這個獨立版還沒有接模型重考。
- 58 題裡有 20 題是特地挑 Stockfish 會踩到罷工規則的局面，所以 Stockfish 的分數會比平常的對局低。
- 有 32 題的答案來自棋站自己的電腦，教練也用同一套，所以對教練比較有利。另外 26 題的答案是試完所有走法證明出來的。
- 只考走法，沒有考文字解釋。

自己跑一次，大約半分鐘：

    .venv/bin/python eval/run.py

加上 `--model` 會考接上語言模型的教練，用本機模型大約要一小時。

## 已知的問題

- 接上語言模型時，文字有時會講錯 Stockfish 的意見。走法有檢查過，解釋沒有。
- 接上語言模型時，說的「第幾步」可能是內部編號，和畫面上的回合不同。

## 開發

`rules/` 的 `rules.ts`、`review.ts`、`ai-deep.ts` 是從棋站複製來的規則、對局分析和電腦棋手。棋站改規則時要一起更新，再執行 `sh build.sh` 重做 `bridge.cjs`。

    .venv/bin/pip install pytest httpx
    .venv/bin/python -m pytest

## 授權

這個 repo 的程式用 [MIT 授權](LICENSE)，包含 `rules/` 裡的棋站規則。

Stockfish 不在 MIT 的範圍內。它是另外安裝的程式，沒有放在這個 repo 裡，授權是 [GPL-3](https://github.com/official-stockfish/Stockfish/blob/master/Copying.txt)。用 `Dockerfile` 做出來的映像檔會包含 Stockfish，要把映像檔散布給別人的話，請一併遵守 GPL-3。
