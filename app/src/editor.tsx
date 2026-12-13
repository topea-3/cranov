import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { paragraphStart } from "./paragraphs";

export type MarkupEditorHandle = {
  showParagraph(source: string, index: number): void;
};

type MarkupEditorProps = {
  path: string;
  value: string;
  onChange(value: string): void;
  onCursor(position: number): void;
};

export const MarkupEditor = forwardRef<MarkupEditorHandle, MarkupEditorProps>(
  function MarkupEditor(props, ref) {
    const host = useRef<HTMLDivElement>(null);
    const viewRef = useRef<EditorView | null>(null);
    const onChange = useRef(props.onChange);
    const onCursor = useRef(props.onCursor);
    onChange.current = props.onChange;
    onCursor.current = props.onCursor;

    useImperativeHandle(ref, () => ({
      showParagraph(source: string, index: number) {
        const view = viewRef.current;
        const start = paragraphStart(source, index);
        if (view === null || start === null) {
          return;
        }
        view.focus();
        view.dispatch({
          selection: { anchor: start },
          scrollIntoView: true,
        });
      },
    }));

    useEffect(() => {
      const parent = host.current;
      if (parent === null) {
        return;
      }
      const view = new EditorView({
        parent,
        state: EditorState.create({
          doc: props.value,
          extensions: [
            basicSetup,
            EditorView.lineWrapping,
            EditorView.theme({
              "&": { height: "100%", fontSize: "16px" },
              ".cm-scroller": {
                fontFamily: '"Yu Gothic", "YuGothic", sans-serif',
              },
              ".cm-content": { padding: "16px" },
            }),
            EditorView.updateListener.of((update) => {
              if (update.docChanged) {
                onChange.current(update.state.doc.toString());
              }
              if (update.docChanged || update.selectionSet) {
                onCursor.current(update.state.selection.main.head);
              }
            }),
          ],
        }),
      });
      viewRef.current = view;
      return () => {
        view.destroy();
        viewRef.current = null;
      };
    }, [props.path]);

    return <div className="editor" ref={host} />;
  },
);
