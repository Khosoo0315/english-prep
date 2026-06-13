"""Smoke test the backend directly (no shell quoting). Run on the server."""
import json
import urllib.request
import urllib.error

URL = "http://127.0.0.1:8092/api/reading/generate"
data = json.dumps({"target_level": 13, "num_questions": 3}).encode()
req = urllib.request.Request(
    URL, data=data, headers={"Content-Type": "application/json"}, method="POST"
)
try:
    with urllib.request.urlopen(req, timeout=120) as r:
        body = r.read().decode()
        print("CODE", r.status)
        obj = json.loads(body)
        print("title:", obj.get("title"))
        print("questions:", len(obj.get("questions", [])))
        print("first q:", obj["questions"][0]["question"][:120])
except urllib.error.HTTPError as e:
    print("HTTPError", e.code)
    print(e.read().decode()[:800])
except Exception as e:  # noqa: BLE001
    print("ERROR", repr(e))
