import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const dataDir = path.resolve("data");
const settingsFile = path.join(dataDir, "settings.json");

const defaultSettings = {
  defaultMode: "briefing",

  // Provider principal selectat manual:
  // "nvidia" | "ollama" | "local-fallback"
  preferredProvider: process.env.NVIDIA_API_KEY
    ? "nvidia"
    : "ollama",

  // Model NVIDIA selectabil
  nvidiaModel:
    process.env.NVIDIA_MODEL ||
    "qwen/qwen3-next-80b-a3b-instruct",

  // Model Ollama selectabil
  ollamaModel:
    process.env.OLLAMA_MODEL ||
    "auto",

  // Modele disponibile în UI
  availableProviders: [
    "nvidia",
    "ollama",
    "local-fallback"
  ],

  autoSaveMemory: true,
  responseStyle: "strategic",
  enableSourceSearch: true
};

async function ensureDataDir() {
  await mkdir(dataDir, { recursive: true });
}

async function writeSettings(settings) {
  await ensureDataDir();

  await writeFile(
    settingsFile,
    JSON.stringify(settings, null, 2),
    "utf8"
  );
}

export async function readSettings() {
  try {
    const raw = await readFile(
      settingsFile,
      "utf8"
    );

    const parsed = JSON.parse(raw);

    return {
      ...defaultSettings,
      ...parsed
    };

  } catch (error) {
    if (error?.code === "ENOENT") {
      await writeSettings(defaultSettings);
      return defaultSettings;
    }

    throw error;
  }
}

export async function updateSettings(
  updates = {}
) {
  const current =
    await readSettings();

  const next = {
    ...current,
    ...updates
  };

  await writeSettings(next);

  return next;
}