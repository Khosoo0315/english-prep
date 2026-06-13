#!/usr/bin/env bash
set -e
cd /opt/english-prep/backend
exec .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8092
