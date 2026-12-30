import os

import uvicorn

# 預設只有這台電腦連得到。HOST 只給 Docker 用，對外的連接埠在 compose.yaml 限制成本機
port = int(os.getenv("PORT", "8010"))
print(f"打開 http://localhost:{port}")
uvicorn.run("coach.main:app", host=os.getenv("HOST", "127.0.0.1"), port=port, access_log=False)
