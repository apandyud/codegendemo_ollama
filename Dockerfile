# 1. építjük a frontendet
FROM node:20 as frontend-build

WORKDIR /app/frontend
COPY frontend/ ./
RUN npm install && npm run build

# 2. backend + frontend statikus fájlok kiszolgálása
FROM python:3.11-slim

WORKDIR /app

# FastAPI-hez szükséges csomagok
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# másoljuk a backendet és a buildelt frontendet
COPY backend/ ./backend
COPY --from=frontend-build /app/frontend/build ./frontend

WORKDIR /app/backend

# főindító (indítja az ASGI szervert)
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]