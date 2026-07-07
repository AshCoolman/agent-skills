# `examples/` is contract, tests are not

`BLACKBOX.md` inlines files from a package's `examples/` directory under a
`## Examples` section. Test files (`*.test.*`, `*.spec.*`, `__tests__/**`)
are treated as source and hidden. The convention is opt-in: a package
without `examples/` simply gets no examples section.

## Why this shape

Tests *are* the cleanest usage demos but also import internal helpers
(`import { _privateBuilder } from "./internal/factories"`) — exposing them
leaks the very names the blackbox is meant to hide. `examples/` is
intentional curation: the author writes against the public surface, same
muscle as writing the README, less prose. Stripping internal imports out
of tests via regex was considered and rejected as brittle.

