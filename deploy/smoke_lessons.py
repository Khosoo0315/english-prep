import json
import urllib.error
import urllib.request

data = json.dumps({"target_level": 5, "topic": "ажил", "count": 4}).encode()
req = urllib.request.Request(
    "http://127.0.0.1:8092/api/lessons/vocab",
    data=data, headers={"Content-Type": "application/json"}, method="POST",
)
try:
    with urllib.request.urlopen(req, timeout=120) as r:
        obj = json.loads(r.read().decode())
        print("CODE", r.status)
        print("intro:", obj["intro_mn"][:90])
        for w in obj["words"][:3]:
            print(f"- {w['word']} [{w['pronunciation']}] = {w['meaning_mn']}")
except urllib.error.HTTPError as e:
    print("HTTP", e.code, e.read().decode()[:400])
