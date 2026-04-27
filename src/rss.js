import { addSource } from "./sources.js";

export const rssFeeds = [
  // LOCAL SATU MARE
  {
    name: "Primaria Satu Mare",
    category: "local_government",
    priority: "high",
    url: "https://www.primariasm.ro/feed/"
  },
  {
    name: "Consiliul Judetean Satu Mare",
    category: "local_government",
    priority: "high",
    url: "https://www.cjsm.ro/feed/"
  },
  {
    name: "PortalSM",
    category: "local_media",
    priority: "high",
    url: "https://portalsm.ro/feed/"
  },
  {
    name: "PresaSM",
    category: "local_media",
    priority: "high",
    url: "https://www.presasm.ro/feed/"
  },
  {
    name: "Satu Mare Online",
    category: "local_media",
    priority: "high",
    url: "https://www.satumareonline.ro/index.php?format=feed"
  },

  // NATIONAL MEDIA
  {
    name: "HotNews",
    category: "media",
    priority: "medium",
    url: "https://hotnews.ro/feed"
  },
  {
    name: "G4Media",
    category: "media",
    priority: "medium",
    url: "https://www.g4media.ro/feed"
  },
  {
    name: "Digi24",
    category: "media",
    priority: "medium",
    url: "https://www.digi24.ro/rss"
  },
  {
    name: "Recorder",
    category: "investigation",
    priority: "high",
    url: "https://recorder.ro/feed/"
  },

  // PARTIES
  {
    name: "PSD",
    category: "party",
    priority: "high",
    url: "https://www.psd.ro/feed/"
  },
  {
    name: "PNL",
    category: "party",
    priority: "high",
    url: "https://pnl.ro/feed/"
  },
  {
    name: "USR",
    category: "party",
    priority: "high",
    url: "https://usr.ro/feed/"
  }
];

function stripCdata(text = "") {
  return text
    .replace(/<!\[CDATA\[(.*?)\]\]>/gis, "$1")
    .trim();
}

function decodeXmlEntities(text = "") {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function extractTag(content, tag) {
  const regex = new RegExp(
    `<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`,
    "i"
  );

  const match = content.match(regex);

  if (!match?.[1]) {
    return "";
  }

  return decodeXmlEntities(
    stripCdata(match[1])
  );
}

function parseRssItems(xml) {
  const items =
    xml.match(
      /<item[\s\S]*?<\/item>/gi
    ) || [];

  return items.map((item) => ({
    title: extractTag(item, "title"),
    url: extractTag(item, "link"),
    summary:
      extractTag(item, "description") ||
      extractTag(item, "content:encoded"),
    content:
      extractTag(item, "content:encoded") ||
      extractTag(item, "description")
  }));
}

export async function importSingleFeed(feed) {
  try {
    const response =
      await fetch(feed.url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 Agora RSS Engine"
        }
      });

    if (!response.ok) {
      throw new Error(
        `RSS fetch failed: ${response.status}`
      );
    }

    const xml =
      await response.text();

    const articles =
      parseRssItems(xml);

    const imported = [];

    for (const article of articles.slice(0, 10)) {
      if (
        !article.title ||
        !article.content
      ) {
        continue;
      }

   const relevantKeywords = [
  // POLITICA NATIONALA
  "politic",
  "guvern",
  "parlament",
  "ministru",
  "presedinte",
  "senat",
  "deputat",
  "partid",
  "alegeri",
  "campanie",
  "lege",
  "ordonanta",
  "taxe",
  "buget",
  "administratie",
  "coruptie",
  "investigatie",

  // LOCAL ADMIN
  "primar",
  "viceprimar",
  "consiliu local",
  "consiliul judetean",
  "cj",
  "prefect",
  "primaria",
  "licitatie",
  "proiect local",
  "dezvoltare",
  "fonduri",
  "sedinta",
  "hotarare",
  "urbanism",

  // SATU MARE
  "satu mare",
  "municipiu",
  "judet"
];

      const searchableText =
        `${article.title} ${article.summary} ${article.content}`.toLowerCase();

      const isRelevant =
        relevantKeywords.some(
          (keyword) =>
            searchableText.includes(
              keyword
            )
        );

      if (!isRelevant) {
        continue;
      }

      const source =
        await addSource({
          title: article.title,
          type: "rss",
          category: feed.category,
          priority: feed.priority,
          url: article.url,
          summary: article.summary,
          content: article.content,
          tags: [feed.name]
        });

      imported.push(source);
    }

    return {
      feed: feed.name,
      imported: imported.length
    };

  } catch (error) {
    return {
      feed: feed.name,
      imported: 0,
      error: error.message
    };
  }
}

export async function importAllFeeds() {
  const results = [];

  for (const feed of rssFeeds) {
    const result =
      await importSingleFeed(feed);

    results.push(result);
  }

  return results;
}