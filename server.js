const http = require("http");
const net = require("net");
const fs = require("fs");
const path = require("path");
const { getLatestKotimaaNews } = require("./app");

const START_PORT = Number(process.env.PORT) || 3000;
const MAX_PORT_ATTEMPTS = 15;
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon"
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function serveStaticFile(filePath, res) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === "ENOENT") {
        sendJson(res, 404, { error: "Tiedostoa ei loytynyt" });
        return;
      }
      sendJson(res, 500, { error: "Tiedoston luku epaonnistui" });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  });
}

function normalizeStaticPath(urlPathname) {
  const requested = urlPathname === "/" ? "/index.html" : urlPathname;
  const decoded = decodeURIComponent(requested);
  const normalized = path.normalize(decoded).replace(/^([.][.][/\\])+/, "");
  return path.join(PUBLIC_DIR, normalized);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (url.pathname === "/api/news" && req.method === "GET") {
      const limitParam = Number(url.searchParams.get("limit"));
      const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 20) : 8;

      const items = await getLatestKotimaaNews(limit);
      sendJson(res, 200, {
        fetchedAt: new Date().toISOString(),
        count: items.length,
        items
      });
      return;
    }

    if (req.method === "GET") {
      const filePath = normalizeStaticPath(url.pathname);
      if (!filePath.startsWith(PUBLIC_DIR)) {
        sendJson(res, 403, { error: "Pyynto estetty" });
        return;
      }
      serveStaticFile(filePath, res);
      return;
    }

    sendJson(res, 405, { error: "Metodi ei sallittu" });
  } catch (error) {
    sendJson(res, 500, {
      error: "Palvelinvirhe",
      details: error instanceof Error ? error.message : String(error)
    });
  }
});

function isPortAvailable(port) {
  return new Promise((resolve) => {
    const tester = net
      .createServer()
      .once("error", () => resolve(false))
      .once("listening", () => {
        tester.close(() => resolve(true));
      })
      .listen(port);
  });
}

async function startServer() {
  let selectedPort = null;

  for (let i = 0; i < MAX_PORT_ATTEMPTS; i += 1) {
    const candidatePort = START_PORT + i;
    // Etsitaan ensin vapaa portti, jotta varsinainen palvelin kuuntelee vain kerran.
    // Talla valtytaan EADDRINUSE-ketjuilta ja sekavilta lokiviesteilta.
    //
    // eslint-disable-next-line no-await-in-loop
    const available = await isPortAvailable(candidatePort);
    if (available) {
      selectedPort = candidatePort;
      break;
    }
    console.warn(`Portti ${candidatePort} varattu.`);
  }

  if (selectedPort === null) {
    console.error(`Portit ${START_PORT}-${START_PORT + MAX_PORT_ATTEMPTS - 1} ovat varattuja.`);
    process.exit(1);
  }

  server.once("error", (error) => {
    console.error("Palvelin ei voinut kaynnistya:", error);
    process.exit(1);
  });

  server.listen(selectedPort, () => {
    if (selectedPort !== START_PORT) {
      console.log(`Portti ${START_PORT} oli varattu, kaytossa portti ${selectedPort}.`);
    }
    console.log(`Palvelin kaynnissa: http://localhost:${selectedPort}`);
  });
}

startServer();
