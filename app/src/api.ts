import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";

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
