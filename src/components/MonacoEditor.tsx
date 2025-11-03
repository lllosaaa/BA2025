import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import * as monaco from "monaco-editor";

export interface MonacoEditorRef {
  insertSnippet: (text: string) => void;
}

interface MonacoEditorProps {
  value: string;
  onChange: (val: string) => void;
  language?: string;
}

const MonacoEditor = forwardRef<MonacoEditorRef, MonacoEditorProps>(
  ({ value, onChange, language = "markdown" }, ref) => {
    const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (!containerRef.current) return;

      const editor = monaco.editor.create(containerRef.current, {
        value,
        language,
        theme: "vs-dark",
        automaticLayout: true,
        wordWrap: "on",
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        fontSize: 14,
        fontFamily: "Menlo, Monaco, Consolas, 'Courier New', monospace",
        padding: { top: 12, bottom: 12 },
      });

      editorRef.current = editor;

      const model = editor.getModel();
      const sub = editor.onDidChangeModelContent(() => {
        const val = model?.getValue() ?? "";
        onChange(val);
      });

      setTimeout(() => editor.layout(), 50);

      return () => {
        sub.dispose();
        editor.dispose();
      };
    }, []);

    // 🔹 funzione per inserire snippet
    useImperativeHandle(ref, () => ({
      insertSnippet(text: string) {
        const editor = editorRef.current;
        if (!editor) return;
        const pos = editor.getPosition();
        if (!pos) return;

        editor.executeEdits("snippet", [
          {
            range: new monaco.Range(
              pos.lineNumber,
              pos.column,
              pos.lineNumber,
              pos.column
            ),
            text,
          },
        ]);
        editor.focus();
      },
    }));

    return (
      <div
        ref={containerRef}
        style={{ width: "100%", height: "100%", display: "flex", flex: 1 }}
      />
    );
  }
);

export default MonacoEditor;
