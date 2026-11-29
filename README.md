# @exercism/codemirror-lang-lisp [![NPM version](https://img.shields.io/npm/v/@exercism/codemirror-lang-lisp.svg)](https://www.npmjs.org/package/@exercism/codemirror-lang-lisp)

## This fork

This is Exercism's fork of
[`@codincod/codemirror-lang-lisp`](https://codeberg.org/reeven/codemirror-lang-lisp)
by CodinCod, released under the MIT license. Exercism uses it in the Common
Lisp, Emacs Lisp and Lisp Flavoured Erlang (LFE) editors on
[exercism.org](https://exercism.org). Our
changes are on the `main` branch and are published as
`@exercism/codemirror-lang-lisp`.

The grammar serves every Lisp dialect. The fork adds these nodes to it:

- `LocalName` for a name bound by a parameter list or a binding form, such as
  `a` in `(defun f (a) ...)` and `x` in `(let ((x 1)) ...)`.
- `IterationBinder` and `IterationBindings` for `dolist`, `dotimes`,
  `with-open-file` and the other forms where the list binds one name and then
  holds values. In `(dolist (x items) ...)` only `x` is bound.
- `FunctionBinder`, `FunctionBindings` and `FunctionBinding` for `flet`,
  `labels` and `macrolet`.
- `Definer` for `defvar`, `defparameter`, `defconstant`, `defstruct`,
  `defclass`, `deftype` and `define-condition`, with the name being defined as a
  `Definition`.
- `LambdaKeyword` for `&optional`, `&key`, `&rest` and the other markers in a
  parameter list.

Each of these nodes also covers the Emacs Lisp forms of the same shape, such as
`cl-defun`, `defsubst`, `when-let*`, `seq-let`, `cl-dolist`, `cl-labels`,
`defconst` and `defcustom`. The grammar reads Emacs Lisp characters (`?a`,
`?\s`, `?\(`, `?\C-a`). Numbers and booleans come from the external
tokenizer, which reads the whole symbol first, so `1+`, `1-` and `#topic` are
symbols.

The grammar has an `lfe` dialect for Lisp Flavoured Erlang. When it is on,
`defun`, `defmacro` and `match-lambda` can be written as clauses, as in
`(defun f ((0) 1) ((n) (* n (f (- n 1)))))`. Each clause is a `Clause` node,
with its patterns in `Patterns` and the constructors in them, such as `(cons
h t)`, in `PatternList`. The names in a pattern are `LocalName`s. `flet`,
`flet*` and `fletrec` define local functions the same way. `defmodule` and
`defrecord` are definers, and `receive`, `after`, `try`, `lc`, `bc` and `fun`
are special forms. In the `lfe` dialect, special forms from the other dialects that LFE
lacks, such as `loop` and `for`, are ordinary names. The external specializer
`lfeWords` in `src/tokens.ts` reads these words when the dialect is on, so the
other dialects are unaffected. In every dialect `#b(` and `#m(`
open a vector, which is how LFE writes binaries and maps.

`defgeneric` and `defmethod` are binders, and a method qualifier such as
`:before` may sit between the name and the parameter list. A form's body
indents from its own open bracket, so a form that starts partway along a line
indents correctly.

The package has one entry point for each dialect, on top of the shared one:

- `lisp()` is the shared Lisp support. Its completion offers the special forms
  and the names declared in the file. Other dialects can build on it.
- `commonLisp()` adds completion for Common Lisp:
  - Every symbol exported by the `COMMON-LISP` package: special operators,
    macros, functions, variables and constants.
  - Snippets for `defun`, `defmacro`, `defmethod`, `defparameter`, `lambda`,
    `let`, `let*`, `flet`, `labels`, `if`, `when`, `cond`, `case`, `loop`,
    `dolist`, `dotimes`, `defpackage` with `in-package`, `defstruct`,
    `defclass`, `handler-case` and `multiple-value-bind`.
  - The names declared in the file. Functions, macros, global variables,
    structures and classes are offered everywhere. A parameter or local
    variable is offered inside the form that binds it. The package also offers
    the functions written by `defstruct` (`make-point`, `point-x`, ...), the
    accessors named in `defclass` slots, and the variables bound by `loop`.

- `emacsLisp()` adds completion for Emacs Lisp:
  - The built-in special forms, macros and functions: the C primitives for
    lists, sequences, strings, numbers, characters, hash tables, symbols,
    buffers and evaluation, and the libraries `subr`, `subr-x`, `seq`, `map`,
    `pcase`, `cl-lib`, `cl-generic`, `custom` and `ert`.
  - Snippets for `defun`, `defmacro`, `cl-defun`, `defvar`, `defconst`,
    `defcustom`, `lambda`, `let`, `let*`, `if-let*`, `when-let*`, `cl-flet`,
    `cl-labels`, `if`, `when`, `unless`, `cond`, `pcase`, `cl-case`, `while`,
    `dolist`, `dotimes`, `cl-loop`, `cl-defstruct`, `condition-case`,
    `with-temp-buffer`, `ert-deftest`, `provide` and `require`.
  - The names declared in the file, as for Common Lisp. It also offers the
    functions written by `cl-defstruct`, functions named by `defalias`, the
    variables bound by `cl-loop` and the error variable of `condition-case`.

- `lfe()` turns on the `lfe` grammar dialect and adds completion for LFE:
  - LFE's core forms and macros, the Erlang BIFs that LFE calls without a
    module, Erlang's operators, and the names of the common Erlang modules.
  - The functions of those modules after `lists:`, `maps:`, `io:`, `string:`
    and the others, and after the module name in `(: lists foldl ...)`. Each
    function shows its arities.
  - Snippets for `defmodule`, `defun` (plain, with clauses, and with a
    guard), `defmacro`, `defrecord`, `lambda`, `match-lambda`, `let`, `let*`,
    `flet`, `fletrec`, `if`, `cond`, `case`, `receive`, `try`, `lc` and `fun`.
  - The names declared in the file, as for Common Lisp. The variables in a
    clause's patterns are offered in that clause, and so are the variables
    bound by patterns in `case`, `receive`, the `catch` of `try`, `let` and
    the generators of `lc` and `bc`. It also offers the functions written by
    `defrecord` (`make-person`, `is-person`, `person-name`,
    `set-person-name`, ...).

Nothing is offered inside strings, comments, characters or keywords, or while
a new name is being typed.

`src/common-lisp-symbols.ts` lists the standard symbols. SBCL produced it by
listing the external symbols of the `COMMON-LISP` package (see the comment at
the top of the file). Emacs 30.1 wrote `src/emacs-lisp-symbols.ts` with
`scripts/emacs-lisp-symbols.el`, which says how to run it. Erlang/OTP wrote
`src/lfe-symbols.ts` with `scripts/lfe-symbols.escript`.

### Adding a dialect

Each dialect has two files: `src/<dialect>.ts` for its completion and entry
point, and `src/<dialect>-symbols.ts` for its built-in names. The helpers in
`src/dialect.ts` do most of the work:

- `builtinSource` turns the built-in names and the snippets into a completion
  source.
- `localsSource` completes the names declared in the file. A dialect can add
  the names defined by its own forms, using `eachForm` and helpers such as
  `structureNames` and `loopNames`.
- `dialectSupport` wraps the sources in a `LanguageSupport`.

If a dialect has binding forms missing from the grammar, add their names
to `Binder`, `IterationBinder`, `FunctionBinder` or `Definer` in
`src/lisp.grammar`, and their completion types to `definitionTypes` in
`src/locals.ts`. When a dialect gives a form a shape that would break the
others, as LFE does with `defun`, add a Lezer dialect for it: list its words
in an external specializer such as `lfeWords`, and pass the configured
language to `dialectSupport`. Then export the entry point from
`src/index.ts`, and check that every other dialect still parses the example
solutions of its Exercism track.

[ [**CHANGELOG**](https://codeberg.org/reeven/codemirror-lang-lisp/src/branch/master/CHANGELOG.md) ]

This package implements Lisp language support for the
[CodeMirror](https://codemirror.net/) code editor, using a
[Lezer](https://lezer.codemirror.net/) grammar written for this package.

One parser serves the family: Common Lisp, Scheme, Racket, Emacs Lisp, and the
smaller dialects that share their reader. They differ in what the reader does
before the lists are built, and agree about everything after.

CodeMirror ships Common Lisp and Scheme as CodeMirror 5 stream modes. A stream
mode colours tokens and stops there. Without a tree there is no structural
folding, no indentation that knows what a form is, and no node-aware selection.

Written in part for [CodinCod](https://codincod.com/), a competitive coding
platform, where it colours the editor people solve puzzles in.

This code is released under an
[MIT license](https://codeberg.org/reeven/codemirror-lang-lisp/src/branch/master/LICENSE).

## Usage

```javascript
import {EditorView, basicSetup} from "codemirror"
import {commonLisp} from "@exercism/codemirror-lang-lisp"

const view = new EditorView({
  parent: document.body,
  doc: `(defun greet (name)\n  (format t "hello, ~a~%" name))`,
  extensions: [basicSetup, commonLisp()]
})
```

## Coverage

Which reader constructs the grammar carries was decided by counting them across
5618 snippets, so a few things that look like omissions are deliberate.

Brackets and braces are lists. Racket and R6RS write `[` where the standard
writes `(`, and no dialect gives it a different meaning; brackets appear in 22%
of the corpus. `#lang` takes its whole line, because that line names the reader
instead of being a form the reader produces, and it appears in 17.5%.

Also handled: the quote family (`'`, `` ` ``, `,`, `,@`, `#'`, `` #` ``, `#,`,
`#,@`), both keyword spellings (`:name` and `#:name`), characters, booleans,
vectors and structs (`#(`, `#s(`, `#3a(`), dotted pairs, `|symbols with
spaces|`, ratios and the radix prefixes `#x` `#b` `#o` `#d` `#e` `#i`, `#;`
datum comments, `#+`/`#-` reader conditionals, and comments in both forms with
`#| |#` nesting properly.

Strings may span lines. That sounds like a detail and is not one. Every Common
Lisp definition may carry a docstring, most of them wrap, and a token that
stopped at the line end closed the string early, read the prose as symbols, and
then took the real closing quote for the start of the next string. Every form
after it in the file shifted by one.

Special forms are lifted out of `Symbol` into their own node, so structure can
be told from application at a glance. The list is a union across dialects. A
name that is ordinary in the dialect on screen costs one miscoloured symbol;
leaving it out costs every file that uses it.

The head of a list is a `Callee`, which is the thing a Lisp does not say with
punctuation: `(display x)` and `(x display)` are the same shape and different
programs. 46% of the symbols in the corpus are the head of something, and 69%
of them in a Racket file, so a theme that paints a call differently from the
names it is passed has most of the file to say it with.

Binding forms are known by name, because a parameter list is a list of names
and not a call. `(defun f (a b) ...)` gives `f` a `Definition` node and leaves
`a` and `b` as ordinary symbols, where a grammar that only knew about heads
would read `a` as a function. Nineteen forms are recognised (`lambda`, `let`
and its relatives, `do`, `dolist`, `destructuring-bind` and so on), which is
the set whose shape is always "an optional name, then a list of names".

## Accuracy

Measured against 5590 Rosetta Code snippets. A file counts as clean only when
the parse leaves no error node anywhere.

| | Snippets | Clean |
| --- | --: | --: |
| **All** | **5590** | **98.35%** |
| Racket | 1191 | 99.58% |
| Common Lisp | 1161 | 98.36% |
| PicoLisp | 953 | 98.11% |
| Scheme | 579 | 98.62% |
| EchoLisp | 310 | 96.45% |
| Emacs Lisp | 260 | 98.46% |

92 files are not clean. Most of those have unbalanced brackets: they are
fragments, transcripts of a REPL session, or shell command lines filed as
source. No parser reads them.

`npm run corpus -- path/to/files` runs that measurement over your own
directory. No corpus ships here. Rosetta Code is under the GNU Free
Documentation License 1.2 and cannot be redistributed under this one.

## Known limits

PicoLisp reads `]` as a super-parenthesis closing every open bracket at once.
That cannot be reconciled with Racket's `[` matching `]` without knowing which
dialect is on screen. Racket is the larger share, so brackets match.

Special forms are recognised by name and never by scope, so a variable called
`for` or `match` is coloured as a keyword.

When `defstruct` has options, as in `(defstruct (point (:conc-name p-)) x
y)`, its name stays inside the options list and reads as a call. Completion
still finds it.

In Emacs Lisp, a bare `?(`, `?)`, `?[`, `?]`, `?"` or `?;` is not read as a
character, because `?` is an ordinary symbol in other dialects. Emacs Lisp
style escapes them anyway, as `?\(`.

In LFE, only the clauses of `defun`, `defmacro`, `match-lambda` and the
local functions of `flet` and `fletrec` have pattern nodes. The patterns of
`case`, `receive` and `let` are ordinary lists to the grammar, and completion
finds their variables from the tree. A clause's patterns treat the first
symbol of every list as a constructor, so in a binary pattern such as
`(binary (a (size 8)))` the `a` reads as a call.

The `loop` macro's clauses are ordinary symbols to the grammar. Completion
finds the variables bound by `for`, `as` and `with` from the text.

## API Reference

**`lisp`**`() → LanguageSupport`

Lisp language support, with completion for the special forms.

**`lispLanguage`**`: LRLanguage`

A language provider based on the Lezer Lisp parser in this package, extended
with highlighting and indentation information.

**`lispCompletion`**`: CompletionSource`

Autocompletion for the special forms the grammar recognises.

**`localCompletionSource`**`: CompletionSource`

Autocompletion for the names declared in the file that are in scope at the
cursor.

**`commonLisp`**`() → LanguageSupport`

Common Lisp language support: the shared grammar with Common Lisp completion.

**`commonLispCompletion`**`: readonly CompletionSource[]`

The Common Lisp completion sources: `commonLispBuiltins` for the standard
symbols and snippets, and `commonLispLocals` for the names declared in the
file.

**`emacsLisp`**`() → LanguageSupport`

Emacs Lisp language support: the shared grammar with Emacs Lisp completion.

**`emacsLispCompletion`**`: readonly CompletionSource[]`

The Emacs Lisp completion sources: `emacsLispBuiltins` for the built-in names
and snippets, and `emacsLispLocals` for the names declared in the file.

**`lfe`**`() → LanguageSupport`

Lisp Flavoured Erlang language support: the shared grammar in its `lfe`
dialect, with LFE completion.

**`lfeLanguage`**`: LRLanguage`

The Lisp language with the grammar's `lfe` dialect turned on.

**`lfeCompletion`**`: readonly CompletionSource[]`

The LFE completion sources: `lfeBuiltins` for the forms, BIFs, module names
and snippets, `lfeModuleFunctions` for the functions after `module:`, and
`lfeLocals` for the names declared in the file.

**`parser`**`: LRParser`

The raw Lezer parser, for tooling that wants the tree without an editor.
