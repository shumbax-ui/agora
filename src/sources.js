import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const dataDir = path.resolve("data");
const sourcesFile = path.join(dataDir, "sources.json");

async function readSourcesDocument() {
  try {
    const raw = await readFile(sourcesFile, "utf8");
    const parsed = JSON.parse(raw);

    return Array.isArray(parsed.items)
      ? parsed
      : { items: [] };

  } catch (error) {
    if (error?.code === "ENOENT") {
      return { items: [] };
    }

    throw error;
  }
}

async function writeSourcesDocument(document) {
  await mkdir(dataDir, { recursive: true });

  await writeFile(
    sourcesFile,
    JSON.stringify(document, null, 2),
    "utf8"
  );
}

function normalizeText(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function tokenize(text) {
  const ignored = new Set([
    "aceasta",
    "acest",
    "aceste",
    "care",
    "cand",
    "cum",
    "despre",
    "din",
    "este",
    "pentru",
    "prin",
    "sau",
    "sunt",
    "unei",
    "unui"
  ]);

  return normalizeText(text)
    .split(/[^a-z0-9]+/i)
    .filter(
      (word) =>
        word.length >= 3 &&
        !ignored.has(word)
    );
}

function scoreSource(source, queryTokens) {
  const haystack = normalizeText(
    `${source.title} ${source.summary ?? ""} ${source.content}`
  );

  return queryTokens.reduce(
    (score, token) =>
      score + (haystack.includes(token) ? 1 : 0),
    0
  );
}

function excerpt(content, queryTokens) {
  const normalizedContent = normalizeText(content);

  const firstMatch = queryTokens
    .map((token) => normalizedContent.indexOf(token))
    .filter((index) => index >= 0)
    .sort((a, b) => a - b)[0];

  const start = Math.max(
    0,
    (firstMatch ?? 0) - 180
  );

  const end = Math.min(
    content.length,
    start + 520
  );

  return content
    .slice(start, end)
    .trim();
}

function createSourceHash(content) {
  return crypto
    .createHash("sha256")
    .update(content)
    .digest("hex");
}

function detectCategory(url = "") {
  const normalized =
    (url || "").toLowerCase();

  if (
    normalized.includes("gov.ro") ||
    normalized.includes("presidency.ro") ||
    normalized.includes("senat.ro") ||
    normalized.includes("cdep.ro")
  ) {
    return "government";
  }

  if (
    normalized.includes("psd.ro") ||
    normalized.includes("pnl.ro") ||
    normalized.includes("usr.ro") ||
    normalized.includes("aur")
  ) {
    return "party";
  }

  if (
    normalized.includes("primaria") ||
    normalized.includes("cj")
  ) {
    return "local_government";
  }

  if (
    normalized.includes("wikipedia") ||
    normalized.includes("hotnews") ||
    normalized.includes("g4media") ||
    normalized.includes("digi24")
  ) {
    return "media";
  }

  return "general";
}

function detectPriority(category) {
  switch (category) {
    case "government":
    case "party":
    case "local_government":
      return "high";

    case "media":
      return "medium";

    default:
      return "medium";
  }
}

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTitle(html, fallbackUrl) {
  const match = html.match(
    /<title>(.*?)<\/title>/i
  );

  if (match?.[1]) {
    return match[1].trim();
  }

  return fallbackUrl;
}

export async function listSources() {
  const document =
    await readSourcesDocument();

  return document.items;
}

export async function addSource(input) {
  const document =
    await readSourcesDocument();

  const cleanedContent =
    input.content?.trim() || "";

  const contentHash =
    createSourceHash(
      cleanedContent
    );

  const duplicate =
    document.items.find(
      (item) =>
        (input.url &&
          item.url ===
            input.url) ||
        item.sourceHash ===
          contentHash
    );

  if (duplicate) {
    return duplicate;
  }

  const category =
    input.category?.trim() ||
    detectCategory(
      input.url
    );

  const source = {
    id: crypto.randomUUID(),
    createdAt:
      new Date().toISOString(),
    updatedAt:
      new Date().toISOString(),
    title:
      input.title?.trim() ||
      "Sursa fara titlu",
    type:
      input.type?.trim() ||
      "nota",
    category,
    priority:
      input.priority?.trim() ||
      detectPriority(
        category
      ),
    tags:
      Array.isArray(
        input.tags
      )
        ? input.tags
        : [],
    url:
      input.url?.trim() ||
      "",
    summary:
      input.summary?.trim() ||
      "",
    content:
      cleanedContent,
    sourceHash:
      contentHash
  };

  if (!source.content) {
    throw new Error(
      "Source content is required."
    );
  }

  document.items.unshift(
    source
  );

  await writeSourcesDocument(
    {
      items:
        document.items.slice(
          0,
          1000
        )
    }
  );

  return source;
}

export async function importSourceFiles(files) {
  if (!Array.isArray(files)) {
    throw new Error(
      "Files must be an array."
    );
  }

  const imported = [];

  for (const file of files) {
    const name =
      file.name?.trim() ||
      "document-importat.txt";

    const content =
      file.content?.trim() ||
      "";

    if (!content) {
      continue;
    }

    const extension =
      path
        .extname(name)
        .toLowerCase();

    const type =
      extension === ".md"
        ? "markdown"
        : "document";

    imported.push(
      await addSource({
        title:
          file.title?.trim() ||
          name,
        type,
        url:
          file.url ?? "",
        summary:
          file.summary ??
          "",
        content
      })
    );
  }

  return imported;
}

export async function searchSources(
  query,
  limit = 5
) {
  const document =
    await readSourcesDocument();

  const queryTokens =
    tokenize(query);

  if (
    queryTokens.length === 0
  ) {
    return [];
  }

  return document.items
    .map((source) => ({
      source,
      score:
        scoreSource(
          source,
          queryTokens
        )
    }))
    .filter(
      (item) =>
        item.score > 0
    )
    .sort(
      (a, b) =>
        b.score -
        a.score
    )
    .slice(0, limit)
    .map(
      ({
        source,
        score
      }) => ({
        id: source.id,
        title:
          source.title,
        type:
          source.type,
        category:
          source.category,
        priority:
          source.priority,
        url:
          source.url,
        summary:
          source.summary,
        score,
        excerpt:
          excerpt(
            source.content,
            queryTokens
          )
      })
    );
}

export async function importSourceFromUrl(url) {
  if (
    !url ||
    !/^https?:\/\//i.test(
      url
    )
  ) {
    throw new Error(
      "Valid URL is required."
    );
  }

  const response =
    await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 Agora Knowledge Bot"
      }
    });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch URL: ${response.status}`
    );
  }

  const html =
    await response.text();

  const title =
    extractTitle(
      html,
      url
    );

  const content =
    stripHtml(html);

  if (
    !content ||
    content.length < 50
  ) {
    throw new Error(
      "Insufficient readable content extracted."
    );
  }

  return addSource({
    title,
    type: "url-import",
    url,
    summary: `Import automat din ${url}`,
    content
  });
}