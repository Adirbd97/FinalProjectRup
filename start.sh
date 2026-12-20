#!/usr/bin/env bash
set -euo pipefail
: "${ConnectionStrings__MongoDB:?Set the MongoDB connection string}"
: "${AI_BASE_URL:?Set the inference service URL}"
: "${AI_MODEL:?Set the model identifier}"
: "${AI_API_KEY:?Set the inference service credential}"
/opt/ai/bin/gunicorn --chdir /app/AI_Service --bind 127.0.0.1:5001 --workers 1 --threads 3 --timeout 100 app:app &
ai_pid=$!
ASPNETCORE_URLS="http://0.0.0.0:${PORT:-10000}" dotnet /app/FinalProjectRina.Server.dll &
api_pid=$!
trap 'kill "$api_pid" "$ai_pid" 2>/dev/null || true' EXIT
trap 'exit 0' TERM INT
wait -n "$api_pid" "$ai_pid"
