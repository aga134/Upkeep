# Upkeep

Self-hosted tracker for recurring payments — servers, domains, subscriptions, any online
service — in one place, sorted by next due date. It shows what you spend per month and per
year in each currency and records a payment history.

![Upkeep dashboard](docs/screenshot.png)

## Why

If you rent servers across a few providers and pay subscriptions on different dates, you
tend to check only when something is about to lapse. Upkeep is a single dashboard you open
to see what's due next and how much it all costs.

## Features

- Everything due, sorted by date, with overdue / due-soon highlighting
- Monthly and yearly totals **per currency** (no fabricated cross-currency conversion)
- Billing cycles: weekly, monthly, quarterly, yearly, or every N days
- "Mark paid" advances an item to its next period and records it to history
- Provider, billing link, category, notes, and a pause toggle
- Interface in English or Russian (defaults to your browser language, switchable in the header)
- Single-user password login; data in a real database
- JSON export / import for backups
- One container to deploy — SQLite by default

## Tech

FastAPI · SQLAlchemy 2 · SQLite · a static frontend with no build step · pytest.

## Quick start (local)

Use the bundled script — it creates a virtualenv, installs deps, and starts the server:

```bash
# Windows (PowerShell)
.\run.ps1
# Linux / macOS
./run.sh
```

It opens http://127.0.0.1:8000. With no `UPKEEP_PASSWORD` set it runs without a login
screen (intended for local use only).

Manual run (activate the virtualenv first, then):

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## Tests

```bash
pip install -r requirements.txt
pytest
```

## Deploy (Docker)

1. Create a `.env` next to `docker-compose.yml`:

   ```env
   UPKEEP_PASSWORD=your-password
   UPKEEP_SECRET_KEY=...      # python -c "import secrets; print(secrets.token_hex(32))"
   UPKEEP_COOKIE_SECURE=true
   TZ=Europe/Moscow
   ```

2. `docker compose up -d --build`
3. The container binds to `127.0.0.1:8000` only. Put a TLS reverse proxy (nginx, Caddy,
   Traefik) in front and proxy to it.

The SQLite database lives in the `upkeep-data` volume. Back it up by copying that file or
with the in-app **Export** button.

### Deploy with a domain (HTTPS)

The container binds to `127.0.0.1:8000` only, so it is **not** reachable by IP from the
internet — a reverse proxy is what exposes it on a domain with TLS.

1. Point a DNS **A record** at your server: `upkeep.example.com` → `<server IP>`.
2. Run a reverse proxy that terminates TLS and forwards to `127.0.0.1:8000`. With **Caddy**
   you get automatic HTTPS (Let's Encrypt) from a tiny config — see [`Caddyfile.example`](Caddyfile.example):

   ```caddyfile
   upkeep.example.com {
       reverse_proxy 127.0.0.1:8000
   }
   ```

3. Set `UPKEEP_COOKIE_SECURE=true` in `.env` (you're on HTTPS now) and restart.
4. Open `https://upkeep.example.com`.

nginx and Traefik work too — just more configuration; Caddy is the least effort.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `UPKEEP_PASSWORD` | _(empty)_ | Login password. Empty = no auth (local use only). |
| `UPKEEP_SECRET_KEY` | random | Signs the session cookie. Set it to keep sessions across restarts. |
| `UPKEEP_DB_URL` | `sqlite:///./upkeep.db` | Database URL. For Postgres, see below. |
| `UPKEEP_SESSION_DAYS` | `30` | Session lifetime in days. |
| `UPKEEP_COOKIE_SECURE` | `false` | Set `true` when served over HTTPS. |
| `UPKEEP_CORS` | _(empty)_ | Comma-separated allowed origins; only needed if the frontend is served from a different domain. |
| `TZ` | `UTC` | Server timezone for the "today / overdue" badges. |

### Postgres

SQLite is the default and needs nothing extra. To use Postgres, install a driver and point
the URL at it:

```bash
pip install "psycopg[binary]"
export UPKEEP_DB_URL="postgresql+psycopg://user:pass@host/upkeep"
```

## Security

This is a single-user tool. The application has no command execution, no raw SQL (ORM only),
and no unsafe deserialization, so it is not a meaningful remote-code path — the realistic risks
are access to your own data and availability. Checklist for an internet-facing deploy:

- **Set a strong `UPKEEP_PASSWORD`.** There is no built-in brute-force protection; rate-limit
  login at the proxy or with fail2ban, and use a long password.
- **Set a long random `UPKEEP_SECRET_KEY`** (`python -c "import secrets; print(secrets.token_hex(32))"`).
  It signs the session cookie; a weak/leaked key would let someone forge a session.
- **Run behind HTTPS** and set `UPKEEP_COOKIE_SECURE=true` so the cookie isn't sent in cleartext.
- **Keep it behind the reverse proxy.** The container binds loopback only; don't expose the port
  directly. When a password is set, the Swagger UI (`/docs`/`/openapi.json`) is disabled.
- Request bodies are capped at 5 MB (and again at the proxy in `Caddyfile.example`).
- The container runs as a non-root user.
- **Keep dependencies updated** — the app code is small and static; future CVEs come from deps.
- Standard server hygiene (SSH keys not passwords, a firewall, OS auto-updates) matters more
  than this app — a small CRUD service behind auth is rarely the weak link.

## Notes

- The interface is available in English and Russian — switch in the header; it defaults to
  your browser language.
- Payment history is recorded on every "mark paid" and included in exports, but is not yet
  shown in the UI.
- Only the next due date is stored (no anchored day-of-month), so a payment on the 31st
  settles to the 28th after the first "mark paid" and stays there.
- "Today / overdue" is computed in the server's timezone — set `TZ` to match yours.

## API

All endpoints live under `/api`. `GET /api/health` is public and returns `{"status":"ok"}`
for reverse-proxy / uptime checks. When running without a password, the interactive
OpenAPI schema is served at `/docs`.

## Upgrades

The schema is created automatically on first run; there is no migration tooling. If a future
version changes the database schema, the upgrade path is: **Export** your data, recreate the
database (or wipe the volume), redeploy, then **Import** — export/import round-trips items
and payment history.

## License

[MIT](LICENSE)
