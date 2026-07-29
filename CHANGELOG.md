# Changelog

## 0.2.1 (2026-07-29)

A line in the README saying what this was written for, and a link to the
platform it was written for. Nothing in the code changed.

## 0.2.0 (2026-07-26)

### Bug fixes

The type declaration no longer imports a module it does not ship. 0.1.0's
`dist/index.d.ts` opened with `import {parser} from "./parser.js"`, and no
`parser.d.ts` sat beside it, so any consumer without `skipLibCheck` got
`TS7016: Could not find a declaration file for module './parser.js'`. The
declaration is self-contained now.

### New features

The package is published as CommonJS as well as ESM. `require()` against 0.1.0
failed with `ERR_PACKAGE_PATH_NOT_EXPORTED`.

Doc comments reach the declaration file, so editors show them on hover.

### Breaking changes

`@codincod/codemirror-lang-lisp/package.json` is no longer an exported subpath.
The `@codemirror/lang-*` packages do not export it either.

### Other

The layout follows the conventions the `@codemirror/lang-*` and `@lezer/*`
packages share: `src/lisp.ts` is the entry point, the generated parser sits
next to the grammar in `src/`, and the build is `@codemirror/buildhelper`.

No grammar changes. The parser is byte for byte what 0.1.0 shipped, and the
corpus figure is still 98.29% of 5618 snippets.

## 0.1.0 (2026-07-26)

First release.

A Lezer grammar for the Lisp family, covering Common Lisp, Scheme, Racket,
Emacs Lisp and the smaller dialects that share their reader. 98.29% of the 5618
Rosetta Code snippets it was developed against parse with no error node; of the
96 that do not, 74 have unbalanced brackets and are not parseable by anything.

Ships `lisp()`, `lispLanguage`, `lispCompletion` and the raw `parser`.
