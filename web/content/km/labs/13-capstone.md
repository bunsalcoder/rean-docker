# Lab 13 — Capstone

## កម្រិត

**ពិសេស។** គ្រប់គ្រង stack API បូក Postgres បូក Redis ពីដើមដល់ចប់ (handbook ជំពូក 18)។

## គោលដៅ

បង្កើត stack **API បូក Postgres បូក Redis** តូចមួយដែលអ្នកអាចបង្ហាញមិត្តរួមការងារ។ ផ្គូផ្គង handbook **ជំពូក 18**។

ថតនេះមាន **baseline ដែលរត់បានតាំងពីថ្ងៃដំបូង** (Compose បូក Node API) ដើម្បីឱ្យ CI និងអ្នកថ្មី `up` បានភ្លាម។ Baseline នោះ **មិនមែន** ជាចុងបញ្ចប់។ Capstone មានន័យថាអ្នក **own** stack (marker: `CAPSTONE_OWN`)។

> **អន្ទាក់:** `./run.sh` បៃតងបញ្ជាក់តែ **baseline**។ Capstone មិនរួចទេរហូត checklist ownership ខាងក្រោមពិត។ Banner លើគេហទំព័រនិយាយដូចគ្នា។

**Baseline ធៀប prod៖** `compose.yaml` ទន់ដោយចេតនា (ងាយ `up` ដំបូង)។ ទម្លាប់ prod — `read_only`, `cap_drop`, `no-new-privileges`, log limits, `IMAGE_REF` — ស្ថិតក្នុង `compose.prod.yaml` (pattern Lab 09 / 12)។ បញ្ចប់ Capstone មានន័យ ownership **និង** យល់ពីគម្លាតនោះ មិនមែនឈប់បន្ទាប់ពី soft stack។

ធ្វើការក្នុងថតនេះ (`labs/13-capstone`) ដើម្បីឱ្យ capstone ដាច់ពី labs បង្រៀន។

**ជំនួយស្រេចចិត្ត៖** `./run.sh` validate Compose និង smoke-test **baseline** stack តែប៉ុណ្ណោះ។ Capstone ownership (`CAPSTONE_OWN`) នៅដៃ។

## តម្រូវការ

1. `Dockerfile` សម្រាប់ API (baseline pin Node តាម digest — ជំពូក 15; multi-stage បើ compile/build)។
2. `compose.yaml` មាន `api`, `db`, `redis` (baseline pin Postgres/Redis តាម digest — ជំពូក 15)។
3. Named volume សម្រាប់ Postgres។
4. `.env.example` រាយ variables ដែលត្រូវការ (គ្មាន secrets ពិត)។
5. Healthcheck លើ API និង Postgres។
6. API ភ្ជាប់តាម hostname `db` និង `redis` មិនមែន `localhost`។
7. README នេះ (ឬផ្នែកដែលអ្នកបន្ថែម) ពន្យល់ `up`, ជំហាន migrate បើមាន និង `down`។

## ធ្វើឱ្យជារបស់អ្នក (`CAPSTONE_OWN`)

រត់ baseline ដោយមិនកែ **មិន** បញ្ចប់ lab នេះ។ កែផលិតផលឱ្យមិត្តរួមការងារដឹងថាជារបស់អ្នក។ ធ្វើ **យ៉ាងហោចណាស់ពីរ** ពីបញ្ជីនេះ (stretch goals ខាងក្រោមរាប់)៖

1. បន្ថែម API route ថ្មី (មើល `// CAPSTONE_OWN:` ក្នុង `server.js`) ហើយ document ក្នុង README នេះ។
2. ប្តូរឈ្មោះ services ឬ Compose project ហើយ update healthchecks / env docs ឱ្យត្រូវ។
3. ប្តូរ API image ទៅ **multi-stage** (Lab 08) ខណៈរក្សា digests / non-root។
4. បន្ថែម reverse proxy (Nginx ឬ Caddy) មុខ API — គ្មានឯកសារ reference ដោយចេតនា។
5. Customize `compose.prod.yaml` និង/ឬ `workflows/ci.yml` ហួសពី copy-paste (limits, scan, ឈ្មោះ image របស់អ្នក) — ឬយក hardening យ៉ាងហោចមួយពី `compose.prod.yaml` ដាក់ចូល stack ដែលអ្នកផ្ញើ។

### កំណត់ត្រា ownership

បំពេញ (ឬបន្ថែម bullet ផ្ទាល់ខ្លួន) ឱ្យមិត្តរួមការងារឃើញអ្វីដែលអ្នកកែ៖

- [ ] ការផ្លាស់ប្តូរ 1: …
- [ ] ការផ្លាស់ប្តូរ 2: …
- [ ] (ស្រេចចិត្ត) Stretch / កំណត់ចំណាំ prod: …

ចាប់ផ្ដើមស្អាតស្រេចចិត្តពី Lab 05 បើចង់សរសេរ Compose ពីដើម៖

```bash
cp -R ../05-compose/. .
# then restore this README and re-apply digests + your ideas
```

## គោលដៅលំហាត់បន្ថែម

- `compose.prod.yaml` ដាច់ដោយឡែក ជាមួយ restart policy និង resource limits (ជំពូក 17 / Lab 12)
- រឹត `db` / `redis` ក្នុង prod Compose ដូច API រួច (`cap_drop`, Redis AUTH, network ខាងក្នុង) — មើល comments ក្នុង `compose.prod.yaml`
- Nginx ឬ Caddy reverse proxy មុខ API (Lab 12 មាន `compose.proxy.yaml` បូក `Caddyfile` ជា demo មូលដ្ឋាន — ចូលចិត្តសរសេរផ្ទាល់មុន)
- CI job: `docker compose config` បូក build, smoke និង push (pattern: `workflows/ci.yml` ពី Lab 12)
- ស្កេន image ក្នុង CI (Lab 11)

**ឯកសារយោងស្រេចចិត្ត** (ចូលចិត្តសរសេរដោយខ្លួនឯងមុន)៖ ថតនេះមាន baseline `compose.prod.yaml` និង `workflows/ci.yml` តាម Lab 12។ សម្រាប់ TLS hop មើល `compose.proxy.yaml` របស់ Lab 12។ Validate prod config ដោយ៖

```bash
REGISTRY_OWNER=example IMAGE_REF=:sha-deadbee \
  docker compose -f compose.prod.yaml config
```

## ចាប់ផ្ដើមណែនាំ

```bash
cd labs/13-capstone
cp .env.example .env
docker compose up --build
curl -s http://localhost:3000/health
curl -s http://localhost:3000/ | python3 -m json.tool
docker compose down
```

> **អន្ទាក់:** Baseline Compose បង្កើត `DATABASE_URL` ពី `POSTGRES_USER` / `POSTGRES_PASSWORD`។ រក្សា password lab ឱ្យសាមញ្ញ ឬ URL-encode តួអក្សរ `@`, `:`, `/` និង `#` (មេរៀនដូច Lab 05)។

> **គន្លឹះ:** ផ្លូវ ownership ល្អ៖ (1) ឱ្យ baseline `/health` បៃតង, (2) បន្ថែម route ថ្មីមួយ ហើយកត់ក្នុង README, (3) ប្ដូរអ្វីដែលមើលឃើញក្នុង Compose (ឈ្មោះ service, project ឬ prod hardening), (4) curl ម្ដងទៀត បូក `compose.prod.yaml config`។

រួចអនុវត្តការផ្លាស់ប្តូរ `CAPSTONE_OWN` របស់អ្នក ហើយ curl ម្ដងទៀត (បូក route ថ្មីបើមាន)។ មុនហៅថា lab រួច ផ្ទៀងផ្ទាត់ផងដែរ prod Compose (ឬអនុវត្ត hardening ពីវា)៖

```bash
REGISTRY_OWNER=example IMAGE_REF=:sha-deadbee \
  docker compose -f compose.prod.yaml config
```

## រត់ / បិទ

| ពាក្យបញ្ជា | អ្វីដែលវាធ្វើ |
|---------|----------------|
| `docker compose up --build` | Build image API ហើយចាប់ផ្ដើម `api`, `db`, `redis` |
| `curl http://localhost:3000/health` | ផ្ទៀងផ្ទាត់ dependencies |
| `docker compose down` | ឈប់ containers។ **រក្សា** named volume |
| `docker compose down -v` | ឈប់ containers ហើយ **លុប** `pgdata` |

## លក្ខខណ្ឌជោគជ័យ

- [ ] `docker compose up --build` ចាប់ផ្ដើម services ទាំងអស់
- [ ] `/health` បៃតង ហើយ API និយាយជាមួយ `db` និង `redis`
- [ ] `.env` ត្រូវ gitignore។ `.env.example` ត្រូវ commit
- [ ] អ្នកអាច `docker compose down` ហើយពន្យល់ថា `-v` នឹងលុបអ្វី
- [ ] អ្នក validate `compose.prod.yaml` ដោយកំណត់ `IMAGE_REF` (ឬយក hardening យ៉ាងហោចមួយពីវាដាក់ចូល stack ដែលអ្នក own)
- [ ] `CAPSTONE_OWN`: ការផ្លាស់ប្តូរ ownership យ៉ាងហោចពីរពីបញ្ជីខាងលើរួច ហើយកត់ក្នុង README នេះ

## បន្ទាប់

អ្នកបញ្ចប់ផ្លូវណែនាំហើយ។ ដាក់ app ដែលអ្នកស្គាល់ចូលក្នុង container រួចភ្ជាប់ pipeline ជំពូក 17 — ឬមើល checklist ជំពូក 20 ឡើងវិញដើម្បីឃើញអ្វីដែលនៅចង់អនុវត្ត។
