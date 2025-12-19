// src/components/PreviewThumbnail.tsx
// ----------------------------------------------------
// Thumbnail renderer using the unified RevealFrame component.
// ----------------------------------------------------

import RevealFrame from "./RevealFrame";

export default function PreviewThumbnail({
  slideHtml,
  previewDocHtml,
  selected,
  lastFullUpdate,
}: {
  slideHtml: string;
  previewDocHtml: string;
  selected?: boolean;
  lastFullUpdate?: number;
}) {
  const className =
    "w-full aspect-[16/9] pointer-events-none min-w-0 rounded-lg " +
    (selected ? "outline outline-4 outline-emerald-500" : "p-1");

  return (
    <RevealFrame
      html={previewDocHtml}
      slideHtml={slideHtml}
      reloadKey={lastFullUpdate}
      className={className}
    />
  );
}
