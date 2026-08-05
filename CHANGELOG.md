# Changelog

## 0.3.1 (2026-08-06)

The repository link, which npm renders as a link and a browser cannot follow
with `git+` in front of it.

## 0.3.0 (2026-07-31)

### New features

The head of a list is its own node. `Callee` covers the symbol a list applies,
which is the one thing a Lisp does not say with punctuation: `(display x)` and
`(x display)` are the same shape and different programs, and until now both
symbols carried the same tag. 46% of the symbols in the corpus are the head of
something, 69% of them in a Racket file.

Binding forms are recognised by name, so a parameter list is not read as a
call. Nineteen of them (`lambda`, `let` and its relatives, `do`, `dolist`,
`destructuring-bind` and so on) take a `Binder` node, the name they bind takes
a `Definition`, and their parameter or binding list is `Bindings` holding
`BoundList` pairs. Without this, `(defun f (a b) ...)` read `a` as a function,
which was 4.39% of every head in the corpus and landed on the shape the
language writes most.

`Binder` is tagged `definitionKeyword`, `Definition` is
`definition(variableName)` and `Callee` is `function(variableName)`, so a theme
that says nothing about the distinctions still paints all three the way it
painted them before.

### Breaking changes

The tree shape changed for anything walking it by node name. A symbol at the
head of a list is now `Callee` rather than `Symbol`, and the binding forms
above carry the four new nodes.

### Other

The corpus is unmoved: 98.35% of 5590 snippets parse clean, which is what it
parsed before any of this.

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
