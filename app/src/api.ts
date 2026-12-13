import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { openPath } from "@tauri-apps/plugin-opener";

export type ChapterFile = {
  path: string;
  text: string;
};

export type ProjectData = {
  title_toml: string;
  chapters: ChapterFile[];
};

export async function chooseProjectDirectory(): Promise<string | null> {
  const selected = await open({ directory: true, multiple: false });
  return typeof selected === "string" ? selected : null;
}

export async function readProject(root: string): Promise<ProjectData> {
  return invoke<ProjectData>("read_project", { root });
}

export async function writeChapter(
  root: string,
  relative: string,
  text: string,
): Promise<void> {
  await invoke("write_chapter", { root, relative, text });
}

export type BuildResult = {
  ok: boolean;
  pdf: string | null;
  log: string;
};

export async function writeTex(root: string, tex: string): Promise<void> {
  await invoke("write_tex", { root, tex });
}

export async function runLualatex(root: string): Promise<BuildResult> {
  return invoke<BuildResult>("run_lualatex", { root });
}

export async function openPdf(path: string): Promise<void> {
  await openPath(path);
}

export async function readNote(root: string, name: string): Promise<string> {
  return invoke<string>("read_note", { root, name });
}

export async function writeNote(
  root: string,
  name: string,
  text: string,
): Promise<void> {
  await invoke("write_note", { root, name, text });
}
