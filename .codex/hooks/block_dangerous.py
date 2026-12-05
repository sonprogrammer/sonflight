"""PreToolUse 훅: 위험한 셸 명령을 차단한다 (exit 2 + stderr)."""
import json
import re
import sys

DANGEROUS = re.compile(r"rm\s+-rf|git\s+push\s+--force|git\s+reset\s+--hard|DROP\s+TABLE", re.IGNORECASE)

payload = json.load(sys.stdin)
command = (payload.get("tool_input") or {}).get("command", "")
if isinstance(command, list):
    command = " ".join(command)

if DANGEROUS.search(command):
    print("BLOCKED: 위험한 명령어가 감지되었습니다.", file=sys.stderr)
    sys.exit(2)
