# 1. építjük a frontendet
FROM node:20 as frontend-build

WORKDIR /app/frontend
COPY frontend/ ./
RUN npm install && npm run build

# 2. backend + frontend statikus fájlok kiszolgálása
FROM python:3.11-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl ca-certificates && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# FastAPI-hez szükséges csomagok
COPY backend/requirements.txt .
#RUN pip install --no-cache-dir -r requirements.txt
RUN pip install -r requirements.txt

# másoljuk a backendet és a buildelt frontendet
COPY backend/ ./backend
COPY --from=frontend-build /app/frontend/dist ./frontend/dist

COPY entrypoint.sh /app/
RUN chmod +x /app/entrypoint.sh

WORKDIR /app/backend
EXPOSE 8080
# főindító (indítja az ASGI szervert)
ENTRYPOINT ["/app/entrypoint.sh"]
#CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
