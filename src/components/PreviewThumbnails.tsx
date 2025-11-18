// src/components/PreviewThumbnails.tsx
// ----------------------------------------------------
// Thumbnail list rendering each slide with its own iframe.
// Frontmatter is stripped before generating slide HTML.
// ----------------------------------------------------

import {
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import PreviewThumbnail from "./PreviewThumbnail";
import { buildPreviewHtmlForSlide } from "../core/previewHtml";
import { toSlidesHtml } from "../core/markdown";
import { parseFrontmatter } from "../core/frontmatter";

export type PreviewThumbnailsRef = { scrollToSlide: (i: number) => void };

export default forwardRef<
  PreviewThumbnailsRef,
  { code: string; title?: string; forceReloadKey?: number; theme?: string }
>((props, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);

  // remove frontmatter before split
  const clean = useMemo(
    () => parseFrontmatter(props.code).content,
    [props.code]
  );

  const slidesHtml = useMemo(() => toSlidesHtml(clean), [clean]);

  useImperativeHandle(ref, () => ({
    scrollToSlide(i: number) {
      const el = containerRef.current?.querySelector(`[data-slide="${i}"]`);
      el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    },
  }));

  return (
    <div ref={containerRef} className="thumbs-list">
      {slidesHtml.map((slideHtml, idx) => {
        const previewDocHtml = buildPreviewHtmlForSlide(slideHtml, {
          title: props.title,
          theme: props.theme,
        });

        const active = idx === selected;

        return (
          <button
            key={idx}
            data-slide={idx}
            className={`thumb-item ${active ? "active" : ""}`}
            onClick={() => {
              setSelected(idx);
              const el = containerRef.current?.querySelector(
                `[data-slide="${idx}"]`
              );
              el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
            }}
          >
            <span className="slide-number">{idx + 1}</span>

            <div className="thumb-frame">
              <PreviewThumbnail
                slideHtml={slideHtml}
                previewDocHtml={previewDocHtml}
                lastFullUpdate={props.forceReloadKey}
                selected={active}
                theme={props.theme}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
});
