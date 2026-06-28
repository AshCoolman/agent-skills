# Agentic generators — TypeScript stack

TypeScript specifics for the patterns in
[agentic-generators.md](agentic-generators.md). Read that first for the
universal contract (escalation levels, agent contract, result shapes, refusals).

## Recommended stack

```
CLI        custom TS CLI, or a Plop wrapper
Templates  Handlebars (via Plop)
Prompts    Inquirer (via Plop) — human-only, never in agent runs
AST edits  ts-morph
Format     Prettier or the repo's formatter
Verify     package-manager-aware scripts (typecheck + test)
Tests      Vitest, fixture-based
Output     JSON for agents, text for humans
```

## Package layout

```
gen/
  src/
    cli.ts  registry.ts
    runtime/   runGenerator.ts dryRun.ts fileOps.ts format.ts verify.ts
    generators/<name>/
      generator.ts  schema.ts  help.ts
      files/        *.hbs                 # level 1–2: templates
      hooks/        afterGenerate.ts      # level 3: lifecycle, no syntax knowledge
      scripts/      detectRootReducer.ts  # level 4: project-aware, no brittle source edits
      transforms/   addReducer.ts         # level 5: ts-morph AST edits
      tests/fixtures/{basic,existing,unsupported}/
```

Keep `files / hooks / scripts / transforms / tests` strictly separated — the
directory tells a reviewer the blast radius.

## Level-5 AST wiring with ts-morph

The pattern that matters: edit existing source by **parsing, not regex**. Operate
on text in/text out with an in-memory project so it's pure and testable.

```ts
import { Node, Project, QuoteKind, SyntaxKind } from 'ts-morph';

export const addReducerToRootReducerText = ({
  sourceText, filePath, sliceKey, reducerIdentifier, importPath,
}: {
  sourceText: string; filePath: string;
  sliceKey: string; reducerIdentifier: string; importPath: string;
}) => {
  const project = new Project({
    useInMemoryFileSystem: true,
    manipulationSettings: { quoteKind: QuoteKind.Single },
  });
  const sf = project.createSourceFile(filePath, sourceText, { overwrite: true });

  // Idempotent import: reuse the existing declaration, don't duplicate the named import.
  const existing = sf.getImportDeclarations()
    .find((d) => d.getModuleSpecifierValue() === importPath);
  if (existing) {
    if (!existing.getNamedImports().some((n) => n.getName() === reducerIdentifier)) {
      existing.addNamedImport(reducerIdentifier);
    }
  } else {
    sf.addImportDeclaration({ namedImports: [reducerIdentifier], moduleSpecifier: importPath });
  }

  // Fail loudly if the shape isn't what we support — never guess.
  const call = sf.getDescendantsOfKind(SyntaxKind.CallExpression)
    .find((c) => c.getExpression().getText() === 'combineReducers');
  if (!call) throw new Error(`No combineReducers(...) in ${filePath}`);
  const obj = call.getArguments().find(Node.isObjectLiteralExpression);
  if (!obj) throw new Error(`Expected combineReducers({ ... }) in ${filePath}`);

  // Idempotent registration: skip if the key (or reducer) is already present.
  const present = obj.getProperties().some((p) =>
    (Node.isPropertyAssignment(p) || Node.isShorthandPropertyAssignment(p)) &&
    (p.getName() === sliceKey || p.getName() === reducerIdentifier));
  if (!present) obj.addPropertyAssignment({ name: sliceKey, initializer: reducerIdentifier });

  return sf.getFullText();
};
```

The three things that make it agent-safe: **idempotent** (re-running adds nothing),
**fails on unexpected shape** (no silent wrong-place edits), **pure text→text**
(trivial to fixture-test). Compare old vs new text and only write on change.

## Plop custom action

Wrap the transform in a Plop action so file creation and wiring share one command.
Read the target, run the transform, write only if changed; gate wiring behind a flag.

```ts
actions.push(async (answers) => {
  const p = path.resolve(process.cwd(), answers.rootReducerPath);
  const src = await fs.readFile(p, 'utf8');
  const next = addReducerToRootReducerText({ sourceText: src, filePath: p, /* …ids… */ });
  if (next !== src) await fs.writeFile(p, next);
  return `Updated ${answers.rootReducerPath}`;
});
```

## Conditional templates (level 2)

Conditionals live inside generated files only — never to patch existing source.

```hbs
export const {{camelName}}Slice = createSlice({
  name: '{{camelName}}', initialState,
  reducers: {
    {{#if includeReset}}reset: () => initialState,{{/if}}
  },
});
```

## Fixture tests (Vitest) — the safety net

Every generator ships fixtures. Minimum cases:

```
creates expected files · doesn't overwrite user-edited files · idempotent twice
dry-run writes nothing · unknown shorthand fails · existing import not duplicated
existing registry entry not duplicated · unsupported source shape fails clearly
generated output typechecks
```

```
tests/fixtures/<case>/
  input/      expected/      error.json   # for the failure cases
```

```ts
it('adds a reducer without duplicating existing imports', async () => {
  const result = await runFixture('existing-reducer');
  expect(result.status).toBe('pass');
  expect(result.modified).toEqual(['src/app/rootReducer.ts']);
  expect(await fixture.readOutput('src/app/rootReducer.ts')).toMatchSnapshot();
});
```

## TS-specific failure message

```
FAIL: expected rootReducer.ts to contain combineReducers({ ... }).
Found: export const rootReducer = configureStore(...)
This generator only supports direct combineReducers object literals.
Pass --skip-wire and wire manually, or add a configureStore transform.
```
