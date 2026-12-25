# Lab 07 — Volumes

## Level

**Intermediate.** Named volumes and persistence after networks (Lab 06).

## Goal

Prove that named volumes keep data after a container is deleted.

## Prerequisites

- Lab 06 (networks) finished — optional but helps for Compose form
- Docker Engine running; disk space for a small Postgres volume

## Steps

**Optional helper:** `./run.sh` proves the named volume survives recreate (uses `.bind/` for the bind-mount contrast).  
**Optional Compose form:** `cp .env.example .env`, then `docker compose up -d --wait`, `docker compose exec db psql …`, `docker compose down` (keep volume) vs `docker compose down -v`. The password stays in `.env` (Labs 04/05), not hardcoded in YAML.

> **Demo-only password:** the bare `docker run` steps below use `-e POSTGRES_PASSWORD=secret` so the volume lesson stays a short copy-paste. That is intentional teaching shorthand — not the Lab 04/05 habit. Prefer the Compose path (or `--env-file .env`) when you care about keeping secrets out of the command line.

```bash
docker volume create lab07-pgdata

docker run -d --name lab07-pg \
  -e POSTGRES_PASSWORD=secret \
  -v lab07-pgdata:/var/lib/postgresql/data \
  postgres:16-alpine

# Wait until Postgres is ready (do not guess with sleep)
until docker exec lab07-pg pg_isready -U postgres; do sleep 1; done

docker exec lab07-pg \
  psql -U postgres -c "CREATE TABLE demo(id int); INSERT INTO demo VALUES (1);"

docker exec lab07-pg psql -U postgres -c "SELECT * FROM demo;"

# Destroy the container (NOT the volume)
docker rm -f lab07-pg

# New container, SAME volume
docker run -d --name lab07-pg \
  -e POSTGRES_PASSWORD=secret \
  -v lab07-pgdata:/var/lib/postgresql/data \
  postgres:16-alpine

until docker exec lab07-pg pg_isready -U postgres; do sleep 1; done
docker exec lab07-pg psql -U postgres -c "SELECT * FROM demo;"
# → row with id=1 still there

# Cleanup
docker rm -f lab07-pg
docker volume rm lab07-pgdata
```

> **Expected output:** The second `SELECT` still returns `id = 1` after you removed and recreated the container on the same volume.

> **Pitfall:** `docker volume rm` (or `docker compose down -v`) deletes the data. That wipe is intentional only when you mean to start clean.

## Bind mount contrast

On Windows without WSL, use a folder inside this repo (e.g. `labs/07-volumes/.bind`) instead of `/tmp`.

```bash
mkdir -p /tmp/lab07-bind
echo "hello" > /tmp/lab07-bind/note.txt
docker run --rm -v /tmp/lab07-bind:/data alpine:3.22 cat /data/note.txt
```

## Discuss

- Named volume vs bind mount: which one belongs in production Compose for Postgres data, and why?
- What still exists on the host after `docker rm -f` but before `docker volume rm`?
- Why is putting the DB password on the `docker run` command line a teaching shortcut (see the note above), not a habit to keep?

## Success criteria

- [ ] Data survived container recreation
- [ ] The bind-mount contrast printed `hello` from the host file
- [ ] After `docker rm -f`, the named volume still existed until `docker volume rm`
- [ ] You know when to use a volume vs a bind mount

## Next

Go to **Lab 08 — Multi-stage builds** and compare a fat image with a slim runtime image.
