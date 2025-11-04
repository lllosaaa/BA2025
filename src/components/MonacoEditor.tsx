
import * as monaco from 'monaco-editor';
import { useRef, useEffect } from 'react';

type Props = { value: string; onChange: (v: string) => void; language?: string };

export default function MonacoEditor({ value, onChange, language = 'markdown' }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  useEffect(() => {
    if (!host.current) return;
    const editor = monaco.editor.create(host.current, {
      value,
      language,
      theme: 'vs-dark',
      automaticLayout: true,
      minimap: { enabled: false },
      wordWrap: 'on',
    });
    editor.onDidChangeModelContent(() => onChange(editor.getValue()));
    editorRef.current = editor;
    return () => editor.dispose();
  }, []);

  useEffect(() => {
    const e = editorRef.current; if (!e) return;
    if (e.getValue() !== value) e.setValue(value);
  }, [value]);

  return <div ref={host} style={{ height: '100%' }} />;
}
