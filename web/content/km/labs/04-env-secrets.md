# Lab 04 — Environment, secrets និង config

## កម្រិត

**ថ្នាក់កណ្តាល។** Config ពេលរត់ និង anti-pattern សម្រាប់ secrets។ ធ្វើបន្ទាប់ Lab 03 និងមុន Lab 05 ព្រោះ Compose នៅប្រើ env file។

## គោលដៅ

ផ្ញើ config នៅ **ពេលរត់** ហើយមើលថាហេតុអ្វី password មិនត្រូវដាក់ជា `ENV` ក្នុង Dockerfile។

ផ្គូផ្គងជាមួយ handbook **ជំពូក 10**។ ធ្វើបន្ទាប់ពី Lab 03 ព្រោះអ្នកសរសេរ Dockerfile រួចហើយ ហើយមុន Lab 05 ព្រោះ Compose នឹងប្រើ env file បន្ត។

**ជំនួយស្រេចចិត្ត៖** `./run.sh` គ្រប `--env-file`, Compose `env_file` និងការពិនិត្យ `docker history` លើ Dockerfile ដែលលេច secret។ ចូលចិត្តវាយពាក្យបញ្ជាពី README ដោយខ្លួនឯងលើកដំបូង។

## ជំហាន

### 1. Env ពេលរត់ (ផ្លូវត្រឹមត្រូវ)

```bash
cd labs/04-env-secrets

cp .env.example .env
# edit .env if you want — this file is gitignored

docker run --rm --env-file .env alpine:3.22 \
  sh -c 'printenv GREETING; printenv DB_PASSWORD'
```

អ្នកគួរឃើញតម្លៃពី `.env`។ វាស្ថិតនៅលើ host មិនមែនក្នុង layer របស់ image។

> **លទ្ធផលដែលរំពឹងទុក:** `GREETING` និង `DB_PASSWORD` បង្ហាញតម្លៃពី `.env` របស់អ្នក។ បើមិនបានកែ នោះជា default ពី `.env.example`។

### 2. Compose `env_file` (ឯកសារ env)

```bash
docker compose run --rm demo
docker compose down
```

តម្លៃដូចគ្នាត្រូវចាក់ចូលពេល container ចាប់ផ្ដើម។

### 3. Secret ដុតក្នុង image (ផ្លូវខុស)

```bash
docker build -t rean-leaky:lab04 -f Dockerfile.leaky .
docker run --rm rean-leaky:lab04
docker history rean-leaky:lab04
```

`docker history` នៅតែបង្ហាញ `ENV DB_PASSWORD=super-secret-do-not-copy`។ អ្នកណាមាន image អាចអានបាន។ ការលុបបន្ទាត់នោះក្រោយមិនលុប layer ចាស់ទេ។

> **គន្លឹះ:** ចាត់ `docker history` ជាការពិនិត្យ «secret នេះធ្លាប់ប៉ះ layer ឬនៅ?»។ បើឃើញនៅទីនេះ image tag នោះយឺតពេលហើយ។

សម្អាត៖

```bash
docker rmi rean-leaky:lab04
```

## ពិភាក្សា

- ហេតុអ្វី `ENV NODE_ENV=production` ទទួលបាន តែ `ENV DB_PASSWORD=...` មិនបាន?
- Password សម្រាប់ production គួរនៅណា (host `.env`, Docker secrets, vault) ធៀបនឹងក្នុង image?
- បើ commit `.env` ខុស មានអ្វីកើតឡើង?
- Lab 05 បង្កើត `DATABASE_URL` ពី Compose vars។ Password ដែលមាន `@`, `:`, `/` ឬ `#` បំបែក URL interpolation លុះត្រា URL-encode ឬបញ្ជូន `POSTGRES_*` ដាច់ដោយឡែក។
- Lab 11 បង្ហាញ BuildKit `--secret` mount ដែលមិន copy ឯកសារចូល layer។

## លក្ខខណ្ឌជោគជ័យ

- [ ] `--env-file` និង Compose បង្ហាញតម្លៃ `.env`
- [ ] `docker history` លើ leaky image បង្ហាញ password ដែលដុតក្នុង
- [ ] អ្នកអាចពន្យល់ «image ដូចគ្នា env ផ្សេងតាម environment»

## បន្ទាប់

ទៅ **Lab 05 — Docker Compose** ហើយភ្ជាប់ API បូក Postgres បូក Redis ដោយ `.env`។
