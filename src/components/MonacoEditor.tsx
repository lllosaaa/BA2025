import { useEffect, useRef } from "react";
import * as monaco from "monaco-editor";

interface MonacoEditorProps {
  value: string;
  onChange: (val: string) => void;
  language?: string;
}

export default function MonacoEditor({ value, onChange, language = "markdown" }: MonacoEditorProps) {
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize Monaco only once
  useEffect(() => {
    if (!containerRef.current) return;

    editorRef.current = monaco.editor.create(containerRef.current, {
      value,
      language,
      theme: "vs-dark",
      automaticLayout: true,
      wordWrap: "on",
      lineNumbers: "on",
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fontSize: 14,
      fontFamily: "Menlo, Monaco, Consolas, 'Courier New', monospace",
      padding: { top: 12, bottom: 12 },
    });

    const model = editorRef.current.getModel();
    const changeSub = editorRef.current.onDidChangeModelContent(() => {
      const newVal = model?.getValue() ?? "";
      onChange(newVal);
    });

    return () => {
      changeSub.dispose();
      editorRef.current?.dispose();
    };
  }, []);

  // Keep Monaco in sync when external value changes (e.g., file load)
  useEffect(() => {
    const editor = editorRef.current;
    if (editor && value !== editor.getValue()) {
      editor.setValue(value);
    }
  }, [value]);

  return <div ref={containerRef} style={{ width: "100%", height: "100%" }} />;
}
