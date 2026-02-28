# Image Import Copier

Generate React image import statements from a folder and copy them to your clipboard.

## Features

- Right-click any folder in Explorer.
- Choose **Copy Image Imports**.
- Enter a prefix (pre-filled with your previous value).
- Imports are copied to clipboard.
- Optional recursive mode for subfolders.
- Configurable image extensions.

Default extensions: `.png`, `.jpg`, `.jpeg`, `.svg`, `.webp`.

## Example output

```js
import heroBannerImg from "@/assets/images/hero-banner.png";
import logoIcon from "@/assets/images/logo.svg";
```

## Settings

- `imageImportCopier.defaultPrefix`:
  Default prefix shown in the input.
- `imageImportCopier.recursive`:
  Include images from subfolders.
- `imageImportCopier.extensions`:
  Array of file extensions to include.

## Development

1. Open this folder in VS Code.
2. Run `npm install`.
3. Press `F5` to start Extension Development Host.
4. In the new window, right-click a folder and run **Copy Image Imports**.

## Install locally (normal dev flow)

1. Build package:
   - `npm install`
   - `npm run package`
2. In VS Code:
   - Extensions panel -> `...` -> **Install from VSIX...**
   - Select generated `.vsix` file.
3. Reload VS Code.

