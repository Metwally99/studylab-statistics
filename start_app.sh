#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

echo ""
echo "=============================================================="
echo "  Student Learning Progress - Repeated Measures ANOVA App"
echo "=============================================================="

PYTHON_BIN="python3"
if ! command -v python3 >/dev/null 2>&1; then
    PYTHON_BIN="python"
fi

if ! $PYTHON_BIN -c "import fastapi, uvicorn, pandas, numpy, scipy, multipart" >/dev/null 2>&1; then
    echo "[0/3] Installing Python backend dependencies..."
    $PYTHON_BIN -m pip install -r "$BACKEND_DIR/requirements.txt"
fi

if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
    echo "[1/3] Installing frontend dependencies..."
    (cd "$FRONTEND_DIR" && npm ci)
fi

if [ ! -f "$FRONTEND_DIR/.next/BUILD_ID" ]; then
    echo "[2/3] Building Next.js production bundle..."
    (cd "$FRONTEND_DIR" && npm run build)
fi

echo "[3/3] Starting FastAPI Backend (:8000) and Next.js Frontend (:3000)..."
(cd "$BACKEND_DIR" && $PYTHON_BIN -m uvicorn main:app --host 127.0.0.1 --port 8000) &
BACKEND_PID=$!

(cd "$FRONTEND_DIR" && npm run start -- -p 3000) &
FRONTEND_PID=$!

cleanup() {
    echo ""
    echo "Stopping servers..."
    kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
    exit 0
}
trap cleanup INT TERM

sleep 3
if command -v open >/dev/null 2>&1; then
    open "http://localhost:3000"
elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "http://localhost:3000" >/dev/null 2>&1 || true
fi

echo ""
echo "Servers running:"
echo "  Dashboard UI : http://localhost:3000"
echo "  Swagger Docs : http://localhost:8000/docs"
echo "  API Health   : http://localhost:8000/api/health"
echo ""
echo "Press Ctrl+C to stop both servers."
wait
