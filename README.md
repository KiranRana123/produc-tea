# Produc-Tea

**The tea behind tech.** Know what's happening. Understand why. Think like a PM.

A daily product and interview-prep briefing site for engineers moving into PM, APM
candidates, experienced PMs, and anyone following product news. It is plain HTML, CSS
and JavaScript, with no build step, so it runs on GitHub Pages for free.

## What's in it

- **Daily briefings** with three sections: your focus company (Google for now), FAANG
  and AI company moves, and policy and legal. Each item has "what happened" and "why it
  matters". Each briefing ends with two tasks: a "why would X do Y now?" question, and
  a product to try for 5 minutes.
- **Browse by date and week:** older/newer buttons, a week panel, and an archive grouped by week.
- **Audience filter:** SWE → PM, Students / APM, PMs & Senior PMs, Product news. The site remembers the choice.
- **Search** within the current page.
- **Optional:** a free email sign-up form and a GitHub Discussions comment thread. Both are off by default; see `config.js`.

## Run it locally

```bash
cd product-Tea
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly from disk won't work, because the browser blocks loading the JSON files.

## Adding a day's briefing

Briefings are added by hand, so nothing costs money. Either:

- **In Claude Code** (from this folder), ask: "Generate today's briefing using
  prompts/daily-briefing.md, save it to data/issues, and rebuild the index."
- **In claude.ai:** paste the prompt from `prompts/daily-briefing.md` (web search on), fill in
  the date and companies, and save the JSON reply as `data/issues/YYYY-MM-DD.json`. Then run
  `python3 scripts/build_index.py`.

Refresh the local site to see it. Once the site is on GitHub, commit and push; the deploy
workflow republishes it.

Check the links before publishing: every item should point to a real article.

## Files

```
index.html              page shell
config.js               site name, focus companies, sections, newsletter, discussion
assets/app.js           routing and rendering
assets/styles.css       styles (light and dark)
data/index.json         list of issues (generated; don't edit by hand)
data/issues/*.json      one file per day
prompts/daily-briefing.md   the prompt to paste into Claude each day
scripts/build_index.py  rebuilds data/index.json; --new creates a template
.github/workflows/deploy.yml  publishes the site to GitHub Pages on every push
```

## Adding more companies later

In `config.js`, set `focusCompanies: ["Google", "Meta"]`. Section 1's title updates to
match, and items tagged with those companies are highlighted. Update the company
names in your prompt too.

## Deploy to GitHub Pages

1. Create a new public repo (for example `produc-tea`) and push the contents of this folder to it,
   so that `index.html` and `.github/` are at the top level of the repo.
2. **Settings → Pages → Build and deployment → Source:** choose **GitHub Actions**.
3. Push to `main`. The "Deploy site" workflow publishes it (see the Actions tab).
4. The site appears at `https://<username>.github.io/produc-tea/`.

`.nojekyll` is included so GitHub serves the files as they are.

## Later: email newsletter

Sign up for a free newsletter service that accepts a plain HTML form (for example
Buttondown). Put its form URL in `config.js` under `newsletter.formAction`, and set
`enabled: true`.

## Later: discussion

Enable Discussions on the repo, get the IDs from https://giscus.app, fill in
`config.js` under `giscus`, and set `enabled: true`.
