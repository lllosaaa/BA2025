import { openMarkdown, saveMarkdown } from '../core/fs';

type Props = {
  mode: 'split'|'editor'|'preview';
  onChangeMode: (m: Props['mode']) => void;
  onLoad?: (code: string) => void;
  getCode?: () => string;
};

export default function Toolbar({ mode, onChangeMode, onLoad, getCode }: Props) {
  async function handleOpen() {
    const res = await openMarkdown();
    if (res && onLoad) onLoad(res.content);
  }
  async function handleSave() {
    if (!getCode) return;
    const code = getCode();
    await saveMarkdown('slides.mdx', code);
  }
  return (
    <div role="toolbar" aria-label="View modes">
      <button onClick={() => onChangeMode('split')} aria-pressed={mode==='split'}>Split</button>
      <button onClick={() => onChangeMode('editor')} aria-pressed={mode==='editor'}>Editor</button>
      <button onClick={() => onChangeMode('preview')} aria-pressed={mode==='preview'}>Preview</button>
      <button onClick={handleOpen}>Apri</button>
      <button onClick={handleSave}>Salva</button>
    </div>
  );
}
