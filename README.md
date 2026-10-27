# fedeguzman.com

Personal portfolio of Federico Guzmán, in two modes built from one data file:

| Mode | How to open it |
|---|---|
| **Web** | https://fedeguzman.com (mobile-first, light/dark) |
| **Console in the browser** | https://fedeguzman.com/?mode=console, or the Web/Console switch, or press `` ` `` |
| **PowerShell console app** | `irm fedeguzman.com/cli.ps1 \| iex` |
| **JSON API** | `irm https://fedeguzman.com/api/v1/index.json` (reference: `/api/`) |
| **API help for visitors** | "How to use the API" section on the home page, `/api/`, `help`/`guide` in the browser console, `fede guide` in PowerShell |

Plain HTML, CSS and JavaScript. No build step, no framework, served as-is by GitHub Pages.

## Structure

```
index.html              Web version (renders from the JSON)
cli.ps1                 PowerShell console app (pure ASCII, no `exit`)
api/index.html          API reference page
api/v1/portfolio.json   SINGLE SOURCE OF TRUTH - edit this
api/v1/*.json           Per-section endpoints, generated from portfolio.json
assets/css/site.css
assets/js/site.js       Web rendering + in-browser console
assets/js/guide.js      Renders the API guide (home page and /api/)
assets/img/             Photo, logo, favicons, share image
tools/build_api.py      Regenerates api/v1/*.json
404.html, CNAME, .nojekyll, robots.txt, sitemap.xml, site.webmanifest
```

## Updating content

1. Edit `api/v1/portfolio.json`.
2. Run `python tools/build_api.py` to refresh the per-section endpoints.
3. Upload the changed files.

The web page, the browser console and the PowerShell app all read `portfolio.json`, so they update together.

- Sites and apps live in `clientWork`. Items with `"featured": true` get a full card (description, tags, `links` buttons); the rest appear under "Also built".
- The API guide lives in `help` (steps, commands, examples, troubleshooting). Edit it once and all four places update.

## Publishing (manual upload)

1. Open https://github.com/kraiosis/kraiosis.github.io.
2. Delete the old site files (`index.html`, `index.css`, old `assets/`), but **keep `CNAME`** so the custom domain keeps working. This package already includes the same `CNAME` (`fedeguzman.com`).
3. **Add file > Upload files**, then drag in the *contents* of this folder (not the folder itself). Make sure the hidden `.nojekyll` file is included; on macOS press `Cmd+Shift+.` in Finder to see it.
4. Commit to `main`. Pages redeploys in a minute or two.
5. Test: open the site, then run `irm fedeguzman.com/cli.ps1 | iex` in PowerShell.

## Local preview

The page loads its data with `fetch`, so open it through a server rather than double-clicking:

```
python -m http.server 8000
```

Then visit http://localhost:8000.

## Notes

- If `irm ... | iex` ever returns bytes instead of text on an older PowerShell, `iex (irm fedeguzman.com/cli.ps1)` behaves the same.
- The Work section adds live star counts and extra repositories from the public GitHub API; if that call is rate-limited, the curated list still shows.
- Fonts: Bricolage Grotesque, IBM Plex Sans and IBM Plex Mono from Google Fonts.
