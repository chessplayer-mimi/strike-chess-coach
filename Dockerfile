FROM node:22-bookworm-slim AS node

# Ubuntu 24.04 的 Stockfish 是 16
FROM ubuntu:24.04
RUN apt-get update && apt-get install -y --no-install-recommends stockfish python3 python3-venv && rm -rf /var/lib/apt/lists/*
COPY --from=node /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY requirements.txt .
RUN python3 -m venv /venv && /venv/bin/pip install --no-cache-dir -r requirements.txt
COPY rules/bridge.cjs rules/
COPY coach coach
RUN useradd --system coach && mkdir /data && chown coach /data
USER coach
ENV PATH=/venv/bin:$PATH STOCKFISH=/usr/games/stockfish COACH_DATA=/data HOST=0.0.0.0 PORT=8010 PYTHONUNBUFFERED=1
CMD ["python", "-m", "coach"]
