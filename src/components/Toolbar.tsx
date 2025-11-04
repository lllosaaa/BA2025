
type Props = {
  mode: 'split'|'editor'|'preview';
  onChangeMode: (m: Props['mode']) => void;
  onLoad?: (code: string) => void;
  getCode?: () => string;
};

export default function Toolbar({ mode, onChangeMode }: Props) {

  
  return (
    <div role="toolbar" aria-label="View modes">
      <button onClick={() => onChangeMode('split')} aria-pressed={mode==='split'}>Split</button>
      <button onClick={() => onChangeMode('editor')} aria-pressed={mode==='editor'}>Editor</button>
      <button onClick={() => onChangeMode('preview')} aria-pressed={mode==='preview'}>Preview</button>
    </div>
  );
}
