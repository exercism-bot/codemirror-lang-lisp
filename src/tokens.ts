import {ExternalTokenizer, InputStream, Stack} from "@lezer/lr"
import {
  Comment, Number as NumberTerm, Boolean as BooleanTerm, questionChar, Dialect_lfe,
  lfeClauseBinder, lfeClauseFunctionBinder, lfeDefiner, lfeSpecialForm, symbolName
} from "./parser.terms.js"

const semicolon = 59, hash = 35, pipe = 124, newline = 10, question = 63, backslash = 92

// Both comment forms come from here, and they come from the same tokenizer for
// the reason Lua's do: `#|` has to be recognised before `#` can be read as the
// start of anything else, and a rule that ran second would already have lost.
//
// `#| |#` nests, in Common Lisp and in every Scheme since R6RS, so its closer
// has to be matched against a depth counter rather than against a pattern. A
// regular expression would end the comment at the first `|#` and leave the tail
// of an outer comment to be parsed as code.
//
// An unterminated comment runs to the end of the file rather than being
// rejected, which is what one looks like while its opener is being typed.
export const comments = new ExternalTokenizer((input: InputStream) => {
  if (input.next == semicolon) {
    for (;;) {
      const ch: number = input.next
      if (ch == newline || ch < 0) break
      input.advance()
    }
    input.acceptToken(Comment)
    return
  }

  if (input.next != hash || input.peek(1) != pipe) return

  let depth = 0
  for (;;) {
    const ch: number = input.next
    if (ch < 0) break
    if (ch == hash && input.peek(1) == pipe) {
      depth++
      input.advance(2)
      continue
    }
    if (ch == pipe && input.peek(1) == hash) {
      depth--
      input.advance(2)
      if (depth == 0) break
      continue
    }
    input.advance()
  }
  input.acceptToken(Comment)
})

// The characters that end a symbol, as `symbolChar` in the grammar says.
function endsSymbol(ch: number) {
  return ch < 0 || " \t\r\n\f()[]{}\"';`,".includes(String.fromCharCode(ch))
}

// After a bare `?` these are not read as a character, because `?` is an
// ordinary symbol in other dialects and `(list ?)` must still close its list.
// Emacs Lisp style escapes them anyway (`?\(`). Braces are allowed, since
// Emacs Lisp code writes `?{` bare.
function refusedAfterQuestion(ch: number) {
  return " \t\r\n\f()[]\";".includes(String.fromCharCode(ch))
}

// Integers, ratios, decimals, and the radix and exactness prefixes. `1+` is
// not a number, because the whole run of symbol characters has to match.
const exponent = "(?:[eEdDsSfFlL][+-]?\\d+)?"
const numberPattern = new RegExp(
  `^(?:[+-]?(?:\\d+(?:/\\d+)?${exponent}|\\d+\\.\\d*${exponent}|\\.\\d+${exponent})` +
  `|#[xX][+-]?[0-9a-fA-F]+|#[bB][+-]?[01]+|#[oO][+-]?[0-7]+|#[dD][+-]?\\d+` +
  `|#[eEiI][+-]?\\d+(?:\\.\\d*)?${exponent})$`)

// `#t` and `#f`, and Racket's longer `#true` and `#false`.
const booleanPattern = /^#(?:[tT](?:rue)?|[fF](?:alse)?)$/

// Reads an Emacs Lisp character after its `?`: `?a`, `?\s`, `?\(`, `?\C-a`
// and `?\^M`. Returns the length after the `?`, or -1 when there is none.
function characterLength(input: InputStream): number {
  let i = 1
  const next = () => {
    const ch = input.peek(i)
    // A character outside the Basic Multilingual Plane takes two code units.
    i += ch >= 0xd800 && ch < 0xdc00 ? 2 : 1
  }
  const first = input.peek(i)
  if (first < 0 || refusedAfterQuestion(first)) return -1
  if (first != backslash) {
    next()
  } else {
    // An escape, then the rest of a name such as `?\C-a` or `?\M-\C-x`.
    do {
      if (input.peek(i) == backslash) {
        i++
        if (input.peek(i) < 0 || input.peek(i) == newline) return -1
      }
      next()
    } while (!endsSymbol(input.peek(i)))
  }
  return endsSymbol(input.peek(i)) ? i : -1
}

export const atoms = new ExternalTokenizer((input: InputStream) => {
  if (input.next == question) {
    const length = characterLength(input)
    if (length > 0) input.acceptToken(questionChar, length)
    return
  }
  let word = ""
  for (let i = 0; !endsSymbol(input.peek(i)) && word.length < 64; i++) word += String.fromCharCode(input.peek(i))
  if (!word || word.length >= 64) return
  if (numberPattern.test(word)) input.acceptToken(NumberTerm, word.length)
  else if (booleanPattern.test(word)) input.acceptToken(BooleanTerm, word.length)
})

// The words the `lfe` dialect reads differently. `defun` and `flet` move here
// from their Common Lisp kinds, because in LFE they may be written as clauses.
const lfeTable: Record<string, number> = Object.create(null)
for (const word of ["defun", "defmacro", "match-lambda"]) lfeTable[word] = lfeClauseBinder
for (const word of ["flet", "flet*", "fletrec"]) lfeTable[word] = lfeClauseFunctionBinder
for (const word of ["defmodule", "defrecord"]) lfeTable[word] = lfeDefiner
// Special forms of the other dialects that LFE doesn't have. In LFE they are
// ordinary names, and `loop` in particular is the usual name for a local
// function in `fletrec`.
const otherDialects =
  "define define-syntax define-values define-record-type define-structure while loop for " +
  "begin prog1 prog2 setq setf set! block return return-from unwind-protect syntax-rules " +
  "syntax-case require provide module struct match parameterize eval-when in-package " +
  "declaim declare handler-case delay force pcase pcase-exhaustive cl-case cl-ecase " +
  "cl-typecase cl-etypecase cl-loop cl-block cl-return cl-return-from condition-case " +
  "save-excursion save-restriction save-match-data with-temp-buffer with-current-buffer interactive"
for (const word of otherDialects.split(" ")) lfeTable[word] = symbolName
for (const word of ["receive", "after", "try", "lc", "list-comp", "bc", "binary-comp", "fun"])
  lfeTable[word] = lfeSpecialForm

export function lfeWords(value: string, stack: Stack) {
  if (!stack.dialectEnabled(Dialect_lfe)) return -1
  return lfeTable[value] ?? -1
}
