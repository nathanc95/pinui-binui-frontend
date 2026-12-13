# pinui-binui-frontend

Vue 3 + Vite + Pinia app in English and French: deal screener, risk waiver, deal dossier with the
foreign-buyer simulator, and the admin screens. It talks only to `pinui-binui-backend`.

## Run locally (no AWS needed)

```bash
# terminal 1, in ../pinui-binui-backend
npm install && npm run dev      # http://localhost:3001, in-memory data, prints demo accounts

# terminal 2, here
npm install
cp .env.example .env
npm run dev                     # http://localhost:5174
```

`npm test`, `npm run lint` and `npm run build` are the checks to run before a release.

## Where things live

| Change | File |
|---|---|
| Tax rates, fee rates, default assumptions | `src/lib/taxConfig.js` (update `asOf` too) |
| Simulator formulas | `src/lib/investorCalculator.js` |
| All wording | `src/i18n/en.json` and `fr.json`; a test keeps them in step |
| Waiver wording | the `waiver` block of both files. **Also bump `WAIVER_VERSION` in the backend**, so everyone re-accepts |
| FX rates | backend `.env` (`FX_*`) |

## Deploy

```bash
serverless deploy --config serverless-frontend.yml   # first time: note the three outputs
npm run build                                        # with VITE_API_BASE_URL set to the deployed API
aws s3 sync dist s3://<SiteBucketName> --delete --exclude index.html --cache-control "max-age=31536000, immutable"
aws s3 cp dist/index.html s3://<SiteBucketName>/index.html --cache-control "no-cache"
aws cloudfront create-invalidation --distribution-id <DistributionId> --paths "/*"
```

Set the site URL as `FRONTEND_URL` in the backend and redeploy it, or CORS will block every call.
For Google sign-in, add the site URL (and `http://localhost:5174`) to the authorised JavaScript
origins of the existing Google OAuth client.
