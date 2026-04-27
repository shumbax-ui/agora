import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const dataDir = path.resolve("data");

async function readJson(fileName, fallback) {
  try {
    const raw = await readFile(path.join(dataDir, fileName), "utf8");
    return JSON.parse(raw);
  } catch (error) {
    if (error?.code === "ENOENT") {
      return fallback;
    }

    throw error;
  }
}

async function writeJson(fileName, value) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(path.join(dataDir, fileName), JSON.stringify(value, null, 2), "utf8");
}

export async function readProfile() {
  return readJson("profile.json", {
    values: [],
    interests: [],
    watchedActors: [],
    redLines: [
      "nu dezinformare",
      "nu atacuri personale",
      "nu promisiuni fara acoperire",
      "transparenta si responsabilitate"
    ],
    preferredTone: "calm, ferm, documentat"
  });
}

export async function saveProfile(profile) {
  await writeJson("profile.json", profile);
  return profile;
}

export async function readMemory() {
  return readJson("memory.json", {
    notes: [],
    decisions: [],
    people: [],
    projects: [],
    sources: []
  });
}

export async function saveMemory(memory) {
  await writeJson("memory.json", memory);
  return memory;
}

export async function appendMemoryNote(note) {
  const memory = await readMemory();
  memory.notes.unshift({
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    text: note
  });
  memory.notes = memory.notes.slice(0, 500);
  await saveMemory(memory);
  return memory;
}

export async function appendConversation(entry) {
  const history = await readJson("conversations.json", { items: [] });
  history.items.unshift({
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    ...entry
  });
  history.items = history.items.slice(0, 200);
  await writeJson("conversations.json", history);
  return history;
}
