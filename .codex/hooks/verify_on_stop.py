"""Stop 훅: 턴이 끝날 때 lint/build/test를 실행하고, 실패하면 고치도록 한 번 되돌려 보낸다.

Codex Stop 훅은 stdout에 JSON을 출력해야 한다.
- 통과(또는 package.json 없음, 이미 한 번 되돌려 보낸 턴) → {}
- 실패 → {"decision": "block", "reason": ...} : reason이 다음 프롬프트가 된다.
"""
import json
import subprocess
import sys
from pathlib import Path

payload = json.load(sys.stdin)
cwd = Path(payload.get("cwd") or ".")

if payload.get("stop_hook_active") or not (cwd / "package.json").exists():
    print("{}")
    sys.exit(0)

for script in ("lint", "build", "test"):
    r = subprocess.run(["npm", "run", script], cwd=cwd, capture_output=True, text=True)
    if r.returncode != 0:
        tail = (r.stdout + r.stderr)[-3000:]
        print(json.dumps({
            "decision": "block",
            "reason": f"`npm run {script}`가 실패했다. 아래 출력을 보고 고쳐라.\n\n{tail}",
        }, ensure_ascii=False))
        sys.exit(0)

print("{}")
