import { parseChapterFile, parseWorkMeta, renderTex } from "@cranov/core";
import { useEffect, useRef, useState } from "react";
import {
  chooseProjectDirectory,
  openPdf,
  readNote,
  readProject,
  runLualatex,
  writeChapter,
  writeNote,
  writeTex,
} from "./api";
import { MarkupEditor, type MarkupEditorHandle } from "./editor";
import { MaterialsBoard, type LinkedParagraphView } from "./materials-board";
import { emptyMaterials, parseMaterials, type Materials } from "./materials";
import {
  addLink,
  emptyLinks,
  parseLinks,
  removeLink,
  type MaterialLinks,
} from "./links";
import { ReferencePane } from "./reference-pane";
import {
  ensureParagraphIds,
  findParagraphById,
  paragraphIdAt,
  paragraphIndexAt,
} from "./paragraphs";
import { VerticalPreview } from "./preview";

type ChapterBuffer = {
  path: string;
  saved: string;
  draft: string;
};

function chapterLabel(path: string): string {
  const name = path.split("/").at(-1) ?? path;
  return name.replace(/\.md$/, "");
}

export default function App() {
  const editor = useRef<MarkupEditorHandle>(null);
  const [root, setRoot] = useState<string | null>(null);
  const [title, setTitle] = useState("Cranov");
  const [chapters, setChapters] = useState<ChapterBuffer[]>([]);
  const [currentPath, setCurrentPath] = useState<string | null>(null);
  const [cursor, setCursor] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [titleToml, setTitleToml] = useState("");
  const [log, setLog] = useState<string | null>(null);
  const [mode, setMode] = useState<"write" | "notes">("write");
  const [materials, setMaterials] = useState<Materials>(emptyMaterials());
  const [materialsSaved, setMaterialsSaved] = useState(
    JSON.stringify(emptyMaterials()),
  );
  const [links, setLinks] = useState<MaterialLinks>(emptyLinks());
  const [linksSaved, setLinksSaved] = useState(JSON.stringify(emptyLinks()));
  const [notesOpen, setNotesOpen] = useState(true);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(
    null,
  );
  const [pendingJump, setPendingJump] = useState<{
    path: string;
    index: number;
  } | null>(null);

  const current =
    chapters.find((chapter) => chapter.path === currentPath) ?? null;
  const dirty = chapters.some((chapter) => chapter.draft !== chapter.saved);
  const activeIndex =
    current === null ? 0 : paragraphIndexAt(current.draft, cursor);
  const canLinkCurrent = current !== null && current.draft.length > 0;

  async function openProject(): Promise<void> {
    const directory = await chooseProjectDirectory();
    if (directory === null) {
      return;
    }
    try {
      const project = await readProject(directory);
      const next = project.chapters.map((chapter) => ({
        path: chapter.path,
        saved: chapter.text,
        draft: chapter.text,
      }));
      const meta = parseWorkMeta(project.title_toml);
      setRoot(directory);
      setTitle(
        meta.title.length > 0
          ? meta.title
          : (directory.split(/[\\/]/).at(-1) ?? "Cranov"),
      );
      setTitleToml(project.title_toml);
      setChapters(next);
      setCurrentPath(next[0]?.path ?? null);
      setCursor(0);
      setMessage(null);
      setLog(null);
      const note = await readNote(directory, "materials.json");
      const parsed = parseMaterials(note);
      setMaterials(parsed);
      setMaterialsSaved(JSON.stringify(parsed));
      const linkText = await readNote(directory, "links.json");
      const parsedLinks = parseLinks(linkText);
      setLinks(parsedLinks);
      setLinksSaved(JSON.stringify(parsedLinks));
      setPinnedIds([]);
      setSelectedMaterialId(null);
      setNotesOpen(true);
      setMode("write");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "作品を開けませんでした",
      );
    }
  }

  function updateDraft(path: string, draft: string): void {
    setChapters((items) =>
      items.map((item) => (item.path === path ? { ...item, draft } : item)),
    );
  }

  async function saveAll(): Promise<void> {
    if (root === null) {
      return;
    }
    const pending = chapters.filter(
      (chapter) => chapter.draft !== chapter.saved,
    );
    try {
      for (const chapter of pending) {
        await writeChapter(root, chapter.path, chapter.draft);
      }
      setChapters((items) =>
        items.map((item) => ({ ...item, saved: item.draft })),
      );
      setMessage(null);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "保存できませんでした",
      );
    }
  }

  async function addChapter(): Promise<void> {
    if (root === null) {
      return;
    }
    const used = new Set(chapters.map((chapter) => chapter.path));
    let path = "text/01.md";
    for (let number = 1; used.has(path); number += 1) {
      path = `text/${String(number).padStart(2, "0")}.md`;
    }
    const text = "# \n\n";
    try {
      await writeChapter(root, path, text);
      const chapter: ChapterBuffer = { path, saved: text, draft: text };
      setChapters((items) => [...items, chapter]);
      setCurrentPath(path);
      setCursor(0);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "章を追加できませんでした",
      );
    }
  }

  async function buildPdf(): Promise<void> {
    if (root === null) {
      return;
    }
    const work = {
      meta: parseWorkMeta(titleToml),
      files: chapters.map((chapter) => ({
        path: chapter.path,
        document: parseChapterFile(chapter.draft).document,
      })),
    };
    try {
      await writeTex(root, renderTex(work));
      const result = await runLualatex(root);
      if (result.ok && result.pdf !== null) {
        await openPdf(result.pdf);
        setLog(null);
        setMessage(null);
        return;
      }
      setLog(result.log.length > 0 ? result.log : "組版に失敗しました");
    } catch (error) {
      setLog(null);
      setMessage(
        error instanceof Error ? error.message : "組版を開始できませんでした",
      );
    }
  }

  async function saveMaterials(): Promise<void> {
    if (root === null) {
      return;
    }
    try {
      await writeNote(
        root,
        "materials.json",
        `${JSON.stringify(materials, null, 2)}\n`,
      );
      setMaterialsSaved(JSON.stringify(materials));
      await writeNote(
        root,
        "links.json",
        `${JSON.stringify(links, null, 2)}\n`,
      );
      setLinksSaved(JSON.stringify(links));
      setMessage(null);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "資料を保存できませんでした",
      );
    }
  }

  const materialsDirty =
    JSON.stringify(materials) !== materialsSaved ||
    JSON.stringify(links) !== linksSaved;

  function togglePin(id: string): void {
    setPinnedIds((ids) =>
      ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id],
    );
  }

  function ensureCurrentParagraphId(): string | null {
    if (current === null) {
      return null;
    }
    let draft = current.draft;
    let id = paragraphIdAt(draft, activeIndex);
    if (id === null) {
      const withIds = ensureParagraphIds(draft);
      updateDraft(current.path, withIds);
      draft = withIds;
      id = paragraphIdAt(draft, activeIndex);
    }
    return id;
  }

  function linkMaterialToCurrent(materialId: string): void {
    const paragraphId = ensureCurrentParagraphId();
    if (paragraphId === null) {
      setMessage("紐付けられる段落がありません");
      return;
    }
    setLinks((currentLinks) => addLink(currentLinks, paragraphId, materialId));
    setMessage(null);
  }

  function openMaterial(id: string): void {
    setSelectedMaterialId(id);
    setMode("notes");
  }

  function openLinksForParagraph(paragraphId: string): void {
    const materialIds = links.links
      .filter((link) => link.paragraphId === paragraphId)
      .map((link) => link.materialId);
    if (materialIds.length === 0) {
      return;
    }
    setPinnedIds((ids) => [...new Set([...ids, ...materialIds])]);
    setNotesOpen(true);
    const first = materialIds[0];
    if (first !== undefined) {
      setSelectedMaterialId(first);
      setMode("notes");
    }
  }

  function openParagraph(paragraphId: string): void {
    const located = findParagraphById(chapters, paragraphId);
    if (located === null) {
      setMessage(`未解決の段落です (${paragraphId})`);
      return;
    }
    setMessage(null);
    setMode("write");
    setCurrentPath(located.chapterPath);
    setPendingJump({ path: located.chapterPath, index: located.index });
  }

  useEffect(() => {
    if (pendingJump === null || currentPath !== pendingJump.path) {
      return;
    }
    const chapter = chapters.find((item) => item.path === pendingJump.path);
    if (chapter === undefined) {
      setPendingJump(null);
      return;
    }
    editor.current?.showParagraph(chapter.draft, pendingJump.index);
    setPendingJump(null);
  }, [pendingJump, currentPath, chapters]);

  const linkedParagraphs: LinkedParagraphView[] =
    selectedMaterialId === null
      ? []
      : links.links
          .filter((link) => link.materialId === selectedMaterialId)
          .map((link) => {
            const located = findParagraphById(chapters, link.paragraphId);
            if (located === null) {
              return {
                paragraphId: link.paragraphId,
                label: link.paragraphId,
                resolved: false,
              };
            }
            return {
              paragraphId: link.paragraphId,
              label: `${chapterLabel(located.chapterPath)} 段落 ${located.index + 1}`,
              resolved: true,
            };
          });

  return (
    <div className="app">
      <header>
        <strong>{title}</strong>
        <button type="button" onClick={() => void openProject()}>
          作品を開く
        </button>
        <button type="button" onClick={() => void saveAll()} disabled={!dirty}>
          保存
        </button>
        <button
          type="button"
          onClick={() => void buildPdf()}
          disabled={root === null}
        >
          組版
        </button>
        <button
          type="button"
          onClick={() => setMode("write")}
          disabled={root === null}
        >
          執筆
        </button>
        <button
          type="button"
          onClick={() => setMode("notes")}
          disabled={root === null}
        >
          資料
        </button>
        <button
          type="button"
          onClick={() => setNotesOpen((open) => !open)}
          disabled={root === null || mode !== "write"}
        >
          {notesOpen ? "資料ペインを閉じる" : "資料ペイン"}
        </button>
        <button
          type="button"
          onClick={() => void saveMaterials()}
          disabled={!materialsDirty}
        >
          資料を保存
        </button>
        <span className="status">
          {dirty ? "未保存" : current === null ? "" : "保存済み"}
        </span>
        {message !== null ? <span className="error">{message}</span> : null}
      </header>
      {log !== null ? <pre className="log">{log}</pre> : null}
      {root === null ? (
        <p className="empty">作品フォルダを開いてください。</p>
      ) : (
        <div className="workspace">
          <div
            className={[
              "panes",
              mode === "write" ? "" : "hidden",
              notesOpen ? "with-notes" : "",
            ]
              .filter((name) => name !== "")
              .join(" ")}
          >
            <nav>
              {chapters.map((chapter) => (
                <button
                  key={chapter.path}
                  type="button"
                  className={chapter.path === currentPath ? "current" : ""}
                  onClick={() => {
                    setCurrentPath(chapter.path);
                    setCursor(0);
                  }}
                >
                  {chapterLabel(chapter.path)}
                  {chapter.draft !== chapter.saved ? " *" : ""}
                </button>
              ))}
              <button type="button" onClick={() => void addChapter()}>
                章を追加
              </button>
            </nav>
            {current === null ? (
              <p className="empty">text に章ファイルがありません。</p>
            ) : (
              <>
                <MarkupEditor
                  key={current.path}
                  ref={editor}
                  path={current.path}
                  value={current.draft}
                  onChange={(draft) => updateDraft(current.path, draft)}
                  onCursor={setCursor}
                />
                <VerticalPreview
                  source={current.draft}
                  activeIndex={activeIndex}
                  onParagraph={(index) =>
                    editor.current?.showParagraph(current.draft, index)
                  }
                  onOpenLinks={openLinksForParagraph}
                />
              </>
            )}
            {notesOpen ? (
              <ReferencePane
                materials={materials}
                pinnedIds={pinnedIds}
                onTogglePin={togglePin}
                onClose={() => setNotesOpen(false)}
                canLinkCurrent={canLinkCurrent}
                onLinkToCurrent={linkMaterialToCurrent}
                onOpenMaterial={openMaterial}
              />
            ) : null}
          </div>
          {mode === "notes" ? (
            <MaterialsBoard
              materials={materials}
              onChange={setMaterials}
              selectedId={selectedMaterialId}
              onSelect={setSelectedMaterialId}
              linkedParagraphs={linkedParagraphs}
              canLinkCurrent={canLinkCurrent}
              onLinkCurrent={() => {
                if (selectedMaterialId !== null) {
                  linkMaterialToCurrent(selectedMaterialId);
                }
              }}
              onUnlink={(paragraphId) => {
                if (selectedMaterialId !== null) {
                  setLinks((currentLinks) =>
                    removeLink(currentLinks, paragraphId, selectedMaterialId),
                  );
                }
              }}
              onOpenParagraph={openParagraph}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
