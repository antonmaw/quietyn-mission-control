#!/bin/sh
set -eu
# config.json and .env are links into the mounted folder, so they survive a rebuild.
mkdir -p /app/data/settings
if [ "$(id -u)" = "0" ]; then
  chown -R mc:mc /app/data
  exec python -c 'import os, pwd; user = pwd.getpwnam("mc"); os.setgid(user.pw_gid); os.setuid(user.pw_uid); os.execvp("python", ["python", "server.py"])'
fi
exec python server.py
