"""End-to-end test through nginx exactly as the browser hits it:
HTTPS, SNI+Host = mobione, path /english-prep/api/... . Run on the server."""
import http.client
import json
import socket
import ssl

ctx = ssl._create_unverified_context()


class MobioneConn(http.client.HTTPSConnection):
    def connect(self):
        sock = socket.create_connection((self.host, self.port), self.timeout)
        self.sock = ctx.wrap_socket(sock, server_hostname="mobione")


conn = MobioneConn("127.0.0.1", 443, timeout=120)
body = json.dumps({"target_level": 13, "num_questions": 3})
conn.request(
    "POST", "/english-prep/api/reading/generate",
    body=body, headers={"Content-Type": "application/json", "Host": "mobione"},
)
r = conn.getresponse()
data = r.read().decode()
print("CODE", r.status)
try:
    obj = json.loads(data)
    print("title:", obj.get("title"))
    print("questions:", len(obj.get("questions", [])))
except Exception:
    print(data[:400])
