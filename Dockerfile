# One container: Flask serves the API and the built React app (Hugging Face Spaces, or any Docker host).
# Sessions live in memory, so run ONE worker.   docker build -t medina . && docker run -p 7860:7860 --env-file .env medina

FROM node:20-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
# Hugging Face Spaces run the container as user 1000.
RUN useradd -m -u 1000 user
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY --chown=user backend/ backend/
COPY --chown=user cases/ cases/
COPY --from=frontend --chown=user /app/frontend/dist frontend/dist
USER user
ENV PORT=7860 LLM_PROVIDER=groq PYTHONUNBUFFERED=1
EXPOSE 7860
CMD gunicorn --chdir backend -w 1 --threads 8 --timeout 180 -b 0.0.0.0:${PORT} run:app
