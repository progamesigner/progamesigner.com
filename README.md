# progamesigner.com

The website source code for progamesigner.com.

## Getting Started

The site is an [Astro](https://astro.build) project in [`site/`](site/README.md):

```sh
cd site
npm ci
npm run dev      # local dev server
npm run build    # production build into site/dist/
```

The Hugo files at the repository root are the previous version of the site. Nothing builds or deploys them any more.

## Deploying to Cloudflare

The site runs on Cloudflare Workers with static assets and no Worker script. `deploy/vite.config.ts` uses Cloudflare Vite plugin 2.x to package `public/`. Unknown paths get the site's own 404 page.

GitHub Actions builds `site/`, copies the result to `public/`, then runs `cf build` and deploys it with `.github/workflows/deploy.yaml`. A push to `main` deploys to production. A push to any other branch uploads a preview version under an alias named after the branch, and the run summary shows its URL. The workflow needs the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. The custom domain `progamesigner.com` is set under the Worker's Settings > Domains & Routes. `deploy/cloudflare.config.ts` turns off the production `workers.dev` URL and keeps preview URLs on.

## Built With

* [Astro](https://astro.build/)
* [Cloudflare Workers](https://workers.cloudflare.com/)
* [Tailwind CSS](https://tailwindcss.com/)
