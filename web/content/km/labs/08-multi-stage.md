# Lab 08 — Multi-stage builds

## កម្រិត

**ថ្នាក់ខ្ពស់។** Multi-stage build និងការប្រៀបធៀបទំហំ image។ ការស្គាល់ការសរសេរ Dockerfile (Lab 03+) ជួយ។

## គោលដៅ

ប្រៀបធៀប image single-stage ធំ (compiler បូក source បូក app) ជាមួយ multi-stage image ដែលដឹកតែ JavaScript ដែល compile រួច និង production dependencies។

Lab នេះ compile TypeScript ដោយចេតនា ដើម្បីឱ្យគម្លាតទំហំច្បាស់។ `typescript` គឺ **devDependency**។ Slim image មិនត្រូវមាន `tsc`។

## តម្រូវការមុន

- Lab 03+ (ស្គាល់ការសរសេរ Dockerfile)
- Docker Engine មាន BuildKit (`docker buildx version`)

**ជំនួយស្រេចចិត្ត៖** `./run.sh` build `:fat` និង `:slim` រួច assert ទំហំ/USER ហើយ curl slim image។ ចូលចិត្តវាយពាក្យបញ្ជាពី README ដោយខ្លួនឯងលើកដំបូង។

## ជំហាន

```bash
cd labs/08-multi-stage

docker build -t rean-multi:fat -f Dockerfile.fat .
docker build -t rean-multi:slim .

docker images 'rean-multi*'
docker history rean-multi:slim
docker history rean-multi:fat

docker run --rm -p 3001:3000 rean-multi:slim
# curl http://127.0.0.1:3001/
```

> **លទ្ធផលដែលរំពឹងទុក:** `docker images` បង្ហាញ `:fat` ធំជាង `:slim` ច្បាស់ ហើយ slim នៅតែ serve `/` (JSON greeting)។

> **គន្លឹះ:** `USER node` លើ slim ជាជ័យជម្នះសុវត្ថិភាពដាច់ពីទំហំ។ ប្រៀបធៀប `whoami` លើ tags ទាំងពីរខាងក្រោម។

`:fat` គួរធំជាងច្បាស់ (រាប់សិប MB)។ ទម្ងន់បន្ថែមនោះគឺ TypeScript compiler និង type packages នៅក្នុង image ចុងក្រោយ។

## អ្វីដែលត្រូវសង្កេត

- `COPY --from=build` យកតែ `dist/` មិនមែន `server.ts` ឬ `tsc`។
- Runtime stage install **production** deps តែប៉ុណ្ណោះ (`--omit=dev`)។
- `RUN --mount=type=cache,target=/root/.npm` រក្សា cache download npm រវាង builds ដោយមិន copy វាចូល layer (BuildKit; ជំពូក 16)។
- Image size និង layer history ខុសគ្នារវាង `:fat` និង `:slim`។
- `:slim` រត់ជា `USER node`។ `:fat` នៅតែរត់ជា root។ តូចជាងមិនមែនជាជ័យជម្នះតែមួយ។
- Slim `Dockerfile` pin `FROM …@sha256:…` ដើម្បីឱ្យ image CRITICAL-gated reproducible។ `Dockerfile.fat` នៅប្រើ floating tag ដោយចេតនា។ Lab 09 បន្ថែម healthcheck, limit និង rootfs អានបានតែ។ Slim បូក user មិនមែន root នៅតែជាជ័យជម្នះដែលត្រូវកត់សម្គាល់នៅទីនេះ។

```bash
docker run --rm --entrypoint whoami rean-multi:slim
docker run --rm --entrypoint whoami rean-multi:fat
```

## ពិភាក្សា

- Layer ណាធ្វើឱ្យ `:fat` ធំ — compiler, type packages ឬទាំងពីរ?
- ហេតុអ្វី `USER node` ជាជ័យជម្នះដាច់ពី «image តូចជាង»?
- ពេលណាអ្នកនៅតែរក្សា fat image (debug លើម៉ាស៊ីន) ទោះ production ផ្ញើ slim?

## លក្ខខណ្ឌជោគជ័យ

- [ ] Image ទាំងពីរ build ហើយ slim image serve `/`
- [ ] `docker images` បង្ហាញ `:fat` ធំជាង `:slim` គួរឱ្យកត់សម្គាល់
- [ ] អ្នកអាចពន្យល់ថាហេតុអ្វី multi-stage បង្កើនសុវត្ថិភាព និងបន្ថយទំហំ

## បន្ទាប់

ទៅ **Lab 09 — Container តាមទម្លាប់ production** សម្រាប់ healthcheck, limit, rootfs អានបានតែ និងទម្លាប់ Compose បែប production។
