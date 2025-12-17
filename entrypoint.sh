#!/usr/bin/env bash
set -euo pipefail

: "${OLLAMA_BASE_URL:=http://localhost:11434}"
: "${OLLAMA_MODEL:=qwen3:4b}"

echo "Waiting for Ollama at ${OLLAMA_BASE_URL}..."
for i in {1..60}; do
  if curl -fsS "${OLLAMA_BASE_URL}/api/tags" >/dev/null; then
    break
  fi
  sleep 2
done


if ! curl -fsS "${OLLAMA_BASE_URL}/api/tags" | grep -q "\"name\":\"${OLLAMA_MODEL}\""; then
  echo "Model ${OLLAMA_MODEL} not found. Pulling..."
  curl -fsS -X POST "${OLLAMA_BASE_URL}/api/pull" -d "{\"name\":\"${OLLAMA_MODEL}\"}"
  echo "Pull initiated. Warming up..."

  curl -fsS -X POST "${OLLAMA_BASE_URL}/api/generate" \
       -d "{\"model\":\"${OLLAMA_MODEL}\",\"prompt\":\"OK\",\"stream\":false}" >/dev/null
fi

echo "Starting web server..."

exec uvicorn main:app --host 0.0.0.0 --port 8080
