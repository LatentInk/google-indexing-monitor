import webbrowser
import sys
from pathlib import Path

import uvicorn

class BrowserServer(uvicorn.Server):
    async def startup(self, sockets=None):
        await super().startup(sockets=sockets)
        if self.started:
            webbrowser.open("http://localhost:8000")

if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    BrowserServer(uvicorn.Config("app.main:app", host="127.0.0.1", port=8000,
                                 access_log=False)).run()

