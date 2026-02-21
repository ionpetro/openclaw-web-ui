const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const OPENCLAW_BASE_URL = process.env.OPENCLAW_BASE_URL || "http://127.0.0.1:18789";
const OPENCLAW_GATEWAY_TOKEN = process.env.OPENCLAW_GATEWAY_TOKEN || "";
const SESSION_PREFIX = process.env.OPENCLAW_SESSION_PREFIX || "webui";

const publicDir = path.join(__dirname, "public");
const indexPath = path.join(publicDir, "index.html");

function sendJson(res, status, payload) {
  const data = Buffer.from(JSON.stringify(payload));
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": data.length,
  });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function newSessionKey() {
  return `agent:main:${SESSION_PREFIX}:${new Date().toISOString()}`;
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
    fs.readFile(indexPath, (err, file) => {
      if (err) {
        sendJson(res, 500, { error: "Failed to load UI" });
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(file);
    });
    return;
  }

  if (req.method === "POST" && req.url === "/api/chat") {
    if (!OPENCLAW_GATEWAY_TOKEN) {
      sendJson(res, 500, { error: "OPENCLAW_GATEWAY_TOKEN is not configured" });
      return;
    }

    try {
      const rawBody = await readBody(req);
      const body = rawBody ? JSON.parse(rawBody) : {};
      const prompt = (body.prompt || "").toString().trim();
      const sessionKey = (body.sessionKey || "").toString().trim() || newSessionKey();

      if (!prompt) {
        sendJson(res, 400, { error: "Missing 'prompt'" });
        return;
      }

      const upstream = await fetch(`${OPENCLAW_BASE_URL}/v1/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENCLAW_GATEWAY_TOKEN}`,
          "Content-Type": "application/json",
          "x-openclaw-session-key": sessionKey,
        },
        body: JSON.stringify({
          model: "openclaw",
          stream: false,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      const upstreamText = await upstream.text();
      let upstreamJson;
      try {
        upstreamJson = JSON.parse(upstreamText);
      } catch {
        upstreamJson = null;
      }

      if (!upstream.ok) {
        sendJson(res, upstream.status, {
          error: "OpenClaw request failed",
          upstreamStatus: upstream.status,
          upstreamBody: upstreamJson || upstreamText,
        });
        return;
      }

      const content =
        upstreamJson &&
        upstreamJson.choices &&
        upstreamJson.choices[0] &&
        upstreamJson.choices[0].message &&
        upstreamJson.choices[0].message.content;

      sendJson(res, 200, {
        sessionKey,
        response: typeof content === "string" ? content : upstreamText,
        raw: upstreamJson || upstreamText,
      });
    } catch (error) {
      sendJson(res, 500, {
        error: "Proxy error",
        message: error instanceof Error ? error.message : String(error),
      });
    }
    return;
  }

  sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, () => {
  console.log(`OpenClaw web UI proxy listening on http://localhost:${PORT}`);
  console.log(`Proxying to ${OPENCLAW_BASE_URL}/v1/chat/completions`);
});
