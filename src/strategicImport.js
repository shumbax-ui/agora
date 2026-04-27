import { strategicSources } from "./strategicSources.js";
import { importSourceFromUrl } from "./sources.js";

export async function importStrategicKnowledge() {
  const results = [];

  for (const source of strategicSources) {
    try {
      const imported =
        await importSourceFromUrl(
          source.url
        );

      results.push({
        topic:
          source.topic,
        category:
          source.category,
        priority:
          source.priority,
        success: true,
        title:
          imported.title
      });

    } catch (error) {
      results.push({
        topic:
          source.topic,
        category:
          source.category,
        priority:
          source.priority,
        success: false,
        error:
          error.message
      });
    }
  }

  return results;
}