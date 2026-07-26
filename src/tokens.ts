import {ExternalTokenizer, InputStream} from "@lezer/lr"
import {Comment} from "./parser.terms.js"

const semicolon = 59, hash = 35, pipe = 124, newline = 10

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
