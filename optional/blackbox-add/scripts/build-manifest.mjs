#!/usr/bin/env node
// Scans a package and writes <pkg>/BLACKBOX.md (tree + docs + typed surface
// + examples). Header carries a checksum over package source and a format
// version. A bump to FORMAT_VERSION forces every blackboxed package to
// rebuild, even when the source checksum is unchanged.
//
// Typed surface = recursive re-export chase from each package.json `exports`
// entry. Chase prefers `.d.ts`, falls back to `.ts` source. For JS-only
// packages with no `.d.ts`, the builder attempts `tsc --allowJs
// --declaration --emitDeclarationOnly` into a tmp dir and chases the emitted
// declarations. If tsc is unavailable or errors, the manifest falls back to
// README-only with a warning.
//
// Files in `examples/` are inlined under `## Examples`. Test files
// (*.test.*, *.spec.*, __tests__/) are NOT exposed; they remain hidden as
// source.
//
// Thin-contract heuristic: warn (stderr, non-fatal) when README body is
// short OR when no tagged fenced code block exists and no examples/ dir is
// present.
//
// Usage: build-manifest.mjs <package-dir> [--check]
//   --check  print the current source checksum, write nothing.

import {
  readFileSync,
  writeFileSync,
  existsSync,
  readdirSync,
  statSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { join, basename, resolve, relative, dirname } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";

const MANIFEST = "BLACKBOX.md";
const FORMAT_VERSION = 1;
const THIN_README_LINES = 30;

const IGNORE_DIRS = new Set([
  "node_modules",
  "dist",
  "build",
  "coverage",
  ".git",
  ".turbo",
  ".next",
  ".cache",
  ".vscode",
  ".idea",
]);

const TEST_PATTERNS = [
  /\.test\.[cm]?[tj]sx?$/,
  /\.spec\.[cm]?[tj]sx?$/,
  /(^|\/)__tests__\//,
  /(^|\/)__mocks__\//,
];

const isTestPath = (rel) => TEST_PATTERNS.some((p) => p.test(rel));

const TS_EXTS = [".d.ts", ".ts", ".tsx"];
const JS_EXTS = [".js", ".jsx", ".mjs", ".cjs"];

const fsList = (root) => {
  const out = [];
  const recurse = (dir, prefix) => {
    for (const name of readdirSync(dir).sort()) {
      if (name === MANIFEST || IGNORE_DIRS.has(name)) continue;
      const full = join(dir, name);
      const rel = prefix ? `${prefix}/${name}` : name;
      if (statSync(full).isDirectory()) recurse(full, rel);
      else out.push(rel);
    }
  };
  recurse(root, "");
  return out;
};

const gitList = (root) => {
  try {
    const out = execFileSync(
      "git",
      [
        "-C",
        root,
        "ls-files",
        "--cached",
        "--others",
        "--exclude-standard",
        "-z",
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    );
    return out
      .split("\0")
      .filter(Boolean)
      .filter((rel) => rel !== MANIFEST)
      .sort();
  } catch {
    return null;
  }
};

const listFiles = (root) => gitList(root) ?? fsList(root);

const checksum = (root, files) => {
  const h = createHash("sha256");
  if (!files.length) return h.digest("hex").slice(0, 16);
  try {
    const blobs = execFileSync(
      "git",
      ["-C", root, "hash-object", "--stdin-paths"],
      {
        input: files.join("\n") + "\n",
        encoding: "utf8",
        stdio: ["pipe", "pipe", "ignore"],
      },
    )
      .trim()
      .split("\n");
    if (blobs.length !== files.length) throw new Error("hash count mismatch");
    files.forEach((f, i) => {
      h.update(f);
      h.update(blobs[i]);
    });
  } catch {
    for (const f of files) {
      const fp = join(root, f);
      if (!existsSync(fp)) continue;
      h.update(f);
      h.update(readFileSync(fp));
    }
  }
  return h.digest("hex").slice(0, 16);
};

const tree = (files) => {
  const root = {};
  for (const f of files) {
    const parts = f.split("/");
    let node = root;
    parts.forEach((p, i) => {
      if (i === parts.length - 1) node[p] = null;
      else node = node[p] ??= {};
    });
  }
  const lines = [];
  const render = (node, prefix) => {
    const keys = Object.keys(node).sort();
    keys.forEach((k, i) => {
      const last = i === keys.length - 1;
      lines.push(`${prefix}${last ? "└─ " : "├─ "}${k}`);
      if (node[k]) render(node[k], `${prefix}${last ? "   " : "│  "}`);
    });
  };
  render(root, "");
  return lines.join("\n");
};

const entryPaths = (exports_) => {
  if (!exports_) return [];
  if (typeof exports_ === "string") return [[".", exports_]];
  const out = [];
  for (const [key, val] of Object.entries(exports_)) {
    const path =
      typeof val === "string"
        ? val
        : (val?.types ?? val?.import ?? val?.default);
    if (typeof path === "string") out.push([key, path]);
  }
  return out;
};

// Resolve an import specifier (relative path) to an existing file inside the
// package. Tries `.d.ts` first, then `.ts/.tsx`, then `/index.*`. Returns
// absolute path or null. Specifiers that escape the package boundary or
// reference bare modules (no leading `.` or `/`) return null.
const resolveSpec = (fromFile, spec, pkgRoot) => {
  if (!spec.startsWith(".") && !spec.startsWith("/")) return null;
  const base = spec.startsWith("/")
    ? resolve(pkgRoot, spec.replace(/^\//, ""))
    : resolve(dirname(fromFile), spec);
  if (!isInside(pkgRoot, base)) return null;

  const candidates = [
    base,
    ...TS_EXTS.map((e) => base + e),
    ...JS_EXTS.map((e) => base + e),
    ...TS_EXTS.map((e) => join(base, "index" + e)),
    ...JS_EXTS.map((e) => join(base, "index" + e)),
  ];
  for (const c of candidates) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
};

const isInside = (parent, child) => {
  const rel = relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !rel.startsWith("/"));
};

// Match `export ... from "./x"` and `export ... from './x'`. Captures the
// specifier. Covers: `export *`, `export * as ns`, `export { ... }`,
// `export type { ... }`, `export { default } from`.
const REEXPORT_RE =
  /^\s*export\s+(?:type\s+)?(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+["']([^"']+)["']/gm;

// Has any concrete declaration (not just re-exports)?
const HAS_CONCRETE_RE =
  /^\s*export\s+(?:default\s+|declare\s+|async\s+)?(?:const|let|var|function|class|type|interface|enum|namespace|abstract\s+class)\b/m;

// Walk re-export graph from entry files. Returns ordered list of
// { absPath, relPath, body } visited (dedup by absPath).
const chaseGraph = (entryAbs, pkgRoot) => {
  const seen = new Set();
  const out = [];
  const stack = [entryAbs];

  while (stack.length) {
    const file = stack.shift();
    if (seen.has(file)) continue;
    if (!existsSync(file) || !statSync(file).isFile()) continue;
    if (!isInside(pkgRoot, file)) continue;
    seen.add(file);

    const body = readFileSync(file, "utf8");
    out.push({
      absPath: file,
      relPath: relative(pkgRoot, file),
      body,
    });

    REEXPORT_RE.lastIndex = 0;
    let m;
    while ((m = REEXPORT_RE.exec(body)) !== null) {
      const next = resolveSpec(file, m[1], pkgRoot);
      if (next && !seen.has(next)) stack.push(next);
    }
  }
  return out;
};

// Run tsc to emit declarations for a JS-only package. Returns the temp
// outDir on success, or null. Caller is responsible for cleanup.
const tscEmit = (pkgRoot, entries) => {
  const outDir = mkdtempSync(join(tmpdir(), "blackbox-tsc-"));
  try {
    const args = [
      "tsc",
      "--allowJs",
      "--declaration",
      "--emitDeclarationOnly",
      "--skipLibCheck",
      "--target",
      "esnext",
      "--module",
      "esnext",
      "--moduleResolution",
      "node",
      "--rootDir",
      pkgRoot,
      "--outDir",
      outDir,
      ...entries.map((e) => resolve(pkgRoot, e)),
    ];
    execFileSync("npx", ["--no-install", ...args], {
      stdio: ["ignore", "pipe", "pipe"],
      cwd: pkgRoot,
    });
    return outDir;
  } catch {
    try {
      rmSync(outDir, { recursive: true, force: true });
    } catch {}
    return null;
  }
};

// Build the typed-surface section. Returns { section, warnings }.
const typedSurface = (pkgRoot, pkg) => {
  const entries = entryPaths(pkg.exports);
  if (!entries.length && pkg.main) entries.push([".", pkg.main]);
  if (!entries.length && pkg.types) entries.push([".", pkg.types]);

  if (!entries.length) {
    return { section: "", warnings: ["no entry points in package.json"] };
  }

  const warnings = [];
  const visited = new Map(); // absPath -> { relPath, body, source }

  const ingest = (file, source) => {
    if (!file || !existsSync(file)) return;
    const graph = chaseGraph(file, pkgRoot);
    for (const node of graph) {
      if (!visited.has(node.absPath)) {
        visited.set(node.absPath, { ...node, source });
      }
    }
  };

  // Pass 1: chase from .d.ts / .ts entries.
  const jsOnlyEntries = [];
  for (const [, file] of entries) {
    const abs = resolve(pkgRoot, file);
    if (TS_EXTS.some((e) => abs.endsWith(e))) {
      ingest(abs, "ts");
    } else if (JS_EXTS.some((e) => abs.endsWith(e))) {
      jsOnlyEntries.push(file);
    } else {
      ingest(abs, "raw");
    }
  }

  // Pass 2: tsc fallback for JS-only entries that had no `.d.ts` sibling.
  if (jsOnlyEntries.length && visited.size === 0) {
    const outDir = tscEmit(pkgRoot, jsOnlyEntries);
    if (outDir) {
      for (const e of jsOnlyEntries) {
        const dtsRel = e.replace(/\.[cm]?jsx?$/, ".d.ts").replace(/^\.\//, "");
        const emitted = join(outDir, dtsRel);
        if (existsSync(emitted)) {
          // Chase within the tmp emit dir, treating it as the package root.
          const graph = chaseGraph(emitted, outDir);
          for (const node of graph) {
            const key = `tsc:${node.relPath}`;
            if (!visited.has(key)) {
              visited.set(key, { ...node, source: "tsc" });
            }
          }
        }
      }
      try {
        rmSync(outDir, { recursive: true, force: true });
      } catch {}
    } else {
      warnings.push(
        "JS-only package: tsc unavailable or failed — typed surface omitted",
      );
    }
  }

  if (visited.size === 0) {
    return { section: "", warnings };
  }

  const blocks = [];
  for (const node of visited.values()) {
    const lang = node.relPath.endsWith(".d.ts")
      ? "ts"
      : node.relPath.match(/\.(tsx|ts|jsx|js|mjs|cjs)$/)?.[1] ?? "ts";
    const label =
      node.source === "tsc"
        ? `(tsc-emitted) ${node.relPath}`
        : node.relPath;
    blocks.push(`### \`${label}\`\n\n\`\`\`${lang}\n${node.body.trim()}\n\`\`\``);
  }

  return {
    section: `## Public API\n\n${blocks.join("\n\n")}`,
    warnings,
  };
};

const collectExamples = (root) => {
  const dir = join(root, "examples");
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return [];
  const out = [];
  const walk = (d, prefix) => {
    for (const name of readdirSync(d).sort()) {
      if (IGNORE_DIRS.has(name)) continue;
      const full = join(d, name);
      const rel = prefix ? `${prefix}/${name}` : name;
      if (statSync(full).isDirectory()) walk(full, rel);
      else if (/\.(tsx?|jsx?|mjs|cjs|md)$/.test(name)) {
        out.push({
          rel: `examples/${rel}`,
          body: readFileSync(full, "utf8").trim(),
        });
      }
    }
  };
  walk(dir, "");
  return out;
};

const collectDocs = (root) => {
  const pkgPath = join(root, "package.json");
  const pkg = existsSync(pkgPath)
    ? JSON.parse(readFileSync(pkgPath, "utf8"))
    : {};
  const docs = [];
  const seen = new Set();

  const add = (label, rel) => {
    const full = join(root, rel);
    if (seen.has(rel) || !existsSync(full) || !statSync(full).isFile()) return;
    seen.add(rel);
    docs.push({ label, rel, body: readFileSync(full, "utf8").trim() });
  };

  let readme = null;
  for (const name of readdirSync(root)) {
    if (/^readme/i.test(name)) {
      add("README", name);
      readme = docs[docs.length - 1];
      break;
    }
  }

  const docsDir = join(root, "docs");
  if (existsSync(docsDir) && statSync(docsDir).isDirectory()) {
    for (const name of readdirSync(docsDir).sort()) {
      if (name.endsWith(".md")) add(`docs/${name}`, `docs/${name}`);
    }
  }

  return { pkg, docs, readme };
};

// Thin-contract heuristic (Q8). Returns array of warnings.
const thinContractWarn = (readme, examples) => {
  const warnings = [];
  const bodyLines = readme
    ? readme.body
        .split("\n")
        .filter((l) => l.trim() && !/^#/.test(l.trim())).length
    : 0;
  const taggedBlocks = readme
    ? (readme.body.match(/^```[a-zA-Z]/gm) ?? []).length
    : 0;
  const hasExamples = examples.length > 0;

  if (!readme) warnings.push("no README");
  else if (bodyLines < THIN_README_LINES)
    warnings.push(`thin README: ${bodyLines} body lines < ${THIN_README_LINES}`);
  if (taggedBlocks === 0 && !hasExamples)
    warnings.push(
      "no tagged code blocks in README and no examples/ dir — agents will guess usage",
    );

  return warnings;
};

const buildManifest = (root, files, sum) => {
  const { pkg, docs, readme } = collectDocs(root);
  const examples = collectExamples(root);
  const { section: apiSection, warnings: apiWarnings } = typedSurface(
    root,
    pkg,
  );
  const contractWarnings = thinContractWarn(readme, examples);

  const docSections = docs
    .map(
      ({ label, rel, body }) =>
        `## ${label} — \`${rel}\`\n\n\`\`\`\n${body}\n\`\`\``,
    )
    .join("\n\n");

  const exampleSection = examples.length
    ? `## Examples\n\n${examples
        .map(({ rel, body }) => {
          const lang = rel.endsWith(".md")
            ? "md"
            : rel.match(/\.(tsx|ts|jsx|js|mjs|cjs)$/)?.[1] ?? "ts";
          return `### \`${rel}\`\n\n\`\`\`${lang}\n${body}\n\`\`\``;
        })
        .join("\n\n")}`
    : "";

  const parts = [docSections, apiSection, exampleSection].filter(Boolean);
  const allWarnings = [...apiWarnings, ...contractWarnings];

  return {
    body: `<!-- checksum: ${sum} format: ${FORMAT_VERSION} -->
# ${pkg.name ?? basename(root)} — blackbox manifest

generated: ${new Date().toISOString()}
version: ${pkg.version ?? "n/a"}

Source is not readable. This file is the contract. Do not infer beyond it.

## Structure

\`\`\`
${tree(files)}
\`\`\`

${parts.join("\n\n") || "_No README, docs/, examples/, or exported entry points found._"}
`,
    warnings: allWarnings,
  };
};

const storedHeader = (manifestPath) => {
  if (!existsSync(manifestPath)) return { checksum: null, format: null };
  const head = readFileSync(manifestPath, "utf8").split("\n", 1)[0] ?? "";
  const sum = head.match(/checksum:\s*([a-f0-9]+)/)?.[1] ?? null;
  const fmt = head.match(/format:\s*(\d+)/)?.[1];
  return { checksum: sum, format: fmt ? Number(fmt) : null };
};

const root = process.argv[2];
const checkOnly = process.argv.includes("--check");

if (!root || !existsSync(root) || !statSync(root).isDirectory()) {
  console.error("usage: build-manifest.mjs <package-dir> [--check]");
  process.exit(1);
}

// Filter test files out of the source listing — they remain hidden but do
// not contribute to the file-tree section either (they show under the
// `Structure` heading would leak names).
const allFiles = listFiles(root).filter((f) => existsSync(join(root, f)));
const visibleFiles = allFiles.filter((f) => !isTestPath(f));
const sum = checksum(root, allFiles);

if (checkOnly) {
  console.log(sum);
  process.exit(0);
}

const manifestPath = join(root, MANIFEST);
const stored = storedHeader(manifestPath);
const upToDate =
  stored.checksum === sum && stored.format === FORMAT_VERSION;

if (upToDate) process.exit(0);

const { body, warnings } = buildManifest(root, visibleFiles, sum);
writeFileSync(manifestPath, body);
for (const w of warnings) console.error(`[blackbox] warn ${basename(root)}: ${w}`);
console.log(`${manifestPath} ${sum} format=${FORMAT_VERSION}`);
