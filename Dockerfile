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

ENV UPKEEP_DB_URL=sqlite:////data/upkeep.db
VOLUME /data
EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
