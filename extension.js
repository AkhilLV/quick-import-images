const path = require("path");
const vscode = require("vscode");

const COMMAND_ID = "imageImportCopier.copyImageImports";
const PREFIX_KEY = "imageImportCopier.lastPrefix";
const DEFAULT_EXTENSIONS = [".png", ".jpg", ".jpeg", ".svg", ".webp"];

function activate(context) {
  const disposable = vscode.commands.registerCommand(COMMAND_ID, async (resourceUri) => {
    try {
      const folderUri = await resolveFolderUri(resourceUri);
      if (!folderUri) {
        vscode.window.showErrorMessage("Select a folder in Explorer and try again.");
        return;
      }

      const config = vscode.workspace.getConfiguration("imageImportCopier");
      const configuredDefault = config.get("defaultPrefix", "@/assets/images");
      const lastPrefix = context.workspaceState.get(PREFIX_KEY, configuredDefault);
      const recursive = config.get("recursive", false);
      const extensions = getConfiguredExtensions(config);

      const prefix = await vscode.window.showInputBox({
        prompt: "Path prefix for generated imports",
        value: lastPrefix,
        placeHolder: "@/assets/images"
      });

      if (prefix === undefined) {
        return;
      }

      const normalizedPrefix = normalizePrefix(prefix);
      if (!normalizedPrefix) {
        vscode.window.showErrorMessage("Prefix cannot be empty.");
        return;
      }

      await context.workspaceState.update(PREFIX_KEY, normalizedPrefix);

      const files = await getImageFiles(folderUri, { recursive, extensions });
      const sorted = files
        .map((filePath) => filePath.replace(/\\/g, "/"))
        .sort((a, b) => a.localeCompare(b));

      if (sorted.length === 0) {
        vscode.window.showInformationMessage("No matching image files found in that folder.");
        return;
      }

      const imports = buildImports(sorted, normalizedPrefix);
      const text = imports.join("\n");
      await vscode.env.clipboard.writeText(text);

      vscode.window.showInformationMessage(
        `Copied ${imports.length} import statement${imports.length === 1 ? "" : "s"} to clipboard${recursive ? " (recursive)." : "."}`
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      vscode.window.showErrorMessage(`Failed to generate imports: ${message}`);
    }
  });

  context.subscriptions.push(disposable);
}

async function resolveFolderUri(resourceUri) {
  if (resourceUri) {
    try {
      const stat = await vscode.workspace.fs.stat(resourceUri);
      if (stat.type === vscode.FileType.Directory) {
        return resourceUri;
      }
    } catch (_error) {
      // Fall through to active editor fallback.
    }
  }

  const selected = vscode.window.activeTextEditor?.document.uri;
  if (!selected) {
    return undefined;
  }

  const parentPath = path.dirname(selected.fsPath);
  return vscode.Uri.file(parentPath);
}

function normalizePrefix(prefix) {
  return prefix.trim().replace(/\/+$/, "");
}

function getConfiguredExtensions(config) {
  const raw = config.get("extensions", DEFAULT_EXTENSIONS);
  const normalized = Array.isArray(raw)
    ? raw
        .map((entry) => String(entry || "").trim().toLowerCase())
        .filter((entry) => entry.length > 0)
        .map((entry) => (entry.startsWith(".") ? entry : `.${entry}`))
    : DEFAULT_EXTENSIONS;

  return new Set(normalized.length > 0 ? normalized : DEFAULT_EXTENSIONS);
}

function isImageFile(fileName, extensions) {
  const ext = path.extname(fileName).toLowerCase();
  return extensions.has(ext);
}

async function getImageFiles(folderUri, options) {
  const entries = await vscode.workspace.fs.readDirectory(folderUri);
  const files = [];

  for (const [name, type] of entries) {
    if (type === vscode.FileType.File && isImageFile(name, options.extensions)) {
      files.push(name);
      continue;
    }

    if (options.recursive && type === vscode.FileType.Directory) {
      const nested = await getImageFiles(vscode.Uri.joinPath(folderUri, name), options);
      for (const child of nested) {
        files.push(`${name}/${child}`);
      }
    }
  }

  return files;
}

function toIdentifier(fileName) {
  const noExt = fileName.replace(/\.[^.]+$/, "");
  const camel = noExt
    .toLowerCase()
    .replace(/[-_\s]+([a-z0-9])/g, (_, char) => char.toUpperCase())
    .replace(/[^a-zA-Z0-9_$]/g, "");

  const safe = camel.length > 0 ? camel : "asset";
  return /^[a-zA-Z_$]/.test(safe) ? safe : `_${safe}`;
}

function buildImports(files, prefix) {
  const usedNames = new Map();

  return files.map((fileName) => {
    const base = toIdentifier(fileName);
    const suffix = fileName.toLowerCase().endsWith(".svg") ? "Icon" : "Img";
    const preferred = `${base}${suffix}`;
    const uniqueName = dedupeName(preferred, usedNames);
    return `import ${uniqueName} from "${prefix}/${fileName.replace(/\\/g, "/")}";`;
  });
}

function dedupeName(name, usedNames) {
  if (!usedNames.has(name)) {
    usedNames.set(name, 1);
    return name;
  }

  const next = usedNames.get(name) + 1;
  usedNames.set(name, next);
  return `${name}${next}`;
}

function deactivate() {}

module.exports = {
  activate,
  deactivate
};
