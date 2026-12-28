# Football Game API (Cloudflare Worker)

This Worker is designed to replace the API currently used by the GitHub Pages frontend.

## Routes

- `GET /health` — service health check.
- `GET /api/competitions` — competitions from football-data.org.
- `GET /api/matches?from=YYYY-MM-DD&to=YYYY-MM-DD` — matches in a date range; optional `competition=PL`.
- `GET /api/standings?competition=PL` — standings for a competition.

The response shapes are the football-data.org v4 response shapes already consumed by `index.html`.

## Secret

The API key must be stored as a Cloudflare Worker secret, never in the frontend or this repository:

```sh
npx wrangler secret put FOOTBALL_API_KEY
```

## Deploy

From this directory, after authenticating Wrangler with the correct Cloudflare account:

```sh
npx wrangler deploy
```

Alternatively, run the GitHub Actions workflow **Deploy Football Game API** manually after adding the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. The Worker secret `FOOTBALL_API_KEY` must still be configured in Cloudflare before the API can return football data.\n\nThen update the frontend API base URL only after the Worker has been deployed and its routes have been tested.

## Security and operations

- Only GET and CORS preflight requests are accepted.
- CORS is restricted to the Football Game GitHub Pages origin.
- Provider credentials are read from the Worker environment.
- Upstream error responses do not forward provider response bodies or credentials.
- Match date ranges are validated and limited to 31 calendar days.
- Cloudflare edge caching is enabled for read-only provider data.

## Important

Adding these files to GitHub does not deploy the Worker or configure its secret. Deployment requires authorized access to the Cloudflare account and a valid football-data.org API key.
