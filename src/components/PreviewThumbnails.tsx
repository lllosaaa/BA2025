// src/components/PreviewThumbnails.tsx
// ----------------------------------------------------
// Thumbnail list rendering each slide using PreviewThumbnail.
// ----------------------------------------------------

import {
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  useEffect,
} from "react";
import PreviewThumbnail from "./PreviewThumbnail";
import { buildPreviewHtml } from "../core/htmlBuilder";
import { markdownToSlidesHtml } from "../core/markdownEngine";
import { parseFrontmatter } from "../core/frontmatter";

export type PreviewThumbnailsRef = { scrollToSlide: (i: number) => void };

export default forwardRef<
  PreviewThumbnailsRef,
  { code: string; title?: string; forceReloadKey?: number; theme?: string }
>(function PreviewThumbnails(props, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);

  const clean = useMemo(
    () => parseFrontmatter(props.code).content,
    [props.code]
  );

  const [slidesHtml, setSlidesHtml] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const out = await markdownToSlidesHtml(clean);
      if (!cancelled) setSlidesHtml(out);
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [clean]);

  useImperativeHandle(ref, () => ({
    scrollToSlide(i: number) {
      const el = containerRef.current?.querySelector(`[data-slide="${i}"]`);
      el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    },
  }));

  return (
    <div ref={containerRef} className="thumbs-list">
      {slidesHtml.map((slideHtml, idx) => {
        const previewDocHtml = buildPreviewHtml(slideHtml, {
          title: props.title,
          theme: props.theme,
        });

        const active = idx === selected;

        return (
          <button
            key={idx}
            data-slide={idx}
            className={`thumb-item ${active ? "active" : ""}`}
            onClick={() => setSelected(idx)}
          >
            <span className="slide-number">{idx + 1}</span>

            <div className="thumb-frame">
              <PreviewThumbnail
                slideHtml={slideHtml}
                previewDocHtml={previewDocHtml}
                lastFullUpdate={props.forceReloadKey}
                selected={active}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
});
