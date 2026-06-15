FROM python:3.13-slim

WORKDIR /srv

# tzdata нужен, чтобы переменная TZ реально работала (slim-образ её не содержит,
# и без неё бейджи «сегодня/просрочено» считались бы в UTC независимо от TZ).
RUN apt-get update \
    && apt-get install -y --no-install-recommends tzdata \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY static ./static

# Непривилегированный пользователь (defense-in-depth). Каталог данных создаём и отдаём ему
# ДО объявления VOLUME, чтобы свежий named volume унаследовал владельца и БД писалась без root.
RUN useradd --system --create-home --uid 10001 appuser \
    && mkdir -p /data \
    && chown -R appuser:appuser /data /srv
USER appuser

ENV UPKEEP_DB_URL=sqlite:////data/upkeep.db
VOLUME /data
EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
