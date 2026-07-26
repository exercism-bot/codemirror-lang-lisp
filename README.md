# @codincod/codemirror-lang-lisp

Lisp language support for [CodeMirror 6](https://codemirror.net/6/), built on a
[Lezer](https://lezer.codemirror.net/) grammar.

One parser for the family rather than one member: Common Lisp, Scheme, Racket,
Emacs Lisp, and the smaller dialects that share their reader.

```js
import {EditorView, basicSetup} from "codemirror"
import {lisp} from "@codincod/codemirror-lang-lisp"

new EditorView({
  doc: "(defun greet (name)\n  (format t \"hello, ~a~%\" name))\n",
  extensions: [basicSetup, lisp()],
  parent: document.body
})
```

## Why

CodeMirror ships Common Lisp and Scheme as CodeMirror 5 stream modes, which
colour tokens and stop there. A stream mode has no tree, so there is no
structural folding, no indentation that knows what a form is, and no node-aware
selection. This is a real parser, so you get all three.

## What it covers

The constructs were chosen by counting them across a 5618-snippet corpus rather
than by reading the standards, which is why some things that look like
omissions are deliberate.

- Lists in all three spellings. `[` and `{` are accepted wherever `(` is, since
  Racket and R6RS use brackets for readability and no dialect gives them a
  different meaning. Brackets appear in 22% of the corpus.
- The quote family: `'`, `` ` ``, `,`, `,@`, and the `#` forms `#'`, `` #` ``,
  `#,`, `#,@`.
- Both keyword spellings, `:name` and `#:name`.
- `#lang`, which takes its whole line, because that line names the reader
  rather than being a form the reader produces.
- Characters (`#\a`, `#\space`, `#\(`), booleans, vectors and structs (`#(`,
  `#s(`, `#3a(`), dotted pairs, and `|symbols with spaces|`.
- Numbers including ratios, exponents, and the radix and exactness prefixes
  `#x` `#b` `#o` `#d` `#e` `#i`.
- `#;` datum comments and `#+`/`#-` reader conditionals.
- Comments in both forms, with `#| |#` nesting properly.
- Multi-line strings, which matters more than it sounds: every Common Lisp
  definition may carry a docstring and most of them wrap.

Special forms are lifted out of `Symbol` into their own node, so structure can
be told from application at a glance. The list is a union across dialects, on
the reasoning that a name which is ordinary in the dialect on screen costs one
miscoloured symbol, while leaving it out costs every file that uses it.

## Accuracy

Measured against 5618 Rosetta Code snippets, counting a file as clean only when
the parse leaves no error node at all:

| | Snippets | Clean |
| --- | --: | --: |
| **All** | **5618** | **98.29%** |
| Racket | 1191 | 99.58% |
| Common Lisp | 1161 | 98.36% |
| PicoLisp | 953 | 98.11% |
| Scheme | 579 | 98.62% |
| EchoLisp | 310 | 96.45% |
| Emacs Lisp | 260 | 98.46% |

Of the 96 files that do not parse cleanly, 74 have genuinely unbalanced
brackets: they are fragments, transcripts of a REPL session, or shell command
lines that were filed as source. No parser reads those.

`npm run corpus -- path/to/files` runs that measurement against your own
directory. No corpus ships with the package; Rosetta Code is CC BY-SA and
cannot be redistributed under this licence.

## Known limits

- PicoLisp reads `]` as a super-parenthesis that closes every open bracket at
  once. That cannot be reconciled with Racket's `[` matching `]` without
  knowing which dialect is on screen, and Racket is the larger share, so
  brackets match here.
- Special forms are recognised by name and not by scope, so a variable named
  `for` or `match` is coloured as a keyword.

## API

- `lisp()` returns a `LanguageSupport` with completion for the special forms.
- `lispLanguage` is the `LRLanguage`, if you want to configure it yourself.
- `parser` is the raw Lezer parser.

## Licence

MIT
