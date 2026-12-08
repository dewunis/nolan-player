# Nolan Player branding

The geometric N contains a right-pointing playback triangle in negative space. Flat fills, broad stems and a single silhouette keep the mark legible at small sizes. The wordmark uses the application's existing Geist Variable font.

## Sources and variants

- `logo.svg`: canonical 64-unit vector symbol; edit this master path.
- `logo-light.svg`: indigo symbol for light backgrounds.
- `logo-dark.svg`: lighter indigo symbol for dark backgrounds.
- `app-icon.svg`: generated 1024-unit indigo tile with a white symbol, 64-unit outer inset and transparent corners.
- `app-icon.png`: generated 1024 × 1024, 8-bit RGBA master.

Colors: primary `#4F46E5`, dark-surface symbol `#818CF8`, white `#FFFFFF`, dark background `#18181F`. Preserve the triangle cutout and aspect ratio. Avoid shadows, gradients and additional details. Leave at least the built-in viewBox margin around standalone symbols.

## Regeneration

From the repository root, with Bun and the project's installed dependencies:

```sh
bun run icons:generate
```

The cross-platform script derives the variants and application SVG from `logo.svg`, copies frontend SVGs into `src/assets/branding/`, rasterizes the master with the installed Tauri CLI, then executes:

```sh
bun run tauri icon ./assets/branding/app-icon.png
```

Native outputs belong in `src-tauri/icons/`: Windows ICO, macOS ICNS, Linux PNGs and the standard Store assets. Tauri also generates mobile assets; these are retained as standard CLI output, without enabling mobile targets. Do not edit generated files individually. No API keys, image generation service, or extra dependencies are required.

The workflow takes the single 1024-pixel artwork concept from [SnapAI](https://github.com/Code-with-Beto/snapai), using deterministic SVG construction instead of AI raster generation. Platform packaging follows the [official Tauri icon documentation](https://v2.tauri.app/develop/icons/).

## React

Use inside the existing `ThemeProvider`:

```tsx
import { Logo } from "@/components/common/Logo";

<Logo size={32} />
<Logo variant="wordmark" size={40} className="shrink-0" />
<Logo theme="light" width={48} height={48} />
<Logo decorative />
```

`size`, `width` and `height` control the symbol box in CSS pixels; the image preserves its aspect ratio. Theme defaults to the provider, with an explicit override for contrasting surfaces. The default accessible name is “Nolan Player”; `label` overrides it and `decorative` hides redundant branding from assistive technology. The wordmark remains live Geist text. Existing screens are not rearranged.

## Validation

```sh
bun ./scripts/validate-icons.mjs
bun ./node_modules/typescript/bin/tsc --noEmit
bun run build
```

Review the mark at 16, 32, 64 and 128 pixels on light and dark backgrounds after artwork changes. File validation does not replace checking installed Windows, macOS and Linux applications on their respective platforms.

`preview/review.png` is the initial visual inspection sheet: application icons at 16, 32, 64 and 128 pixels, followed by the standalone theme symbol. It is a review snapshot, not an input to generation. At 16 pixels the N carries recognition; the playback cutout becomes clearer at larger sizes.
