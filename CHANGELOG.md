# Changelog

## 0.1.0 (2026-07-26)

First release.

A Lezer grammar for the Lisp family, covering Common Lisp, Scheme, Racket,
Emacs Lisp and the smaller dialects that share their reader. 98.29% of the 5618
Rosetta Code snippets it was developed against parse with no error node; of the
96 that do not, 74 have unbalanced brackets and are not parseable by anything.

Ships `lisp()`, `lispLanguage`, `lispCompletion` and the raw `parser`, as ESM
and CJS.
