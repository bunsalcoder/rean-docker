# Lab 05 — Docker Compose (API + Postgres + Redis)

## កម្រិត

**ថ្នាក់កណ្តាល។** Compose ដែលមានច្រើន service បន្ទាប់ពី env file ក្នុង Lab 04។ អ្នកគួរស្គាល់ការបង្កើត image សម្រាប់ service តែមួយរួចហើយ (Lab 03)។

## គោលដៅ

រត់ app ដែលមានច្រើន container ជាមួយ service DNS, volume, healthcheck និង config ពី `.env` (Lab 04)។

**ជំនួយស្រេចចិត្ត៖** `./run.sh` បើក stack ហើយ curl `/health`។ ចូលចិត្តវាយពាក្យបញ្ជាពី README ដោយខ្លួនឯងលើកដំបូង។

## ជំហាន

```bash
cd labs/05-compose

cp .env.example .env
# edit POSTGRES_PASSWORD if you want — never commit .env

docker compose up --build
# or detached:
# docker compose up -d --build
```

សាកល្បង៖

```bash
curl http://127.0.0.1:3000/
curl http://127.0.0.1:3000/health
# hit / a few times — "hits" should increase (Redis)
```

> **លទ្ធផលដែលរំពឹងទុក:** `/health` បៃតងពេល Postgres និង Redis healthy។ JSON របស់ `/` មាន `hits` (Redis) និង `dbTime` (Postgres)។ `hits` កើនពេលអ្នក refresh។

> **កំហុសទូទៅ:** `error while interpolating … POSTGRES_PASSWORD` ឬ env ទទេ មានន័យថាអ្នកភ្លេច `cp .env.example .env` ឬឯកសារទទេ។ Compose មិនបង្កើតតម្លៃទាំងនោះឱ្យអ្នកទេ។

ពាក្យបញ្ជាមានប្រយោជន៍៖

```bash
docker compose ps
docker compose logs -f api
docker compose exec db psql -U rean -d rean -c '\dt'
docker compose down        # keep volume
docker compose down -v     # DELETE database volume
```

បើអ្នកប្ដូរ `POSTGRES_USER` / `POSTGRES_DB` ក្នុង `.env` សូមប្រើឈ្មោះនោះក្នុង `psql` ជំនួស `rean`។

## គំនិតសំខាន់ដែលត្រូវសង្កេត

1. Hostname `db` និង `redis` ដំណើរការ **នៅក្នុង** network របស់ Compose។
2. `depends_on` បូក `service_healthy` រង់ចាំរហូត Postgres **និង** Redis ទទួល connection។
3. Named volume `pgdata` នៅរស់បន្ទាប់ពី `docker compose down` លុះត្រាតែប្រើ `-v`។
4. Password ស្ថិតក្នុង `.env` មិនមែនជាតួអក្សរក្នុង `compose.yaml`។ Compose interpolate `${POSTGRES_PASSWORD}` ពេលចាប់ផ្ដើម។
5. `DATABASE_URL` នៅតែត្រូវផ្គុំពី variables ទាំងនោះ។ រត់ `docker compose config` រួចអ្នកនឹងឃើញ URL រួម password។ នោះហើយជាហេតុដែល production ចូលចិត្ត Docker secrets ឬ vault មិនមែន connection string ក្នុងលទ្ធផល Compose។
6. API ផ្សាយជា `127.0.0.1:${PORT}:3000`។ Curl បានលើម៉ាស៊ីននេះ តែមិនផ្សាយលើគ្រប់ interface របស់ host។
7. API `Dockerfile` pin `FROM node:22-alpine@sha256:…` ដើម្បីឱ្យ CRITICAL scan ក្នុង CI reproducible។ `postgres:16-alpine` / `redis:7-alpine` នៅតែ **floating series tags** ក្នុង Compose ដើម្បីឱ្យ file ងាយចូល។ Lab 13 និងជំពូក 15 pin digests ទាំងនោះសម្រាប់ supply chain។ កុំយក Compose file នេះធ្វើ production template។

> **អន្ទាក់:** Password ដែលមាន `@`, `:`, `/` ឬ `#` បំបែក `DATABASE_URL` interpolation។ រក្សា lab password សាមញ្ញ ឬ URL-encode / ផ្ញើ `POSTGRES_*` ដាច់ដោយឡែក ជំនួស URL មួយ។

## លក្ខខណ្ឌជោគជ័យ

- [ ] អ្នក copy `.env.example` → `.env` មុន `up`
- [ ] Service ទាំងបី up
- [ ] `/` បង្ហាញ `hits` និង `dbTime`
- [ ] បន្ទាប់ពី `down` + `up` អ្នកយល់ថាទិន្នន័យកើតអ្វីជាមួយ ឬគ្មាន `-v`

## បន្ទាប់

ទៅ **Lab 06 — Networks** ដើម្បីមើល DNS តាមឈ្មោះដោយគ្មាន Compose រួច **Lab 07 — Volumes** សម្រាប់ persistence ដាច់ដោយឡែក។
