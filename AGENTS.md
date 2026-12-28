# Working on Dylan Chauhan’s site

## Repository and publishing

- This is the static source of https://dylanchauhan.com. GitHub Pages serves the root of `dylanchauhan/personal` on `gh-pages`. There is no production bundler, backend, framework, or package install. Serve the root locally with `python3 -m http.server 8000 --bind 127.0.0.1`. Never commit a local résumé, test browser profile, access token or scratch directory.
- Inspect `git status --short --branch`, the remote branch and the current deployment before editing. Preserve unrelated local and remote changes. Use Git or the GitHub connector for versioned edits, and the GitHub CLI for Pages settings and build status. Review the diff and publish only requested changes, with a fast-forward push or an expected-head update. Never force push the live branch.
- Cloudflare manages DNS. The bio and three profile links go directly to HTTPS subdomains. Each is a separate Pages deployment from the root of its own `main` branch. The corresponding directories in this repo are local copies. Updating only this repo will not update those subdomains.
  - Shared root assets and index → `dylanchauhan/bio-site` → https://bio.dylanchauhan.com. Sync changed runtime assets to both hosts, keeping each CNAME separate.
  - `projects/` → `dylanchauhan/projects-site` → https://projects.dylanchauhan.com
  - `experiences/` → `dylanchauhan/experiences-site` → https://experiences.dylanchauhan.com
  - `writings/` → `dylanchauhan/writings-site` → https://writings.dylanchauhan.com
- When changing a subsite, compare its deployed branch first and sync the intended files at its repository root. Preserve that repository’s CNAME. Each Cloudflare subdomain is a DNS-only CNAME to `dylanchauhan.github.io`. Do not touch the apex records or detach domains for a content change. Confirm Pages build, certificate, final hostname, HTTPS 200, and live content. Bump the query revision in the HTML for changed scripts and styles.

## UI and animation

- Use semantic HTML, responsive CSS, Space Grotesk from `space.ttf`, inline SVG and deferred vanilla JavaScript. Retain the dark sky, warm highlights, credits and OFL license. Load `endurance.js`, `orbit.js`, `site.js`, then `tars.js` in that order. The scripts share bindings. Avoid introducing another framework or render loop for a styling change.
- `site.js` manages the root and bio hosts, legacy hash redirects, the entry and return journeys, focus, reduced motion, visibility and adaptive resolution. Preserve browser Back, deep links, keyboard navigation, the boost hit target and the Bay Area clock. Location and year belong to the entrance only. The profile has Writings, Projects and Experience across the top. Four 33px SVGs sit below the bio. Center Return to Orbit beneath the rotating ship. Center TARS alone along the bottom.
- `orbit.js` uses WebGL2 and GLSL ES 3.00. The disk uses the existing 4K lens texture, advected filament noise, glow and lensed stars. Wait for image decoding before uploading textures. Preserve the fallback and WebGL context restoration. Cap the buffer at 3840 on the long side and 8,294,400 pixels, adjusting for DPR and sustained slow frames. The shader is an artistic approximation.
- `endurance.js` builds a shared triangle mesh and seeded panel atlas. Each WebGL context owns its buffers and light-space depth pass. The Ranger points along local +Z. Use live 3D only on the bio. The homepage uses endurance-flat.webp baked from the same mesh. Preserve its 2D rotation, foreground disk mask, boost and capture spin. Keep the image fallback available.
- `tars.js` draws textured rigid faces in Canvas 2D. Preserve the paired walk, staggered spin with independently timed inner legs, and sequential walk. Check the full loop, planted feet and clipping against the supplied references. The old CSS keyframes are not the active TARS renderer. Use elapsed seconds, pause hidden work and honor reduced motion.
- For source review use supplied frames and video-understanding tools, or sample local clips with FFmpeg. Keep source footage and personal references out of the repo. No Blender, Three.js, C++ or remote rendering service is required at runtime.

## Content

- Projects reads the public GitHub REST API on page load. Keep Articulate, Starship and Oahu first, skip the profile and hosting repos, and keep the offline fallback useful. Use textContent and validated web URLs. Never place API credentials in client code.
- For a new résumé, run `python3 tools/update_experiences.py /path/to/resume.pdf` with pdfplumber installed. It regenerates the marked Experience section only. Inspect the diff against the PDF, including dates and technical claims, and review new roles before publishing the generated page to the Experiences repository. There is no live access to a local PDF from Pages.
- Writings links directly to individual posts from its index using Projects styling. Use the author’s actual post or supplied material for future edits and keep the site’s first-person voice. Preserve the return links to the main profile.

## Verification

- Run `git diff --check` and `node --check` for each changed script. With Playwright and a browser available, inspect phone portrait (320×568 and 393×761 at high DPR), phone landscape, laptop (1440×900) and 3840×2160. Test Chrome and WebKit. Load the fonts, check console and WebGL errors, test hover and keyboard focus, inspect screenshots, and traverse entry → profile → each subdomain → profile → orbit.
- Measure visible frame intervals for several seconds after warmup and report the actual drawing buffer, browser and device. Two ship draws are one frame. Compare a blank page if browser pacing looks capped. Distinguish emulation from physical phones. Check the deployed URLs after publication.
- The reusable Personal Sites workflow is in `.agents/skills/personal-sites/SKILL.md`.
