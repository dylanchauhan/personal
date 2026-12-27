---
name: personal-sites
description: Build, refine, or troubleshoot personal portfolios and writing sites with responsive HTML, CSS, vanilla JavaScript, optional WebGL2 or Canvas animation, GitHub-backed project lists, and GitHub Pages or custom domains. Use for site-specific design, rendering, navigation, and deployment work.
---

# Personal Sites

Start with the actual site, its audience, and the requested change. Inspect the deployed URL and the checked-out branch. Read any project AGENTS.md. Confirm which branch or Pages workflow publishes each hostname. Keep existing design decisions and hosting choices unless the task changes them.

## Compose for the content

- When starting from scratch, use a static document, CSS, and deferred scripts when they meet the requirements. Prefer genuine links, semantic landmarks, accessible names for icon-only actions, and a readable page without a GPU.
- For a bio with companion artwork, test the longest text and navigation labels first. Set the text and action row to the same measure. Use a flexible group for icons and a nonwrapping link at the opposite edge. Test at 320px with the real font loaded. Reflow to a second row if comfortable touch targets cannot fit.
- For an animated entrance, keep content addressable by a normal URL or hash. Verify direct entry, focus on navigation, browser Back, and reduced motion. Size short screens with dynamic viewport units, allow scrolling when content grows, and keep credits clear of safe-area insets.
- For writing or résumé pages, derive facts from material the user supplied or authorized. Extract the intended section locally, review the generated copy, and omit private fields and source documents from public artifacts. Explain whether updates require regeneration or happen automatically.
- A public GitHub listing can start with reviewed fallback entries. Fetch the owner's public repositories, paginate, exclude infrastructure repositories as appropriate, and keep the fallback if requests fail. Insert text via textContent. Treat project homepages as untrusted URLs and accept only HTTP or HTTPS links.

## Motion when requested

Separate layout, trajectory, and appearance. For an orbit, compute velocity from the same projected position function used for drawing. Orient the forward axis to the tangent, and apply roll separately. Use elapsed time in seconds. Preserve the silhouette across poses, and compare moving footage and stills at the actual rendered size.

For WebGL2, reuse meshes and textures, use mipmaps for distant detail, and rebuild resources on context restoration. Keep the text layer in CSS. Stop hidden rendering loops, honor reduced motion, and cap backing pixels based on the frame budget. Prefer isolated low-resolution passes for small effects. Keep an image fallback for unavailable GL contexts.

## Verify and deliver

1. Run the site's development server or serve the static root over localhost. Use an isolated browser profile. Check phone portrait and landscape, desktop, and any requested high-DPI size. Compare screenshots and inspect overflow, keyboard focus, interaction, and console errors.
2. For performance requests, time the actual animation while it is visible. Count distinct rendered frames rather than draw calls when using multiple passes. Record viewport, device scale, actual buffer, sample duration, and frame cadence. Identify emulation and any untested hardware.
3. Publish only within the user's authorized scope. Review the changed file list and current branch tip, preserve unrelated work, and use a normal fast-forward update. For custom subdomains, distinguish the hosting provider's domain binding from DNS. Check the CNAME, certificate, HTTPS response and final URL for each hostname. Verify deployed content and links after the build. Report unresolved issues explicitly.
