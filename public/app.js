const messages = document.querySelector("#messages");
const form = document.querySelector("#chatForm");
const messageInput = document.querySelector("#message");
const modeInput = document.querySelector("#mode");
const saveMemoryButton = document.querySelector("#saveMemory");
const memoryNoteInput = document.querySelector("#memoryNote");
const profileSummary = document.querySelector("#profileSummary");
const profileValues = document.querySelector("#profileValues");
const profileInterests = document.querySelector("#profileInterests");
const profileActors = document.querySelector("#profileActors");
const saveProfileButton = document.querySelector("#saveProfile");
const sourceTitle = document.querySelector("#sourceTitle");
const sourceUrl = document.querySelector("#sourceUrl");
const sourceType = document.querySelector("#sourceType");
const sourceContent = document.querySelector("#sourceContent");
const saveSourceButton = document.querySelector("#saveSource");
const sourceFiles = document.querySelector("#sourceFiles");
const importFilesButton = document.querySelector("#importFiles");
const sourceSummary = document.querySelector("#sourceSummary");
const modelDot = document.querySelector("#modelDot");
const modelStatus = document.querySelector("#modelStatus");
const refreshModelButton = document.querySelector("#refreshModel");
const nvidiaModel = document.querySelector("#nvidiaModel");
const modelHint = document.querySelector("#modelHint");
const saveSettingsButton = document.querySelector("#saveSettings");
const sourceUrlImport = document.querySelector("#sourceUrlImport");
const importUrlButton = document.querySelector("#importUrlButton");

let currentProfile = null;
let currentSettings = null;
let modelPresets = [];

function addMessage(role, text, meta = "") {
  const item = document.createElement("article");
  item.className = `message ${role}`;

  if (meta) {
    const metaNode = document.createElement("div");
    metaNode.className = "meta";
    metaNode.textContent = meta;
    item.append(metaNode);
  }

  const body = document.createElement("div");
  body.textContent = text;
  item.append(body);

  messages.append(item);
  messages.scrollTop = messages.scrollHeight;
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json"
    },
    ...options
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json();
}

function splitList(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

async function loadProfile() {
  const profile = await requestJson("/api/profile");

  currentProfile = profile;

  const values = profile.values?.length
    ? profile.values.join(", ")
    : "nesetate";

  const interests = profile.interests?.length
    ? profile.interests.join(", ")
    : "nesetate";

  profileSummary.textContent =
    `Valori: ${values}. Interese: ${interests}.`;

  profileValues.value =
    profile.values?.join(", ") || "";

  profileInterests.value =
    profile.interests?.join(", ") || "";

  profileActors.value =
    profile.watchedActors?.join(", ") || "";
}

async function loadSources() {
  const result = await requestJson("/api/sources");

  const count =
    result.sources?.length ||
    result.items?.length ||
    0;

  sourceSummary.textContent =
    `${count} surse salvate local.`;
}

async function loadModelStatus() {
  const status =
    await requestJson("/api/status");

  const model =
    status.model || status;

  modelDot.classList.toggle(
    "ready",
    Boolean(model.available)
  );

  modelStatus.textContent =
    model.message ||
    `Model activ: ${model.selectedModel}`;
}

async function loadSettings() {
  const settings =
    await requestJson("/api/settings");

  currentSettings = settings;

  modelPresets = [
    {
      id: "qwen/qwen3-next-80b-a3b-instruct",
      label:
        "Qwen3 Next 80B (NVIDIA)",
      use:
        "Cel mai bun pentru analiză politică complexă."
    },
    {
      id: "qwen/qwen3-235b-a22b",
      label:
        "Qwen3 235B (NVIDIA)",
      use:
        "Variantă mai mare pentru reasoning avansat."
    },
    {
      id: "ollama",
      label:
        "Ollama Local",
      use:
        "Rulează local pe hardware propriu."
    },
    {
      id: "local-fallback",
      label:
        "Fallback Local",
      use:
        "Analiză locală fără LLM."
    }
  ];

  nvidiaModel.innerHTML = "";

  for (const preset of modelPresets) {
    const option =
      document.createElement(
        "option"
      );

    option.value =
      preset.id;

    option.textContent =
      preset.label;

    if (
      preset.id ===
      (
        currentSettings
          .preferredProvider ===
        "nvidia"
          ? currentSettings.nvidiaModel
          : currentSettings
              .preferredProvider
      )
    ) {
      option.selected = true;
    }

    nvidiaModel.append(
      option
    );
  }

  updateModelHint();
}

function updateModelHint() {
  const preset =
    modelPresets.find(
      (item) =>
        item.id ===
        nvidiaModel.value
    );

  modelHint.textContent =
    preset
      ? preset.use
      : "Model personalizat.";
}

form.addEventListener(
  "submit",
  async (event) => {
    event.preventDefault();

    const message =
      messageInput.value.trim();

    if (!message) {
      return;
    }

    messageInput.value = "";

    addMessage(
      "user",
      message,
      modeInput.options[
        modeInput.selectedIndex
      ].text
    );

    addMessage(
      "assistant",
      "Lucrez analiza...",
      "Agora"
    );

    const pending =
      messages.lastElementChild;

    try {
      const result =
        await requestJson(
          "/api/chat",
          {
            method: "POST",
            body: JSON.stringify({
              mode:
                modeInput.value,
              message
            })
          }
        );

      pending.querySelector(
        "div:last-child"
      ).textContent =
        result.answer;

      pending.querySelector(
        ".meta"
      ).textContent =
        `Agora / ${result.usedModel}`;

    } catch {
      pending.querySelector(
        "div:last-child"
      ).textContent =
        "Nu am putut procesa mesajul.";
    }
  }
);

saveMemoryButton.addEventListener(
  "click",
  async () => {
    const text =
      memoryNoteInput.value.trim();

    if (!text) {
      return;
    }

    await requestJson(
      "/api/memory/notes",
      {
        method: "POST",
        body: JSON.stringify({
          text
        })
      }
    );

    memoryNoteInput.value = "";

    addMessage(
      "assistant",
      `Memorie salvată: ${text}`,
      "Memory"
    );
  }
);

saveProfileButton.addEventListener(
  "click",
  async () => {
    const nextProfile = {
      ...(currentProfile ??
        {}),
      values: splitList(
        profileValues.value
      ),
      interests:
        splitList(
          profileInterests.value
        ),
      watchedActors:
        splitList(
          profileActors.value
        )
    };

    currentProfile =
      await requestJson(
        "/api/profile",
        {
          method: "POST",
          body: JSON.stringify(
            nextProfile
          )
        }
      );

    await loadProfile();

    addMessage(
      "assistant",
      "Profil actualizat.",
      "Profile"
    );
  }
);

saveSourceButton.addEventListener(
  "click",
  async () => {
    const content =
      sourceContent.value.trim();

    if (!content) {
      return;
    }

    const source =
      await requestJson(
        "/api/import",
        {
          method: "POST",
          body: JSON.stringify({
            title:
              sourceTitle.value.trim(),
            url:
              sourceUrl.value.trim(),
            type:
              sourceType.value,
            content
          })
        }
      );

    sourceTitle.value = "";
    sourceUrl.value = "";
    sourceContent.value =
      "";

    await loadSources();

    addMessage(
      "assistant",
      `Sursă adăugată: ${source.title}`,
      "Sources"
    );
  }
);

// ADAUGĂ acest bloc complet DUPĂ importFilesButton.addEventListener(...)
// și ÎNAINTE de refreshModelButton.addEventListener(...)

importUrlButton.addEventListener(
  "click",
  async () => {
    const url =
      sourceUrlImport.value.trim();

    if (!url) {
      return;
    }

    addMessage(
      "assistant",
      "Import sursă web în curs...",
      "Knowledge"
    );

    try {
      const result =
        await requestJson(
          "/api/import-url",
          {
            method: "POST",
            body: JSON.stringify({
              url
            })
          }
        );

      sourceUrlImport.value =
        "";

      await loadSources();

      addMessage(
        "assistant",
        `Am importat sursa web: ${result.title}`,
        "Knowledge"
      );

    } catch (error) {
      addMessage(
        "assistant",
        "Importul URL a eșuat.",
        "Knowledge"
      );
    }
  }
);
refreshModelButton.addEventListener(
  "click",
  () => {
    loadModelStatus().catch(
      () => {
        modelDot.classList.remove(
          "ready"
        );

        modelStatus.textContent =
          "Nu pot verifica modelul.";
      }
    );
  }
);

nvidiaModel.addEventListener(
  "change",
  updateModelHint
);

saveSettingsButton.addEventListener(
  "click",
  async () => {
    const selected =
      nvidiaModel.value;

    let payload = {
      ...currentSettings
    };

    if (
      selected ===
        "ollama" ||
      selected ===
        "local-fallback"
    ) {
      payload.preferredProvider =
        selected;
    } else {
      payload.preferredProvider =
        "nvidia";

      payload.nvidiaModel =
        selected;
    }

    currentSettings =
      await requestJson(
        "/api/settings",
        {
          method: "POST",
          body: JSON.stringify(
            payload
          )
        }
      );

    addMessage(
      "assistant",
      `Model schimbat: ${selected}`,
      "Model AI"
    );

    await loadModelStatus();
  }
);

addMessage(
  "assistant",
  "Sunt Agora. Da-mi o tema, o dilemă sau o afirmație de verificat.",
  "Cabinet personal de analiză"
);

loadProfile().catch(() => {
  profileSummary.textContent =
    "Profilul nu a putut fi încărcat.";
});

loadSources().catch(() => {
  sourceSummary.textContent =
    "Sursele nu au putut fi încărcate.";
});

loadModelStatus().catch(() => {
  modelDot.classList.remove(
    "ready"
  );

  modelStatus.textContent =
    "Nu pot verifica modelul.";
});

loadSettings().catch(() => {
  modelHint.textContent =
    "Setările modelului nu au putut fi încărcate.";
});