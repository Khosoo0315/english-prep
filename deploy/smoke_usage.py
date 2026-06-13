import json
import urllib.request

BASE = "http://127.0.0.1:8092"

# Trigger one (cheap) call so usage gets recorded.
body = json.dumps({"question": "hello гэж юу гэсэн үг вэ?", "target_level": 5}).encode()
req = urllib.request.Request(
    BASE + "/api/lessons/ask", data=body,
    headers={"Content-Type": "application/json"}, method="POST",
)
r = urllib.request.urlopen(req, timeout=120)
print("ask call:", r.status)

# Read the usage summary.
u = json.loads(urllib.request.urlopen(BASE + "/api/usage", timeout=30).read().decode())
print("calls:", u["calls"], "| cost_usd:", u["cost_usd"])
print("input:", u["input_tokens"], "| output:", u["output_tokens"])
print("by_feature:", json.dumps(u["by_feature"], ensure_ascii=False))
