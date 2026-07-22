# Deployment Guide — TechSphere on Railway

This guide documents how the TechSphere store is deployed to
[Railway](https://railway.com), step by step. It reflects the actual
production setup and the pitfalls that were resolved along the way.

> **Live app:** https://techsphere-app-production.up.railway.app

---

## 1. Architecture

The app is a single Next.js (App Router, standalone output) service. Everything
it depends on is an external managed service — nothing else runs as a container
in production.

| Concern        | Production backend                        | Local dev backend (docker-compose) |
| -------------- | ----------------------------------------- | ---------------------------------- |
| App            | Railway service (Docker build)            | `nextjs` container                 |
| Database       | MongoDB Atlas                             | `mongodb` container                |
| Object storage | Railway Bucket (native S3-compatible)     | `rustfs` container                 |
| AI chatbot     | HuggingFace Inference (`router.huggingface.co`) | HuggingFace (same)           |
| Email          | Plunk                                     | `mailpit` container                |
| Auth           | Clerk                                     | Clerk (same)                       |
| Payments       | Stripe                                    | Stripe (same)                      |

Because the store pages use the `use cache` data layer, product/category data
is **prerendered at build time** and refreshed at runtime via `revalidateTag`
(see §7).

---

## 2. Prerequisites

Create these accounts / resources first and keep their secrets handy:

1. **Railway** account + CLI: `npm i -g @railway/cli`
2. **MongoDB Atlas** cluster — copy its connection string (SRV or standard).
3. **HuggingFace** token: https://huggingface.co/settings/tokens (role **Read**).
   - The default model is `meta-llama/Llama-3.1-8B-Instruct`. Verify your token
     can call it (some models require enabling an Inference Provider):
     ```bash
     curl https://router.huggingface.co/v1/chat/completions \
       -H "Authorization: Bearer hf_xxx" -H "Content-Type: application/json" \
       -d '{"model":"meta-llama/Llama-3.1-8B-Instruct","messages":[{"role":"user","content":"hi"}],"max_tokens":10}'
     ```
4. **Clerk**, **Stripe**, **Plunk** keys (already used by the app).

---

## 3. Environment variables

Set these on the Railway **app service**. `NEXT_PUBLIC_*` vars are inlined into
the client bundle **at build time**, so they must be present before/at build —
Railway passes service variables to the Docker build as build args automatically.

| Variable                             | Scope         | Example / source                                  |
| ------------------------------------ | ------------- | ------------------------------------------------- |
| `MONGODB_URI`                        | build+runtime | Atlas connection string                           |
| `CLERK_SECRET_KEY`                   | runtime       | Clerk dashboard (`sk_...`)                         |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`  | build         | Clerk dashboard (`pk_...`)                         |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`      | build         | `/sign-in`                                         |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL`      | build         | `/sign-up`                                         |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL`| build         | `/`                                                |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL`| build         | `/`                                                |
| `HUGGINGFACE_API_KEY`                | runtime       | HuggingFace token (`hf_...`)                       |
| `HUGGINGFACE_MODEL`                  | runtime       | `meta-llama/Llama-3.1-8B-Instruct`                 |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | build         | Stripe (`pk_...`)                                  |
| `STRIPE_SECRET_KEY`                  | runtime       | Stripe (`sk_...`)                                  |
| `PLUNK_SECRET_KEY`                   | runtime       | Plunk (`sk_...`)                                   |
| `NEXT_PUBLIC_PLUNK_PUBLIC_KEY`       | build         | Plunk (`pk_...`)                                   |
| `CONTACT_EMAIL`                      | runtime       | support inbox                                      |
| `NEXT_PUBLIC_BASE_URL`               | build+runtime | the Railway public domain (set after §4.4)         |
| `PORT`                               | runtime       | `3000` (see §6 — must match the domain target port) |
| `RUSTFS_URL`                         | runtime       | Railway bucket endpoint (`https://<region>.storageapi.dev`) |
| `RUSTFS_ACCESS_KEY`                  | runtime       | Railway bucket access key (`tid_...`)              |
| `RUSTFS_SECRET_KEY`                  | runtime       | Railway bucket secret (`tsec_...`)                 |
| `RUSTFS_BUCKET`                      | runtime       | Railway bucket name (e.g. `msc-storage-xxxxx`)     |
| `RUSTFS_REGION`                      | runtime       | `auto`                                             |
| `RUSTFS_FORCE_PATH_STYLE`            | runtime       | `false` (Railway/R2 use virtual-host style)        |

> Local dev keeps working with the `.env.docker` defaults (local RustFS,
> path-style, bucket `msc-storage`). The `RUSTFS_*` overrides above are only for
> the managed bucket.

---

## 4. Deploy, step by step (Railway CLI)

### 4.1 Log in and create the project

```bash
railway login                 # opens a browser (or: railway login --browserless)
railway init --name techsphere
```

### 4.2 Configure the database (MongoDB Atlas)

The app selects the `techsphere` database name in code, so the URI only needs
valid credentials. Set it as a variable (also used at build for prerendering):

```bash
railway variables -s techsphere-app --set "MONGODB_URI=<atlas-connection-string>"
```

### 4.3 Configure object storage (Railway Bucket)

```bash
railway bucket create msc-storage --region iad
railway bucket credentials -b msc-storage        # note endpoint, keys, bucket name
```

Then wire the credentials into the app service (values from the command above):

```bash
railway variables -s techsphere-app \
  --set "RUSTFS_URL=<AWS_ENDPOINT_URL>" \
  --set "RUSTFS_ACCESS_KEY=<AWS_ACCESS_KEY_ID>" \
  --set "RUSTFS_SECRET_KEY=<AWS_SECRET_ACCESS_KEY>" \
  --set "RUSTFS_BUCKET=<AWS_S3_BUCKET_NAME>" \
  --set "RUSTFS_REGION=auto" \
  --set "RUSTFS_FORCE_PATH_STYLE=false"
```

### 4.4 Set the remaining variables + domain

Set all the Clerk / Stripe / Plunk / HuggingFace variables from §3, then:

```bash
railway domain -s techsphere-app --port 3000        # prints the public URL
railway variables -s techsphere-app \
  --set "NEXT_PUBLIC_BASE_URL=https://<your-domain>.up.railway.app" \
  --set "PORT=3000"
```

### 4.5 Deploy

```bash
railway up -s techsphere-app
```

Railway builds the `Dockerfile` (runner stage), injecting the service variables
as build args. First build takes ~5–8 min.

### 4.6 Seed the database

The fresh Atlas DB is empty. Seed the 6 categories + 12 products:

```bash
curl -X POST https://<your-domain>.up.railway.app/api/seed
```

`/api/seed` calls `revalidateTag`, so the storefront reflects the data
immediately (no rebuild needed).

### 4.7 Upload the hero image

Publish the homepage hero into the bucket at the key the UI expects:

```bash
curl -X POST https://<your-domain>.up.railway.app/api/rustfs/setup
```

---

## 5. Verification checklist

```bash
BASE=https://<your-domain>.up.railway.app
curl -s -o /dev/null -w "%{http_code}\n" "$BASE/"                 # 200
curl -s "$BASE/products"  | grep -o "MacBook"                     # storefront has products
curl -s "$BASE/categories" | grep -oiE "laptops|gaming"          # storefront has categories
curl -s -N -X POST "$BASE/api/chat" -H 'Content-Type: application/json' \
  -d '{"message":"hi","history":[]}'                             # streams tokens
curl -s -o /dev/null -w "%{http_code}\n" \
  "$BASE/api/images/msc-website-public-images/hero.jpg"          # 200
```

---

## 6. The port gotcha (502 "Application failed to respond")

Railway injects its own `PORT` (often `8080`), which overrides the image's
default. Next.js standalone listens on `process.env.PORT`, so if the domain
targets `3000` but the app listens on `8080`, every request 502s.

**Fix:** set `PORT=3000` as a service variable so it matches the domain's
target port. (Alternatively, set the domain target port to whatever Railway
injects.)

---

## 7. How storefront data stays fresh

- Data functions in `src/lib/data/*` use `"use cache"` + `cacheTag(...)`.
- At build the pages prerender against `MONGODB_URI` (why it's a build arg).
- Any write — `/api/seed`, or admin create/update/delete of products or
  categories — calls `revalidateTag('products'|'categories', 'max')`, which
  refreshes the cached storefront without a rebuild.

If the storefront ever looks stale, re-trigger a write (or re-seed) rather than
rebuilding.

---

## 8. Known limitations

- **Image uploads require the bucket vars** (§4.3). Without them, uploads fail
  but the rest of the store works.
- **HuggingFace model availability** depends on your token's enabled Inference
  Providers. If a model returns `model_not_supported`, pick another (e.g.
  `Qwen/Qwen2.5-72B-Instruct`) via `HUGGINGFACE_MODEL`.

---

## 9. Local development

Unchanged — everything runs in Docker:

```bash
docker compose up --build
curl -X POST http://localhost:3000/api/seed     # seed local MongoDB
```

Local dev uses the `RUSTFS_*` defaults (local RustFS, path-style). Set
`HUGGINGFACE_API_KEY` in `.env.docker` to enable the chatbot locally.

---

## 10. Troubleshooting reference

| Symptom                                              | Cause / fix                                                                 |
| ---------------------------------------------------- | --------------------------------------------------------------------------- |
| Build fails: `MONGODB_URI is not defined`            | Module threw at import — fixed by lazy init (see the build-fix commit).      |
| Build fails at `/products` prerender                 | Build had no DB — set `MONGODB_URI` (Atlas is reachable from the builder).   |
| Build fails: cache mount `id`/`cacheKey` error       | Railway's builder rejects BuildKit cache mounts — removed from `Dockerfile`. |
| Runtime 502                                          | Port mismatch — set `PORT=3000` (§6).                                        |
| Runtime `Cannot find package '@aws-sdk/client-s3'`   | `eval(import())` hid it from tracing — use `createRequire` (storage commit). |
| Storefront empty but admin shows data                | Stale `use cache` — ensure `revalidateTag` runs on writes (§7).             |
| Chat returns 503 "not configured"                    | `HUGGINGFACE_API_KEY` not set.                                              |
