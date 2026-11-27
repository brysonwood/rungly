"use client";

import { useEffect, useRef, useState } from "react";
import Editor, { type BeforeMount, type OnMount } from "@monaco-editor/react";
import type { editor as MonacoEditor } from "monaco-editor";
import type { CompileError, TagDefinition } from "@/lib/plc/types";
import { cn } from "@/lib/utils";

const LANGUAGE_ID = "structured-text";
let registered = false;
let tagsRef: TagDefinition[] = [];
let valuesRef: Record<string, boolean | number> = {};

function registerLanguage(monaco: Parameters<BeforeMount>[0]) {
  if (registered) return;
  registered = true;

  monaco.languages.register({ id: LANGUAGE_ID });
  monaco.languages.setLanguageConfiguration(LANGUAGE_ID, {
    comments: { lineComment: "//", blockComment: ["(*", "*)"] },
    brackets: [
      ["(", ")"],
      ["[", "]"],
    ],
    autoClosingPairs: [
      { open: "(", close: ")" },
      { open: "(*", close: "*)" },
    ],
  });
  monaco.languages.setMonarchTokensProvider(LANGUAGE_ID, {
    ignoreCase: true,
    defaultToken: "",
    keywords: [
      "IF",
      "THEN",
      "ELSIF",
      "ELSE",
      "END_IF",
      "CASE",
      "OF",
      "END_CASE",
      "FOR",
      "TO",
      "BY",
      "DO",
      "END_FOR",
      "WHILE",
      "END_WHILE",
      "REPEAT",
      "UNTIL",
      "END_REPEAT",
      "EXIT",
      "RETURN",
      "AND",
      "OR",
      "XOR",
      "NOT",
      "MOD",
      "TRUE",
      "FALSE",
    ],
    typeKeywords: ["BOOL", "SINT", "INT", "DINT", "REAL", "TIMER", "COUNTER"],
    operators: [":=", "<=", ">=", "<>", "=", "<", ">", "+", "-", "*", "/", ":"],
    tokenizer: {
      root: [
        [/\s+/, ""],
        [/\(\*/, "comment", "@comment"],
        [/\/\/.*$/, "comment"],
        [/\b(TON|TOF|RTO|TONR|CTU|CTD|RES|SCP|MOV)\b/, "function"],
        [
          /[a-zA-Z_][a-zA-Z0-9_.:]*/,
          {
            cases: {
              "@typeKeywords": "type",
              "@keywords": "keyword",
              "@default": "identifier",
            },
          },
        ],
        [/\d+\.\d+([eE][+-]?\d+)?/, "number.float"],
        [/\d+/, "number"],
        [/[()[\],;.]/, "delimiter"],
        [/[:+\-*\/=<>!&|]+/, "operator"],
      ],
      comment: [
        [/[^(*]+/, "comment"],
        [/\*\)/, "comment", "@pop"],
        [/\(\*/, "comment", "@push"],
        [/./, "comment"],
      ],
    },
  });

  monaco.languages.registerCompletionItemProvider(LANGUAGE_ID, {
    triggerCharacters: [".", " "],
    provideCompletionItems(model, position) {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };
      const tags = tagsRef.map((tag) => ({
        label: tag.name,
        kind: monaco.languages.CompletionItemKind.Variable,
        insertText: tag.name,
        detail: `${tag.dataType} · ${tag.scope}`,
        documentation: tag.description,
        range,
        sortText: `0_${tag.name}`,
      }));
      const blocks = [
        {
          label: "TON",
          kind: monaco.languages.CompletionItemKind.Function,
          insertText: "TON(${1:Timer}, ${2:250}, ${3:Condition});",
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: "Timer on delay",
          documentation: "TON(timerTag, presetMs, condition) — times while condition is TRUE.",
          range,
          sortText: "1_TON",
        },
        {
          label: "TOF",
          kind: monaco.languages.CompletionItemKind.Function,
          insertText: "TOF(${1:Timer}, ${2:500}, ${3:Condition});",
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: "Timer off delay",
          documentation: "TOF(timerTag, presetMs, condition).",
          range,
          sortText: "1_TOF",
        },
        {
          label: "CTU",
          kind: monaco.languages.CompletionItemKind.Function,
          insertText: "CTU(${1:Counter}, ${2:10}, ${3:Condition});",
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: "Count up",
          documentation: "CTU(counterTag, preset, condition) — increments on a rising edge.",
          range,
          sortText: "1_CTU",
        },
        {
          label: "RES",
          kind: monaco.languages.CompletionItemKind.Function,
          insertText: "RES(${1:Timer});",
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: "Reset timer or counter",
          range,
          sortText: "1_RES",
        },
      ];
      const snippets = [
        {
          label: "if",
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: "IF ${1:condition} THEN\n  ${2:;}\nELSE\n  ${3:;}\nEND_IF;",
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: "IF / ELSE",
          range,
          sortText: "2_if",
        },
        {
          label: "case",
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText:
            "CASE ${1:State} OF\n  0:\n    ${2:;}\n  1:\n    ${3:;}\nELSE\n  ${4:;}\nEND_CASE;",
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: "State machine",
          range,
          sortText: "2_case",
        },
      ];
      return { suggestions: [...tags, ...blocks, ...snippets] };
    },
  });

  monaco.languages.registerHoverProvider(LANGUAGE_ID, {
    provideHover(model, position) {
      const line = model.getLineContent(position.lineNumber);
      const before = line.slice(0, position.column - 1);
      const after = line.slice(position.column - 1);
      const left = before.match(/[A-Za-z_][A-Za-z0-9_.:]*$/)?.[0] ?? "";
      const right = after.match(/^[A-Za-z0-9_.:]*/)?.[0] ?? "";
      const ref = `${left}${right}`;
      if (!ref) return undefined;
      const base = ref.split(".")[0];
      const tag = tagsRef.find((item) => item.name === base || item.name === ref);
      if (!tag) return undefined;
      const value = valuesRef[ref] ?? valuesRef[base];
      const valueText =
        value === undefined
          ? "not scanned yet"
          : typeof value === "boolean"
            ? value
              ? "TRUE"
              : "FALSE"
            : Number.isInteger(value)
              ? String(value)
              : value.toFixed(2);
      const contents = [
        { value: `**${ref}** · \`${tag.dataType}\`` },
        { value: `Live value: \`${String(valueText)}\`` },
      ];
      if (tag.description) contents.push({ value: tag.description });
      if (tag.unit) contents.push({ value: `Unit: ${tag.unit}` });
      return { contents };
    },
  });
}

export interface StructuredTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  tags: TagDefinition[];
  values?: Record<string, boolean | number>;
  compileErrors?: CompileError[];
  onRun?: () => void;
  height?: string;
  className?: string;
}

export function StructuredTextEditor({
  value,
  onChange,
  tags,
  values,
  compileErrors = [],
  onRun,
  height = "100%",
  className,
}: StructuredTextEditorProps) {
  const editorRef = useRef<MonacoEditor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Parameters<BeforeMount>[0] | null>(null);
  const [mounted, setMounted] = useState(false);
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const update = () => setIsDark(document.documentElement.classList.contains("dark"));
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  const onRunRef = useRef(onRun);

  tagsRef = tags;
  valuesRef = values ?? {};
  onRunRef.current = onRun;

  useEffect(() => {
    const monaco = monacoRef.current;
    const editor = editorRef.current;
    if (!monaco || !editor || !mounted) return;
    const model = editor.getModel();
    if (!model) return;
    monaco.editor.setModelMarkers(
      model,
      "rungly",
      compileErrors.map((error) => ({
        startLineNumber: error.line,
        startColumn: error.column,
        endLineNumber: error.line,
        endColumn: error.column + 2,
        message: error.message,
        severity: 8,
      })),
    );
  }, [compileErrors, mounted]);

  const beforeMount: BeforeMount = (monaco) => {
    registerLanguage(monaco);
    monaco.editor.defineTheme("rungly-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "keyword", foreground: "C4B5FD" },
        { token: "type", foreground: "9EAEE8" },
        { token: "identifier", foreground: "EFEAF5" },
        { token: "function", foreground: "E39AAE" },
        { token: "comment", foreground: "6E6480", fontStyle: "italic" },
        { token: "number", foreground: "D4A7B5" },
        { token: "number.float", foreground: "D4A7B5" },
        { token: "operator", foreground: "B9A4E8" },
        { token: "delimiter", foreground: "8A7F9C" },
      ],
      colors: {
        "editor.background": "#0E0A16",
        "editor.foreground": "#E2DDEA",
        "editorLineNumber.foreground": "#4E4460",
        "editorLineNumber.activeForeground": "#9A90AC",
        "editor.lineHighlightBackground": "#151020",
        "editor.selectionBackground": "#2A2238",
        "editor.inactiveSelectionBackground": "#1E1830",
        "editorCursor.foreground": "#E39AAE",
        "editorIndentGuide.background1": "#1A1424",
        "editorIndentGuide.activeBackground1": "#30283C",
        "editorWidget.background": "#17121F",
        "editorWidget.border": "#3A3048",
        "editorSuggestWidget.background": "#17121F",
        "editorSuggestWidget.selectedBackground": "#2A2238",
        "editorHoverWidget.background": "#17121F",
        "editorHoverWidget.border": "#3A3048",
        "editorGutter.background": "#0E0A16",
        "editorOverviewRuler.border": "#00000000",
        "scrollbarSlider.background": "#3A304866",
        "scrollbarSlider.hoverBackground": "#4C405E88",
      },
    });
    monaco.editor.defineTheme("rungly-light", {
      base: "vs",
      inherit: true,
      rules: [
        { token: "keyword", foreground: "7C60B2" },
        { token: "type", foreground: "6577B3" },
        { token: "identifier", foreground: "1C1B18" },
        { token: "function", foreground: "B45F78" },
        { token: "comment", foreground: "8B877B", fontStyle: "italic" },
        { token: "number", foreground: "A47A8C" },
        { token: "number.float", foreground: "A47A8C" },
        { token: "operator", foreground: "8A72C0" },
        { token: "delimiter", foreground: "8B877B" },
      ],
      colors: {
        "editor.background": "#FFFDF8",
        "editor.foreground": "#1C1B18",
        "editorLineNumber.foreground": "#B7B1A5",
        "editorLineNumber.activeForeground": "#65625A",
        "editor.lineHighlightBackground": "#F5F2EA",
        "editor.selectionBackground": "#EDE7F8",
        "editor.inactiveSelectionBackground": "#F3EFFA",
        "editorCursor.foreground": "#7C60B2",
        "editorIndentGuide.background1": "#E4DFD4",
        "editorIndentGuide.activeBackground1": "#CFC8BA",
        "editorWidget.background": "#FFFDF8",
        "editorWidget.border": "#E4DFD4",
        "editorSuggestWidget.background": "#FFFDF8",
        "editorSuggestWidget.selectedBackground": "#F0EBFA",
        "editorHoverWidget.background": "#FFFDF8",
        "editorHoverWidget.border": "#E4DFD4",
        "editorGutter.background": "#FFFDF8",
        "editorOverviewRuler.border": "#00000000",
        "scrollbarSlider.background": "#CFC8BA66",
        "scrollbarSlider.hoverBackground": "#B7B1A588",
      },
    });
  };

  const onMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setMounted(true);
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      onRunRef.current?.();
    });
    editor.onDidChangeCursorPosition((event) => {
      setCursor({ line: event.position.lineNumber, column: event.position.column });
    });
    editor.focus();
  };

  return (
    <div className={cn("relative flex min-h-0 flex-col bg-panel", className)} style={{ height }}>
      <div className="min-h-0 flex-1">
        <Editor
          height="100%"
          language={LANGUAGE_ID}
          theme={isDark ? "rungly-dark" : "rungly-light"}
          value={value}
          onChange={(next) => onChange(next ?? "")}
          beforeMount={beforeMount}
          onMount={onMount}
          loading={
            <div className="flex h-full items-center justify-center bg-panel">
              <div className="flex items-center gap-2 font-mono text-[10px] text-faint">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                loading editor…
              </div>
            </div>
          }
          options={{
            minimap: { enabled: false },
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 13,
            lineHeight: 22,
            padding: { top: 16, bottom: 16 },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            cursorBlinking: "smooth",
            cursorSmoothCaretAnimation: "on",
            renderLineHighlight: "all",
            automaticLayout: true,
            tabSize: 2,
            insertSpaces: true,
            wordWrap: "off",
            glyphMargin: false,
            folding: false,
            lineNumbersMinChars: 3,
            overviewRulerLanes: 0,
            hideCursorInOverviewRuler: true,
            overviewRulerBorder: false,
            scrollbar: {
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8,
              useShadows: false,
            },
            suggest: { showWords: false, preview: true },
            quickSuggestions: { other: true, comments: false, strings: false },
            fixedOverflowWidgets: true,
          }}
        />
      </div>
      <div className="flex h-7 shrink-0 items-center justify-between border-t border-line bg-surface/70 px-3 font-mono text-[9px] text-faint">
        <div className="flex items-center gap-3">
          <span className="text-accent-bright/80">Allen-Bradley · Structured Text</span>
          <span className="text-faint/60">10 ms scan</span>
        </div>
        <div className="flex items-center gap-3">
          <span>
            Ln {cursor.line}, Col {cursor.column}
          </span>
          <span>{value.split("\n").length} lines</span>
          <span className="hidden items-center gap-1 text-faint/60 sm:flex">⌘↵ run</span>
        </div>
      </div>
    </div>
  );
}
