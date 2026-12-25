# Changelog

All notable changes are listed here. Versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.3.1] - 2026-12-25

### Added
- Added separate toggles under **Appearance > Winter effects** for **Masthead lights** (`winterGarland`), **Snow caps on cards** (`winterSnowCaps`), and **Ambient snowfall** (`winterSnowfall`).

### Changed
- Replaced the masthead hamburger button (`#guide-button`) with the draggable `>` sidebar edge tab across both browse and watch pages when **Collapsible left sidebar** is enabled.

### Fixed
- Extended **Use full screen width** (`fullWidth`) to individual channel pages (`ytd-browse[page-subtype="channels"]`), removing YouTube's 318px side padding on `#page-header` and `1308px` max-width cap on channel tabs and grids.
- Reset `left: 0` on fixed playlist, Watch later, Liked videos, and course side headers (`ytd-playlist-sidebar-renderer`, `ytd-playlist-header-renderer`, `yt-page-header-renderer`) so they no longer overlap video thumbnails and sort controls when the left sidebar is collapsed.
- Hid the duplicate `#guide-wrapper > #header` / `#guide-content > #header` logo bar inside the slide-out sidebar drawer on narrow viewports and watch pages, and cleared `#guide-wrapper` / `#guide-spacer` vertical offsets so the menu aligns under the masthead.

## [0.3.0] - 2026-12-25

### Added
- Added a collapsible left sidebar (`collapsibleGuide`, enabled by default under Home feed) on browse pages with a vertically draggable edge tab fused to the floating guide card.
- Added seasonal winter effects (`winterEffects`, Auto in Dec-Feb and off in Performance preset): subtle frost and snow caps on cards, masthead fairy-light garland, and browse-only snowfall.
- Added a full-width watch page option (`fullWidth`, enabled by default under Watch page) to remove empty side gutters and align with the masthead while guarding fullscreen, theater, and portrait modes.
- Added a brief frosted blur-to-sharp loading overlay (`bootSplash`, toggleable under Appearance) at `document-start` with faster initial layout settling so YouTube's intermediate layout rebuild is hidden.

### Changed
- Changed default settings to hide Shorts (`hideShorts: true`) and set minimum video grid card width to 230px (`gridCardWidth: 230`).

### Fixed
- Hid the stray inner scrollbar and bottom blank flex space in the floating left sidebar card (`ytd-guide-renderer`), and dimmed grid card `⋮` menu buttons until hover.
- Replaced native numeric spin buttons in the settings panel with themed Fluent steppers (fixes bright OS spinners in Firefox dark mode).
- Shifted Enhancer for YouTube top-right and top-left floating mini-players below the masthead when **Make room for extension toolbars** is enabled.
- Locked new YouTube 2026 side-rail and watch-metadata experiment flags (`web_side_rail_persistent_panels`, `web_side_rail_hide_below_player_description`, `web_enable_top_right_watch_metadata`, `web_watch_video_details_*`, `kevlar_watch_grid`, plus dynamic `web_side_rail_*` locking) and added synchronous `window.ytcfg` / `window.yt` property traps at `document-start`.
- Kept `.ytSideRailViewModelHost` visible when no inline description is rendered under the video (fixes missing video descriptions when running late, such as in Enhancer for YouTube Custom script).
- Switched theme CSS injection to `theme.css?inline` with `MutationObserver` fallback at `document-start` and `id="ytc-style"`.
- Restored `.ytc-ext-spacer` insertion in `fitExtensionToolbars()` and decoupled `extToolbarStyle` from `extToolbarSpace`.
- Fixed `markExtraSectionCards()` to clear `data-ytc-sec-card` when `cardLayout` leaves `sections` and skip template/spacer nodes.
- Fixed `ensureShowAll()` to unhide comments when `collapseComments` is turned off, and preserved `K`/`тис.`/`млн` suffixes in `commentCountLabel()`.
- Reset recycled-node caches (`data-ytc-revealed`, `notAsk`, `labelChecked`, `headingCache`, `expandedFor`) across SPA navigation and recompiled keyword lists after settings Reset/Import.
- Fixed command palette `ArrowUp` wrap for >50 commands, updated selection in-place on hover, ignored Re-Tube modals/styles in `MutationObserver`, and removed redundant `collectChannels()` scans on pointer events.

## [0.2.1] - 2026-12-04

### Fixed
- Removed the 76px `#page-manager` top margin and `#masthead-container` padding in fullscreen mode so the video player and bottom controls stay aligned in the viewport.
- Hid the floating navigation toolbar when a descendant element is in `:fullscreen`.

## [0.2.0] - 2026-12-02

### Added
- Quick install card on the Install page with 1-click `.user.js` install, 1-click **Copy latest script** (same-origin `retube.user.js` for Enhancer for YouTube), and terminal one-liners for PowerShell, macOS, and Linux.
- Theme-aware light and dark settings screenshots (`settings-light.png` / `settings-dark.png`) on the home and settings pages.
- Native click-to-zoom screenshot lightbox on documentation pages.
- Subtle Hero ambient glow, updated Hero action buttons, and responsive `widths`/`sizes` attributes for documentation images.

### Fixed
- Fixed `<kbd>` alignment and border contrast on the documentation site (prevented Starlight's vertical stack spacing from shifting adjacent keys like `Ctrl+K` downward).
- Updated Architecture docs (English and Ukrainian) to match the active modular TypeScript runtime instead of the old `legacy/` runner description.

## [0.1.0]

### Added
- Install guide for Violentmonkey, Tampermonkey and the Custom script of Enhancer for YouTube.
- Watch page screenshot (mock page, made-up channels) in the README and the docs.
- Display name is now "Re-Tube" (Restore YouTube). The userscript `@name`, namespace and storage key stay the same, so updates and settings keep working.
- ReTube settings window: centered, with section tabs, search across sections and the preset switch in the header.
- Command palette (Ctrl+K or Alt+Shift+K) for every action, preset and on/off setting.
- New-video dots, "new first" order and an "Only new" filter in the subscriptions window.
- Tube logo, banner (README, social preview) and screenshots in the docs; new pages: Presets, Subscriptions window, Command palette; Ukrainian Settings, Features and Presets.

- Project renamed to ReTube. Repository with Bun, Vite, vite-plugin-monkey, TypeScript, Biome, Vitest and Playwright.
- Documentation site (Astro Starlight) in English and Ukrainian.
- Logo and icons.
- Auto-update from GitHub Releases (`@updateURL`, `@downloadURL`).

- Subscriptions window: "Show more" under Subscriptions opens a searchable grid of all channels (setting "Subscriptions window").
- Presets: Performance, Balanced and Beauty. New options: Animations, Ambient glow.
- "Copy diagnostics" now includes per-step timing (`perf`), grid history and layout shifts.
- `just check` fails when code sets a `ytc-*` class or attribute that has no CSS.

### Changed
- Passes run when the browser is idle, and skip changes made by ReTube itself. A failing step no longer stops the others.

- All features run from TypeScript modules under `src/core/` and `src/ui/`; `legacy/youtube-classic-plus.user.js` is kept as the v2.9.0 comparison baseline.

## [2.9.0]

Last single-file release as "YouTube Classic+". See `legacy/youtube-classic-plus.user.js`.
