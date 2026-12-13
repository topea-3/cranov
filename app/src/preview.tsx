import { parseChapterFile, renderPreviewHtml } from "@cranov/core";
import { useEffect, useMemo, useRef } from "react";

type VerticalPreviewProps = {
  source: string;
  activeIndex: number;
  onParagraph(index: number): void;
  onOpenLinks?(paragraphId: string): void;
};

export function VerticalPreview(props: VerticalPreviewProps) {
  const host = useRef<HTMLDivElement>(null);
  const html = useMemo(
    () => renderPreviewHtml(parseChapterFile(props.source).document),
    [props.source],
  );

  useEffect(() => {
    const paragraph = host.current
      ?.querySelectorAll("p")
      .item(props.activeIndex);
    paragraph?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [props.activeIndex, html]);

  return (
    <div
      className="preview"
      ref={host}
      onClick={(event) => {
        const target = event.target;
        if (!(target instanceof Element)) {
          return;
        }
        const paragraph = target.closest("p");
        const root = host.current;
        if (paragraph === null || root === null) {
          return;
        }
        const index = [...root.querySelectorAll("p")].indexOf(paragraph);
        if (index < 0) {
          return;
        }
        props.onParagraph(index);
        const id = paragraph.getAttribute("data-id");
        if (id !== null && props.onOpenLinks !== undefined) {
          props.onOpenLinks(id);
        }
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
