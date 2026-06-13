"""Run a remote command over SSH (password from env, never hard-coded).

Usage (PowerShell):
    $env:SSH_HOST="172.22.2.138"; $env:SSH_USER="root"; $env:SSH_PASS="..."
    python deploy/rexec.py "hostname; whoami"
"""
import os
import sys

import paramiko

# Force UTF-8 so remote box-drawing / non-ASCII output doesn't crash on Windows cp1252.
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

host = os.environ["SSH_HOST"]
user = os.environ["SSH_USER"]
pw = os.environ["SSH_PASS"]
cmd = sys.argv[1]

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(host, username=user, password=pw, timeout=25)
stdin, stdout, stderr = client.exec_command(cmd, timeout=600)
out = stdout.read().decode("utf-8", "replace")
err = stderr.read().decode("utf-8", "replace")
rc = stdout.channel.recv_exit_status()
sys.stdout.write(out)
if err.strip():
    sys.stderr.write("\n[stderr]\n" + err)
client.close()
sys.exit(rc)
