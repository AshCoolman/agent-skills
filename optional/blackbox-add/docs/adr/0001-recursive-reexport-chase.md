# Recursive re-export chase, stop at package boundary

Manifest builds the typed surface by starting at `package.json` `exports`
entries and recursively following `export ... from "./x"` chains until
reaching files containing concrete declarations (`export const|function|
class|type|interface`). Each visited file is inlined once (dedup by absolute
path). Chase hard-stops at the package boundary — `node_modules` and
cross-package imports are never followed; consumers of those types must
read the *other* package's `BLACKBOX.md`.

## Why this shape

Real `index.d.ts` / `index.ts` files are almost always barrel files of
`export * from "./foo"` lines. Pasting that file verbatim gives an agent
zero signatures. One-hop resolution breaks the moment a barrel re-exports
another barrel. Full tsc rollup (`api-extractor`) was rejected as it forces
a build step before manifest regen — incompatible with the iterate-quickly
goal (see [[0002-examples-dir-as-contract]] for the same rationale applied
to usage examples).

