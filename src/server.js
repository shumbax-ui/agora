import http from "http";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { importStrategicKnowledge } from "./strategicImport.js";
import { runAutonomousLearning } from "./autoLearn.js";

import { importAllFeeds } from "./rss.js";
import {
  chatWithBrain,
  getModelStatus
} from "./brain.js";

import {
  addSource,
  importSourceFiles,
  importSourceFromUrl,
  listSources
} from "./sources.js";

import {
  readMemory,
  readProfile,
  appendMemoryNote
} from "./storage.js";

import {
  readSettings,
  updateSettings
} from "./settings.js";

import {
  startTelegramBridge
} from "./telegram.js";

const __filename =
  fileURLToPath(
    import.meta.url
  );

const __dirname =
  path.dirname(
    __filename
  );

const publicDir =
  path.join(
    __dirname,
    "..",
    "public"
  );

function sendJson(
  res,
  statusCode,
  payload
) {
  res.writeHead(
    statusCode,
    {
      "Content-Type":
        "application/json",
      "Access-Control-Allow-Origin":
        "*"
    }
  );

  res.end(
    JSON.stringify(
      payload
    )
  );
}

async function parseRequestBody(
  req
) {
  return new Promise(
    (
      resolve,
      reject
    ) => {
      let body = "";

      req.on(
        "data",
        (
          chunk
        ) => {
          body +=
            chunk;
        }
      );

      req.on(
        "end",
        () => {
          try {
            resolve(
              body
                ? JSON.parse(
                    body
                  )
                : {}
            );
          } catch (
            error
          ) {
            reject(
              error
            );
          }
        }
      );

      req.on(
        "error",
        reject
      );
    }
  );
}

async function serveStaticFile(
  req,
  res
) {
  const filePath =
    req.url ===
    "/"
      ? path.join(
          publicDir,
          "index.html"
        )
      : path.join(
          publicDir,
          req.url
        );

  try {
    const data =
      await fs.readFile(
        filePath
      );

    const ext =
      path.extname(
        filePath
      );

    const contentTypes =
      {
        ".html":
          "text/html",
        ".js":
          "application/javascript",
        ".css":
          "text/css"
      };

    res.writeHead(
      200,
      {
        "Content-Type":
          contentTypes[
            ext
          ] ||
          "text/plain"
      }
    );

    res.end(
      data
    );

  } catch {
    res.writeHead(
      404
    );

    res.end(
      "Not found"
    );
  }
}

const server =
  http.createServer(
    async (
      req,
      res
    ) => {
      try {

        // CORS
        if (
          req.method ===
          "OPTIONS"
        ) {
          res.writeHead(
            204,
            {
              "Access-Control-Allow-Origin":
                "*",
              "Access-Control-Allow-Methods":
                "GET, POST, OPTIONS",
              "Access-Control-Allow-Headers":
                "Content-Type"
            }
          );

          return res.end();
        }

        // URL IMPORT
        if (
          req.method ===
            "POST" &&
          req.url ===
            "/api/import-url"
        ) {
          const {
            url
          } =
            await parseRequestBody(
              req
            );

          if (
            !url
          ) {
            return sendJson(
              res,
              400,
              {
                error:
                  "URL is required."
              }
            );
          }

          const result =
            await importSourceFromUrl(
              url
            );

          return sendJson(
            res,
            200,
            result
          );
        }

        // MODEL STATUS
        if (
          req.method ===
            "GET" &&
          req.url ===
            "/api/status"
        ) {
          const model =
            await getModelStatus();

          return sendJson(
            res,
            200,
            {
              model
            }
          );
        }

        // MEMORY GET
        if (
          req.method ===
            "GET" &&
          req.url ===
            "/api/memory"
        ) {
          const memory =
            await readMemory();

          return sendJson(
            res,
            200,
            memory
          );
        }

        // MEMORY NOTE SAVE
        if (
          req.method ===
            "POST" &&
          req.url ===
            "/api/memory/notes"
        ) {
          const {
            text
          } =
            await parseRequestBody(
              req
            );

          if (
            !text
          ) {
            return sendJson(
              res,
              400,
              {
                error:
                  "Text is required."
              }
            );
          }

          await appendMemoryNote(
            text
          );

          return sendJson(
            res,
            200,
            {
              success: true,
              text
            }
          );
        }

        // PROFILE GET
        if (
          req.method ===
            "GET" &&
          req.url ===
            "/api/profile"
        ) {
          const profile =
            await readProfile();

          return sendJson(
            res,
            200,
            profile
          );
        }

        // SETTINGS GET
        if (
          req.method ===
            "GET" &&
          req.url ===
            "/api/settings"
        ) {
          const settings =
            await readSettings();

          return sendJson(
            res,
            200,
            settings
          );
        }

        // SETTINGS UPDATE
        if (
          req.method ===
            "POST" &&
          req.url ===
            "/api/settings"
        ) {
          const updates =
            await parseRequestBody(
              req
            );

          const settings =
            await updateSettings(
              updates
            );

          return sendJson(
            res,
            200,
            settings
          );
        }

        // RSS IMPORT
        if (
          req.method ===
            "POST" &&
          req.url ===
            "/api/rss/import"
        ) {
          const results =
            await importAllFeeds();

          return sendJson(
            res,
            200,
            {
              success: true,
              results
            }
          );
        }

        // CHAT
        if (
          req.method ===
            "POST" &&
          req.url ===
            "/api/chat"
        ) {
          const {
            message,
            mode
          } =
            await parseRequestBody(
              req
            );

          if (
            !message
          ) {
            return sendJson(
              res,
              400,
              {
                error:
                  "Message is required."
              }
            );
          }

          const response =
            await chatWithBrain(
              {
                mode,
                message
              }
            );

          return sendJson(
            res,
            200,
            response
          );
        }

        // SINGLE SOURCE IMPORT
        if (
          req.method ===
            "POST" &&
          req.url ===
            "/api/import"
        ) {
          const {
            title,
            content,
            url,
            summary,
            type
          } =
            await parseRequestBody(
              req
            );

          if (
            !content
          ) {
            return sendJson(
              res,
              400,
              {
                error:
                  "Content is required."
              }
            );
          }

          const result =
            await addSource(
              {
                title,
                content,
                url,
                summary,
                type
              }
            );

          return sendJson(
            res,
            200,
            result
          );
        }

        // BULK FILE IMPORT
        if (
          req.method ===
            "POST" &&
          req.url ===
            "/api/import-files"
        ) {
          const {
            files
          } =
            await parseRequestBody(
              req
            );

          const imported =
            await importSourceFiles(
              files ||
                []
            );

          return sendJson(
            res,
            200,
            {
              imported
            }
          );
        }

        // SOURCES LIST
        if (
          req.method ===
            "GET" &&
          req.url ===
            "/api/sources"
        ) {
          const sources =
            await listSources();

          return sendJson(
            res,
            200,
            {
              sources
            }
          );
        }
        // STRATEGIC KNOWLEDGE IMPORT
if (
  req.method === "POST" &&
  req.url === "/api/strategic/import"
) {
  const results =
    await importStrategicKnowledge();

  return sendJson(
    res,
    200,
    {
      success: true,
      results
    }
  );
}
        // STATIC FILES
// AUTONOMOUS LEARNING ENGINE
if (
  req.method === "POST" &&
  req.url === "/api/autolearn"
) {
  const results =
    await runAutonomousLearning();

  return sendJson(
    res,
    200,
    {
      success: true,
      results
    }
  );
}
        return serveStaticFile(
          req,
          res
        );

      } catch (
        error
      ) {
        console.error(
          "[Server Error]",
          error
        );

        return sendJson(
          res,
          500,
          {
            error:
              "Internal server error."
          }
        );
      }
    }
  );

const PORT =
  process.env
    .PORT ||
  4187;

server.listen(
  PORT,
  () => {
    console.log(
      `🧠 Political Second Brain running at http://localhost:${PORT}`
    );

    startTelegramBridge();

    // AUTONOMOUS LEARNING SCHEDULER
    setInterval(
      async () => {
        try {
          console.log(
            "🧠 Autonomous learning cycle started..."
          );

          await runAutonomousLearning();

          console.log(
            "✅ Autonomous learning cycle completed."
          );

        } catch (error) {
          console.error(
            "❌ Autonomous learning failed:",
            error.message
          );
        }
      },
      1000 * 60 * 60 * 24 // la 24h
    );
  }
);