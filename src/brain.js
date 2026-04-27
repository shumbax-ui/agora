import { modes, persona } from "./persona.js";
import { searchSources } from "./sources.js";
import {
  appendConversation,
  appendMemoryNote,
  readMemory,
  readProfile
} from "./storage.js";
import { loadLocalEnv } from "./env.js";
import { readSettings } from "./settings.js";

loadLocalEnv();

const ollamaUrl =
  process.env.OLLAMA_URL ??
  "http://localhost:11434/api/chat";

const ollamaBaseUrl =
  ollamaUrl.replace(
    /\/api\/chat$/,
    ""
  );

const configuredOllamaModel =
  process.env.OLLAMA_MODEL ?? "";

const nvidiaApiKey =
  process.env.NVIDIA_API_KEY ?? "";

const nvidiaBaseUrl =
  process.env.NVIDIA_BASE_URL ??
  "https://integrate.api.nvidia.com/v1";

const preferredModels = [
  configuredOllamaModel,
  "qwen2.5:7b",
  "tinyllama:latest",
  "phi3:mini",
  "phi3:latest",
  "mistral:latest",
  "llama3:latest",
  "llama3.1:8b"
].filter(Boolean);

function compactJson(value) {
  return JSON.stringify(
    value,
    null,
    2
  );
}

function buildSystemPrompt({
  mode,
  profile,
  memory,
  sources
}) {
  const selectedMode =
    modes[mode] ??
    modes.briefing;

  return `${persona.systemPrompt}

Mod curent: ${selectedMode.label}
Instructiune mod: ${selectedMode.instruction}

Profil utilizator:
${compactJson(profile)}

Memorie:
${compactJson(memory)}

Surse locale:
${compactJson(sources)}

Format:
1. Raspuns scurt
2. Ce stim
3. Interpretare prudenta
4. Riscuri morale si democratice
5. Contraargumente serioase
6. Ce trebuie verificat
7. Surse folosite
8. Intrebari bune
9. Recomandare practica`;
}

async function fetchInstalledOllamaModels(
  signal
) {
  const response =
    await fetch(
      `${ollamaBaseUrl}/api/tags`,
      { signal }
    );

  if (!response.ok) {
    throw new Error(
      `Ollama tags returned ${response.status}`
    );
  }

  const data =
    await response.json();

  return Array.isArray(
    data.models
  )
    ? data.models.map(
        (model) => model.name
      )
    : [];
}

async function resolveOllamaModel(
  settings
) {
  const controller =
    new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    1500
  );

  try {
    const installedModels =
      await fetchInstalledOllamaModels(
        controller.signal
      );

    if (
      settings.ollamaModel &&
      settings.ollamaModel !==
        "auto" &&
      installedModels.includes(
        settings.ollamaModel
      )
    ) {
      return settings.ollamaModel;
    }

    return (
      preferredModels.find(
        (model) =>
          installedModels.includes(
            model
          )
      ) ||
      installedModels[0] ||
      ""
    );

  } catch {
    return "";

  } finally {
    clearTimeout(timeout);
  }
}

async function askOllama({
  mode,
  message,
  profile,
  memory,
  sources,
  settings
}) {
  const model =
    await resolveOllamaModel(
      settings
    );

  if (!model) {
    throw new Error(
      "No Ollama model available."
    );
  }

  const response =
    await fetch(ollamaUrl, {
      method: "POST",
      headers: {
        "Content-Type":
          "application/json"
      },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          {
            role: "system",
            content:
              buildSystemPrompt({
                mode,
                profile,
                memory,
                sources
              })
          },
          {
            role: "user",
            content: message
          }
        ]
      })
    });

  if (!response.ok) {
    throw new Error(
      `Ollama returned ${response.status}`
    );
  }

  const data =
    await response.json();

  return {
    model,
    content:
      data?.message?.content
  };
}

async function askNvidia({
  mode,
  message,
  profile,
  memory,
  sources,
  settings
}) {
  if (!nvidiaApiKey) {
    throw new Error(
      "NVIDIA_API_KEY missing."
    );
  }

  const response =
    await fetch(
      `${nvidiaBaseUrl}/chat/completions`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${nvidiaApiKey}`,
          "Content-Type":
            "application/json"
        },
        body: JSON.stringify({
          model:
            settings.nvidiaModel,
          temperature: 0.2,
          max_tokens: 1800,
          stream: false,
          messages: [
            {
              role: "system",
              content:
                buildSystemPrompt({
                  mode,
                  profile,
                  memory,
                  sources
                })
            },
            {
              role: "user",
              content: message
            }
          ]
        })
      }
    );

  if (!response.ok) {
    const body =
      await response.text();

    throw new Error(
      `NVIDIA returned ${response.status}: ${body.slice(
        0,
        300
      )}`
    );
  }

  const data =
    await response.json();

  return {
    model:
      settings.nvidiaModel,
    content:
      data?.choices?.[0]
        ?.message?.content ??
      ""
  };
}

export async function getModelStatus() {
  const settings =
    await readSettings();

  // NVIDIA
  if (
    settings.preferredProvider ===
      "nvidia" &&
    nvidiaApiKey
  ) {
    return {
      provider: "nvidia",
      available: true,
      configuredModel:
        settings.nvidiaModel,
      selectedModel:
        settings.nvidiaModel,
      installedModels: [
        settings.nvidiaModel
      ],
      message: `Model activ: NVIDIA ${settings.nvidiaModel}`
    };
  }

  // OLLAMA
  if (
    settings.preferredProvider ===
    "ollama"
  ) {
    const controller =
      new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      1500
    );

    try {
      const models =
        await fetchInstalledOllamaModels(
          controller.signal
        );

      const selectedModel =
        await resolveOllamaModel(
          settings
        );

      return {
        provider: "ollama",
        available:
          Boolean(
            selectedModel
          ),
        configuredModel:
          settings.ollamaModel,
        selectedModel,
        installedModels:
          models,
        message:
          selectedModel
            ? `Model activ: Ollama ${selectedModel}`
            : "Ollama disponibil, dar fără model."
      };

    } catch {
      return {
        provider:
          "local-fallback",
        available: false,
        configuredModel:
          settings.ollamaModel,
        selectedModel: "",
        installedModels:
          [],
        message:
          "Ollama indisponibil. Fallback local activ."
      };

    } finally {
      clearTimeout(timeout);
    }
  }

  // FALLBACK
  return {
    provider:
      "local-fallback",
    available: true,
    configuredModel:
      "local-fallback",
    selectedModel:
      "local-fallback",
    installedModels: [],
    message:
      "Fallback local activ."
  };
}

function fallbackAnswer({
  mode,
  message,
  profile,
  memory,
  sources
}) {
  const selectedMode =
    modes[mode] ??
    modes.briefing;

  return `Sunt in modul ${selectedMode.label}.

Tema: "${message}"

Folosesc fallback local.

Profil:
${profile.values.join(", ")}

Memorie:
${memory.notes
  .slice(0, 3)
  .map(
    (n) => `- ${n.text}`
  )
  .join("\n")}

Surse:
${sources
  .map(
    (s) =>
      `- ${s.title}: ${s.excerpt}`
  )
  .join("\n")}

Recomandare:
Clarifica contextul pentru analiza aprofundata.`;
}

function shouldSaveMemory(
  message
) {
  return /\b(tine minte|salveaza|retine|noteaza in memorie)\b/i.test(
    message
  );
}

export async function chatWithBrain({
  mode = "briefing",
  message
}) {
  const settings =
    await readSettings();

  const profile =
    await readProfile();

  const memory =
    await readMemory();

  const sources =
    await searchSources(
      message
    );

  let answer;
  let usedModel =
    "local-fallback";

  try {
    if (
      settings.preferredProvider ===
        "nvidia" &&
      nvidiaApiKey
    ) {
      const result =
        await askNvidia({
          mode,
          message,
          profile,
          memory,
          sources,
          settings
        });

      answer =
        result.content;

      usedModel = `nvidia:${result.model}`;

    } else if (
      settings.preferredProvider ===
      "ollama"
    ) {
      const result =
        await askOllama({
          mode,
          message,
          profile,
          memory,
          sources,
          settings
        });

      answer =
        result.content;

      usedModel = `ollama:${result.model}`;

    } else {
      throw new Error(
        "Fallback forced."
      );
    }

  } catch {
    try {
      const result =
        await askOllama({
          mode,
          message,
          profile,
          memory,
          sources,
          settings
        });

      answer =
        result.content;

      usedModel = `ollama:${result.model}`;

    } catch {
      answer =
        fallbackAnswer({
          mode,
          message,
          profile,
          memory,
          sources
        });
    }
  }

  if (
    shouldSaveMemory(
      message
    ) &&
    settings.autoSaveMemory
  ) {
    await appendMemoryNote(
      message
    );
  }

  await appendConversation({
    mode,
    message,
    answer,
    usedModel,
    sources
  });

  return {
    mode,
    usedModel,
    sources,
    answer
  };
}