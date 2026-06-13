"""Recursively upload a local file/dir to the server over SFTP.

Usage:
    python deploy/rput.py <local_path> <remote_path>
Creates remote directories as needed. Skips junk (__pycache__, .pyc, .venv, etc.).
"""
import os
import sys

import paramiko

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

IGNORE = {"__pycache__", ".venv", "node_modules", ".git", ".env.example"}

host = os.environ["SSH_HOST"]
user = os.environ["SSH_USER"]
pw = os.environ["SSH_PASS"]
local = sys.argv[1]
remote = sys.argv[2].replace("\\", "/")

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(host, username=user, password=pw, timeout=25)
sftp = client.open_sftp()


def mkdirs(path):
    parts = [p for p in path.strip("/").split("/") if p]
    cur = ""
    for p in parts:
        cur += "/" + p
        try:
            sftp.stat(cur)
        except IOError:
            sftp.mkdir(cur)


def put_dir(lp, rp):
    mkdirs(rp)
    for name in os.listdir(lp):
        if name in IGNORE or name.endswith(".pyc"):
            continue
        l = os.path.join(lp, name)
        r = rp + "/" + name
        if os.path.isdir(l):
            put_dir(l, r)
        else:
            sftp.put(l, r)
            print("put", r)


if os.path.isdir(local):
    put_dir(local, remote)
else:
    mkdirs("/".join(remote.split("/")[:-1]))
    sftp.put(local, remote)
    print("put", remote)

sftp.close()
client.close()
print("DONE")
