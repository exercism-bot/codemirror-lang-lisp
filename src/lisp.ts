import {parser} from "./parser.js"
import {
  LRLanguage,
  LanguageSupport,
  indentNodeProp,
  foldNodeProp,
  foldInside,
  TreeIndentContext
} from "@codemirror/language"
import {styleTags, tags as t} from "@lezer/highlight"
import {completeFromList, CompletionSource} from "@codemirror/autocomplete"
import {localCompletionSource} from "./locals"

// The nodes that hold a sequence of forms, and so both fold and indent as one.
const lists =
  "List Brackets Braces Vector Bindings BoundList IterationBindings FunctionBindings FunctionBinding " +
  "Clause Patterns PatternList"

const listNames = new Set(lists.split(" "))

const closesForm = /^\s*[)\]}]/

// The heads after which a form's body indents one unit.
const bodyHeads = new Set(["SpecialForm", "Binder", "IterationBinder", "FunctionBinder", "Definer"])

// Lisp indents two ways and the difference is what the form means, not how it
// is punctuated. A special form indents its body one unit past the opening
// bracket, because the body is subordinate to the head:
//
//   (defun f (x)
//     (g x))
//
// Everything else is an application, and its arguments line up under the first
// argument, so the reader can see the operands as a column:
//
//   (mapcar #'car
//           xs)
//
// A form whose head is itself a list is data rather than an application, and
// its elements line up under the first of them. That is what makes a binding
// list read as a table:
//
//   (let ([x 1]
//         [y 2])
//
// The alignment rules need something on the head's own line to align to. When
// there is nothing, the form falls back to the body indent.
function formIndent(context: TreeIndentContext) {
  // Indentation counts from the open bracket, so a form that starts partway
  // along a line indents its body under itself.
  const base = context.column(context.node.from)
  if (closesForm.test(context.textAfter)) return base
  // A local function in `flet` or `labels` indents its body like `defun`.
  if (context.node.name === "FunctionBinding") return base + context.unit

  const open = context.node.firstChild
  const head = open?.nextSibling
  if (!head || bodyHeads.has(head.name)) return base + context.unit

  if (listNames.has(head.name)) return context.column(head.from)

  const argument = head.nextSibling
  if (argument && context.lineAt(argument.from).from === context.lineAt(head.from).from)
    return context.column(argument.from)

  return base + context.unit
}

/// A language provider based on the Lezer Lisp parser in this package,
/// extended with highlighting and indentation information.
export const lispLanguage = LRLanguage.define({
  name: "lisp",
  parser: parser.configure({
    props: [
      indentNodeProp.add({
        [lists]: formIndent
      }),
      foldNodeProp.add({
        [lists]: foldInside
      }),
      styleTags({
        SpecialForm: t.keyword,
        // A form that binds names. `definitionKeyword` sits under `keyword`, so
        // a theme with nothing to say about the distinction still paints it as
        // one, and a theme that does can tell `let` from `if`.
        "Binder IterationBinder FunctionBinder Definer": t.definitionKeyword,
        // The name a binder gives: `f` in `(defun f (a b) ...)`.
        Definition: t.definition(t.variableName),
        // A name bound by a binding form, such as a parameter or a `let`
        // variable.
        LocalName: t.local(t.definition(t.variableName)),
        // `&optional`, `&key` and the other markers in a parameter list.
        LambdaKeyword: t.modifier,
        // The head of a list is what the list applies. A theme paints a call
        // differently from the names it is passed in every other language, and
        // Lisp is the one where that matters most: it has no other way of
        // saying which of the words in a form is the verb.
        Callee: t.function(t.variableName),
        Symbol: t.variableName,
        Keyword: t.atom,
        Boolean: t.bool,
        Number: t.number,
        String: t.string,
        Char: t.character,
        Comment: t.comment,
        "DatumComment/...": t.comment,
        LangLine: t.meta,
        QuoteMark: t.meta,
        ReaderCondMark: t.meta,
        Dot: t.punctuation,
        "( )": t.paren,
        "[ ]": t.squareBracket,
        "{ }": t.brace,
        VectorOpen: t.paren
      })
    ]
  }),
  languageData: {
    commentTokens: {line: ";", block: {open: "#|", close: "|#"}},
    closeBrackets: {brackets: ["(", "[", "{", '"']},
    indentOnInput: /^\s*[)\]}]$/
  }
})

// The special forms the grammar promotes out of Symbol, offered back as
// completions. Spread across dialects on purpose: one editor serves Common
// Lisp, Scheme, Racket and Emacs Lisp here, and a name that means nothing in
// the dialect being typed is a wrong suggestion rather than a broken one.
const specialForms =
  ("defun defmacro defvar defparameter defconstant defstruct defclass defmethod defgeneric " +
    "define define-syntax define-values define-record-type define-structure " +
    "lambda let let* letrec letrec* let-values let*-values labels flet macrolet " +
    "if cond case when unless while do dolist dotimes loop for " +
    "begin progn prog1 prog2 setq setf set! " +
    "quote quasiquote unquote lambda-case " +
    "block return return-from catch throw unwind-protect " +
    "multiple-value-bind destructuring-bind " +
    "syntax-rules syntax-case require provide module struct match parameterize " +
    "eval-when in-package declaim declare handler-case delay force")
    .split(" ")
    .map(label => ({label, type: "keyword"}))

/// Autocompletion for the special forms the grammar recognises.
export const lispCompletion: CompletionSource = completeFromList(specialForms)

/// Lisp language support, with completion for the special forms and for the
/// names declared in the file. Serves
/// Common Lisp, Scheme, Racket, Emacs Lisp and the smaller dialects that
/// share their reader.
export function lisp() {
  return new LanguageSupport(lispLanguage, [
    lispLanguage.data.of({autocomplete: lispCompletion}),
    lispLanguage.data.of({autocomplete: localCompletionSource})
  ])
}

export {parser}
