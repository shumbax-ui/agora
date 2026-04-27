import { importSourceFromUrl } from "./sources.js";

export const autonomousLearningTopics = [
  // GLOBAL POLITICAL STRATEGY
  "political strategy",
  "modern political campaigns",
  "electoral strategy",
  "grassroots mobilization",
  "digital political organizing",
  "political persuasion",
  "campaign communication",
  "public leadership",
  "political rhetoric",
  "crisis governance",

  // GOVERNANCE
  "good governance",
  "public administration",
  "constitutional law",
  "democracy systems",
  "rule of law",
  "anti corruption policy",
  "government reform",
  "local governance",
  "municipal administration",
  "regional development",

  // POLITICAL THEORY
  "social democracy",
  "liberalism",
  "conservatism",
  "progressivism",
  "populism",
  "nationalism",
  "political ideology",
  "party systems",
  "comparative politics",

  // YOUTH / SOCIAL
  "youth political engagement",
  "student political movements",
  "social media politics",
  "tiktok political campaigns",
  "gen z political behavior",
  "volunteer mobilization",

  // GLOBAL CASE STUDIES
  "Obama campaign strategy",
  "Trump campaign strategy",
  "Macron campaign",
  "Zelensky leadership",
  "Milei strategy",
  "European political campaigns",
  "successful local government reforms",

  // ROMANIA
  "Romanian politics",
  "Romanian local government",
  "Romanian political parties",
  "Romanian constitutional system",
  "Romanian election strategy",
  "Romanian civic participation",

  // THINK TANK / POLICY
  "Brookings political reform",
  "RAND governance",
  "European Union governance",
  "public policy innovation",
  "strategic governance",

  // ETHICS
  "political ethics",
  "leadership ethics",
  "public trust governance",
  "anti corruption systems",

  // POWER / PSYCHOLOGY
  "political psychology",
  "mass persuasion",
  "crowd behavior politics",
  "power structures",
  "leadership psychology"
];

export const relatedTopicsMap = {
  "political strategy": [
    "electoral systems",
    "campaign management",
    "grassroots organizing",
    "political consulting",
    "voter behavior"
  ],

  "social democracy": [
    "welfare state",
    "democratic socialism",
    "labor movement",
    "social justice"
  ],

  "liberalism": [
    "classical liberalism",
    "civil liberties",
    "free market"
  ],

  "conservatism": [
    "traditional values",
    "fiscal conservatism",
    "social order"
  ],

  "public leadership": [
    "crisis leadership",
    "ethical leadership",
    "executive leadership"
  ],

  "Romanian politics": [
    "Politics of Romania",
    "Romanian Constitution",
    "Romanian political parties"
  ],

  "local governance": [
    "municipal government",
    "public budgeting",
    "regional development"
  ],

  "youth political engagement": [
    "student activism",
    "digital mobilization",
    "youth leadership"
  ]
};

function generateWikipediaUrl(topic) {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(
    topic.replace(/\s+/g, "_")
  )}`;
}

export async function runAutonomousLearning() {
  const results = [];
  const processedTopics = new Set();

  const allTopics = [
    ...autonomousLearningTopics
  ];

  for (const baseTopic of autonomousLearningTopics) {
    const related =
      relatedTopicsMap[
        baseTopic
      ] || [];

    for (const topic of related) {
      allTopics.push(topic);
    }
  }

  for (const topic of allTopics) {
    if (
      processedTopics.has(
        topic
      )
    ) {
      continue;
    }

    processedTopics.add(
      topic
    );

    const url =
      generateWikipediaUrl(
        topic
      );

    try {
      const imported =
        await importSourceFromUrl(
          url
        );

      results.push({
        topic,
        success: true,
        title:
          imported.title
      });

    } catch (error) {
      results.push({
        topic,
        success: false,
        error:
          error.message
      });
    }
  }

  return results;
}