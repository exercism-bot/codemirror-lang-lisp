;;; Lists the Emacs Lisp built-ins offered by `emacsLisp()` completion, for
;;; `src/emacs-lisp-symbols.ts`. Run it from the repository root:
;;;
;;;   docker run --rm -v "$PWD":/w silex/emacs:30.1-alpine-ci \
;;;     emacs --batch -l /w/scripts/emacs-lisp-symbols.el
;;;
;;; The image has no C sources, so `emacs-lisp-primitives.txt` names the C
;;; primitives to keep. It holds every `DEFUN` in these files of Emacs 30's
;;; `src/`: alloc, buffer, casefiddle, character, chartab, cmds, data,
;;; editfns, eval, floatfns, fns, insdel, lread, marker, print, search and sort.
;;; Lisp functions are kept when they come from one of the libraries in
;;; `files`. Names that match `deny` are left out: internal and obsolete ones,
;;; and the parts of Emacs that deal with windows, frames, keymaps, files and
;;; processes.

(require 'cl-lib) (require 'seq) (require 'subr-x) (require 'map) (require 'pcase) (require 'ert) (require 'cl-extra) (require 'cl-seq) (require 'cl-macs)
(defvar cnames (with-temp-buffer (insert-file-contents "/w/scripts/emacs-lisp-primitives.txt") (split-string (buffer-string) "\n" t)))
(defvar files '("subr" "subr-x" "seq" "cl-lib" "cl-seq" "cl-extra" "cl-macs" "map" "pcase" "ert" "byte-run" "backquote" "cl-preloaded" "cl-generic" "custom"))
(defvar deny (concat "--\\|internal\\|^\\("
  (mapconcat #'identity '("x-" "w32" "ns-" "byte" "debug" "ert" "copy-ert" "make-ert" "cl-struct" "built-in-class" "posn" "overlay" "keyboard" "keymap" "key" "global" "local-set" "local-unset" "define-key" "event" "play" "progress-reporter" "read-key" "read-char-choice" "redirect" "memory" "locale" "gv" "backquote" "combine" "ctl" "mouse" "track-mouse" "frame" "window" "menu" "tool-bar" "font" "define-obsolete" "def-edebug" "edebug" "minibuffer" "text-clone" "undo" "delay-mode" "run-mode" "derived-mode" "buffer-local-set" "with-selected" "with-mutex" "condition-variable" "mutex" "make-thread" "terminal" "tty" "selected-" "display" "image" "load-history" "eval-after-load" "with-eval-after-load" "translate" "kbd" "cl-describe" "cl-generic" "cl-float-limits" "cl-prettyexpand" "cl-print" "forward-same" "backward-word-strictly" "field" "insert-for-yank" "remove-from-invisibility" "add-to-invisibility" "set-transient" "interactive-form" "lazy" "bidi" "composition" "optimize-char-table" "char-table" "set-char-table" "map-char-table" "byteorder" "1value" "noreturn" "define-symbol-prop" "function-get" "function-put" "with-output-to-temp-buffer" "with-temp-message" "with-delayed-message" "with-local-quit" "while-no-input" "with-file-modes" "with-existing-directory" "with-silent-modifications" "with-buffer-unmodified" "with-suppressed-warnings" "with-case-table" "with-syntax-table" "with-undo" "atomic-change-group" "buffer-local-boundp" "add-to-history" "ensure-empty-lines" "cl-iter" "declare-function" "make-closure" "make-interpreted" "make-byte" "oclosure" "dolist-with" "dotimes-with" "advice" "add-function" "remove-function" "set-advertised" "make-obsolete" "set-buffer-major" "set-buffer-multibyte" "kill-all-local" "unibyte" "multibyte" "string-to-multibyte" "string-as" "string-make" "clear-string" "garbage" "purecopy" "suspicious" "split-string-shell" "shell-" "call-process" "process" "start-process" "open-network" "file-" "locate" "load" "autoload" "eval-next" "substitute-" "help" "describe" "documentation" "custom" "yank" "insert-buffer-substring-as" "momentary" "read-passwd" "y-or-n" "yes-or-no" "read-" "user-error" "abort" "top-level" "recursive" "exit-" "sit-for" "sleep-for" "ding" "beep") "\\|")
  "\\)"))
(defvar allow '("user-error" "ert-deftest" "should" "should-not" "should-error" "read" "read-from-string" "load"))
(defun ok-file (s f)
  (cond ((eq f 'C-source) (member (symbol-name s) cnames))
        ((stringp f) (member (replace-regexp-in-string "\\.elc?\\(\\.gz\\)?$" "" (file-name-nondirectory f)) files))))
(let (sp mac fun (case-fold-search nil))
  (mapatoms
   (lambda (s)
     (let ((n (symbol-name s)))
       (unless (or (and (string-match-p deny n) (not (member n allow))) (keywordp s) (get s 'byte-obsolete-info) (string-match-p "[A-Z]" n))
         (when (fboundp s)
           (let ((f (if (subrp (symbol-function s)) 'C-source (symbol-file s 'defun))))
             (when (and (ok-file s f) (not (autoloadp (symbol-function s))))
               (cond ((special-form-p s) (push n sp))
                     ((macrop s) (push n mac))
                     (t (push n fun))))))))))
  (setq fun (seq-remove (lambda (n) (string-match-p "[() ]" n)) fun))
  (setq mac (delete "`" mac))
  (princ (concat (string-join (mapcar (lambda (line) (string-trim-right (concat "// " line)))
                                      (split-string (string-trim (with-temp-buffer (insert-file-contents "/w/scripts/emacs-lisp-symbols-header.txt") (buffer-string))) "\n"))
                              "\n")
                 "\n"))
  (dolist (pair `(("specialForms" . ,sp) ("macros" . ,mac) ("functions" . ,fun)))
    (princ (format "\nexport const %s: readonly string[] = [\n%s\n]\n" (car pair)
                   (with-temp-buffer
                     (insert "  " (mapconcat (lambda (n) (format "%S" n)) (sort (cdr pair) #'string<) ", "))
                     (let ((fill-column 78) (fill-prefix "  ")) (fill-region (point-min) (point-max)))
                     (buffer-string))))))
