// src/components/PreviewThumbnails.tsx
// ----------------------------------------------------
// Thumbnail list rendering each slide using PreviewThumbnail.
// NOW uses project:// protocol (no inlineImages needed)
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

// ----------------------------------------------------
// Same simple splitter as in Preview
// ----------------------------------------------------
function splitSlides(src: string): string[] {
  const norm = src.replace(/\r\n/g, "\n").replace(/\n-{2,}\n/g, "\n---\n");
  return norm
    .split(/\n\s*---+\s*\n/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

export type PreviewThumbnailsRef = { scrollToSlide: (i: number) => void };

export default forwardRef<
  PreviewThumbnailsRef,
  {
    code: string;
    title?: string;
    forceReloadKey?: number;
    theme?: string;
    revealVersion?: string;
    customCss?: string;
    customJs?: string;
  }
>(function PreviewThumbnails(props, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);

  // Raw markdown (without frontmatter)
  const clean = useMemo(
    () => parseFrontmatter(props.code).content,
    [props.code]
  );

  // Step 1: split into raw slide sections
  const [slideList, setSlideList] = useState<string[]>([]);

  useEffect(() => {
    const sections = splitSlides(clean);
    setSlideList(sections);
  }, [clean]);

  // Step 2: convert markdown to raw HTML slides
  const [slidesHtml, setSlidesHtml] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function convert() {
      const htmlArrays = await Promise.all(
        slideList.map((sec) => markdownToSlidesHtml(sec))
      );

      const flat = htmlArrays.map((arr) => arr.join("\n"));

      if (!cancelled) setSlidesHtml(flat);
    }

    if (slideList.length > 0) convert();

    return () => {
      cancelled = true;
    };
  }, [slideList]);

  // Step 3: build final standalone HTML documents
  // (project:// URLs are already inserted in markdownEngine.ts)
  const [thumbDocs, setThumbDocs] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function build() {
      const docs = slidesHtml.map((slideHtml) =>
        buildPreviewHtml(slideHtml, {
          title: props.title,
          theme: props.theme,
          revealVersion: props.revealVersion,
          customCss: props.customCss,
          customJs: props.customJs,
        })
      );

      if (!cancelled) setThumbDocs(docs);
    }

    if (slidesHtml.length > 0) build();

    return () => {
      cancelled = true;
    };
  }, [slidesHtml, props.theme, props.title, props.revealVersion, props.customCss, props.customJs]);

  // Expose scroll API
  useImperativeHandle(ref, () => ({
    scrollToSlide(i: number) {
      const el = containerRef.current?.querySelector(`[data-slide="${i}"]`);
      el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    },
  }));

  // ----------------------------------------------------
  // RENDER
  // ----------------------------------------------------
  return (
    <div ref={containerRef} className="thumbs-list">
      {thumbDocs.map((docHtml, idx) => {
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
                slideHtml={slidesHtml[idx]}
                previewDocHtml={docHtml}
                selected={active}
                lastFullUpdate={props.forceReloadKey}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
});
