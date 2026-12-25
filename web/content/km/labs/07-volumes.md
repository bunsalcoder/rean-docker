# Lab 07 — Volumes

## កម្រិត

**ថ្នាក់កណ្តាល។** Named volume និង persistence បន្ទាប់ពី networks (Lab 06)។

## គោលដៅ

បង្ហាញថា named volume រក្សាទិន្នន័យបន្ទាប់ពី container ត្រូវបានលុប។

## តម្រូវការមុន

- Lab 06 (networks) រួចហើយ។ ស្រេចចិត្ត ប៉ុន្តែជួយសម្រាប់ទម្រង់ Compose
- Docker Engine ដំណើរការ។ ត្រូវការទំហំថាសសម្រាប់ Postgres volume តូច

## ជំហាន

**ជំនួយស្រេចចិត្ត៖** `./run.sh` បង្ហាញថា named volume នៅរស់បន្ទាប់ពី recreate (ប្រើ `.bind/` សម្រាប់ការប្រៀបធៀប bind mount)។

**ទម្រង់ Compose ស្រេចចិត្ត៖** `cp .env.example .env` រួច `docker compose up -d --wait` រួច `exec` / `down` ធៀប `down -v`។ Password នៅក្នុង `.env` (Labs 04/05) មិន hardcode ក្នុង YAML។

> **Password សម្រាប់ demo តែប៉ុណ្ណោះ៖** ជំហាន `docker run` ខាងក្រោមប្រើ `-e POSTGRES_PASSWORD=secret` ដើម្បី copy-paste ខ្លីៗ។ នេះជា shorthand បង្រៀន មិនមែនទម្លាប់ Lab 04/05។ ចូលចិត្តផ្លូវ Compose (ឬ `--env-file .env`) ពេលចង់រក្សា secrets ចេញពី command line។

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

> **លទ្ធផលដែលរំពឹងទុក:** `SELECT` ទីពីរនៅតែត្រឡប់ `id = 1` បន្ទាប់ពីលុបហើយបង្កើត container ឡើងវិញលើ volume ដូចគ្នា។

> **អន្ទាក់:** `docker volume rm` (ឬ `docker compose down -v`) លុបទិន្នន័យ។ Wipe នោះចេតនាតែពេលអ្នកចង់ចាប់ផ្តើមស្អាត។

## ប្រៀបធៀប bind mount

នៅ Windows គ្មាន WSL សូមប្រើថតក្នុង repo (ឧទាហរណ៍ `labs/07-volumes/.bind`) ជំនួស `/tmp`។

```bash
mkdir -p /tmp/lab07-bind
echo "hello" > /tmp/lab07-bind/note.txt
docker run --rm -v /tmp/lab07-bind:/data alpine:3.22 cat /data/note.txt
```

## ពិភាក្សា

- Named volume ធៀប bind mount៖ មួយណាសម្រាប់ទិន្នន័យ Postgres ក្នុង production Compose ហើយហេតុអ្វី?
- អ្វីនៅលើ host បន្ទាប់ពី `docker rm -f` ប៉ុន្តែមុន `docker volume rm`?
- ហេតុអ្វីដាក់ DB password លើ `docker run` ជា shorthand បង្រៀន (មើលចំណាំខាងលើ) មិនមែនទម្លាប់ត្រូវរក្សា?

## លក្ខខណ្ឌជោគជ័យ

- [ ] ទិន្នន័យនៅរស់បន្ទាប់ពីបង្កើត container ឡើងវិញ
- [ ] ការប្រៀបធៀប bind mount បង្ហាញ `hello` ពីឯកសារលើ host
- [ ] បន្ទាប់ពី `docker rm -f` named volume នៅតែមាន រហូត `docker volume rm`
- [ ] អ្នកដឹងពេលណាប្រើ volume ធៀប bind mount

## បន្ទាប់

ទៅ **Lab 08 — Multi-stage builds** ហើយប្រៀបធៀប image ធំជាមួយ runtime image ស្ដើង។
