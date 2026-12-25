# Lab 09 — Container តាមទម្លាប់ production

## កម្រិត

**ថ្នាក់ខ្ពស់។** ទម្លាប់ Compose បែប production — healthcheck, limit និង runtime ដែលរឹត។

## គោលដៅ

រត់ API ជាមួយ healthcheck, `init`, restart policy, rootfs អានបានតែ, capability ដែលដកចេញ, ការបង្វិល log និង resource limit។ Port ដែលផ្សាយត្រូវ bind តែ localhost។

ផ្គូផ្គង handbook **ជំពូក 13**។ អាន `compose.yaml` មុន ដើម្បីឱ្យ key នីមួយៗមានការងារ មុនអ្នក `up`។

**ជំនួយស្រេចចិត្ត៖** `./run.sh` បើក stack, curl `/health` និងពិនិត្យ memory limit 256MiB។ ចូលចិត្តវាយពាក្យបញ្ជាពី README ដោយខ្លួនឯងលើកដំបូង។

## ជំហាន

### 1. អាន `compose.yaml` ធៀបជំពូក 13

បើក `labs/09-production/compose.yaml` ហើយផ្គូទម្លាប់នីមួយៗ៖

| ទម្លាប់ជំពូក 13 | Compose key ក្នុង lab នេះ |
|------------------|-------------------------|
| Pin ឈ្មោះ image ក្នុងម៉ាស៊ីនបន្ទាប់ពី build | `image: rean-prod-api:1.0` (បូក `FROM` ដែល pin digest ក្នុង Dockerfile) |
| Restart policy | `restart: unless-stopped` |
| Init / PID 1 | `init: true` |
| Root filesystem អានបានតែ | `read_only: true` + `tmpfs: /tmp` |
| ដក capabilities | `cap_drop: [ALL]` + `no-new-privileges:true` |
| កំណត់ json-file logs | `logging.options.max-size` / `max-file` |
| Healthcheck | `healthcheck.test` ប្រើ `node` + `fetch` (Alpine ជារឿយៗគ្មាន `wget`/`curl`) |
| Resource limits | `deploy.resources.limits` (memory `256M`, CPU `0.50`) |
| ផ្សាយ localhost | `127.0.0.1:3000:3000` |

បើក `Dockerfile` ផង៖ `USER node`, `FROM` ដែល pin digest និងការលុប `npm` / `corepack` បន្ទាប់ពី `npm ci`។

> **គន្លឹះ:** `read_only: true` ធ្វើឱ្យ root filesystem របស់ container អានបានតែ។ API នៅត្រូវការ `/tmp` ដែលសរសេរបាន ហេតុនេះឯកសារនេះ mount `tmpfs`។

### 2. បើក stack

```bash
cd labs/09-production

docker compose up --build -d
docker compose ps
# STATUS should become healthy

curl http://127.0.0.1:3000/health
docker inspect --format='{{json .State.Health}}' "$(docker compose ps -q api)" | python3 -m json.tool

# Compose V2 applies deploy.resources.limits — Memory should be 268435456 (256MiB)
docker inspect --format='Memory={{.HostConfig.Memory}} NanoCPUs={{.HostConfig.NanoCpus}}' \
  "$(docker compose ps -q api)"

docker inspect --format='ReadonlyRootfs={{.HostConfig.ReadonlyRootfs}} CapDrop={{json .HostConfig.CapDrop}}' \
  "$(docker compose ps -q api)"

docker compose down
```

> **លទ្ធផលដែលរំពឹងទុក:** `docker compose ps` បង្ហាញ API ថា healthy, `/health` OK, `HostConfig.Memory` បង្ហាញ `268435456` (256MiB), `ReadonlyRootfs=true` ហើយ `CapDrop` មាន `ALL`។

> **គន្លឹះ:** បើ STATUS នៅ starting សូមរង់ចាំពីរបីវិនាទី រួច `ps` ម្ដងទៀត។ Healthcheck ត្រូវ `/health` ជោគជ័យមុន Compose សម្គាល់ healthy។

## ពិភាក្សា

- ហេតុអ្វី `read_only: true` បូក `tmpfs: /tmp`?
- ហេតុអ្វី `no-new-privileges`?
- ហេតុអ្វី `cap_drop: ALL`?
- ហេតុអ្វីផ្សាយ `127.0.0.1:3000` មិនមែន `0.0.0.0:3000`?
- ហេតុអ្វី `init: true` (PID 1 / `docker stop` / SIGTERM)?
- ហេតុអ្វី pin `image: rean-prod-api:1.0` បន្ទាប់ពី build ហើយ `FROM node:22-alpine@sha256:…` មិនមែន `node:latest`?
- ហេតុអ្វីលុប `npm` / `corepack` ពី image បន្ទាប់ពី `npm ci`?
- ហេតុអ្វី `ENV NODE_ENV=production` នៅក្នុង Dockerfile ផង និងក្នុង Compose ផង?
- ហេតុអ្វី healthcheck ប្រើ `node` បូក `fetch` មិនមែន `wget` ឬ `curl`?
- តើ `HostConfig.Memory` ត្រូវនឹង `deploy.resources.limits.memory: 256M` ទេ? បើលុប `deploy` ក្រោម Compose V2 មានអ្វីកើតឡើង?

## លក្ខខណ្ឌជោគជ័យ

- [ ] អ្នកបានផ្គូទម្លាប់ជំពូក 13 យ៉ាងហោចណាស់ 5 ទៅ keys ក្នុង `compose.yaml`
- [ ] Container រាយការណ៍ healthy
- [ ] `HostConfig.Memory` គឺ `268435456` (limit 256MiB ត្រូវអនុវត្ត)
- [ ] `ReadonlyRootfs` គឺ `true` ហើយ `CapDrop` មាន `ALL`
- [ ] អ្នកអាចរាយទម្លាប់ production យ៉ាងហោចណាស់ 5 ពីជំពូក 13 ក្នុងមគ្គុទ្ទេសក៍

## បន្ទាប់

ទៅ **Lab 10 — Debug និងដោះស្រាយបញ្ហា** ហើយអនុវត្ត `logs` / `inspect` លើ stack ដែល *ត្រូវ* fail។
