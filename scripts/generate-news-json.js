const fs = require("fs");
const path = require("path");
const { getLatestKotimaaNews } = require("../app");

const LIMIT = 12;

async function main() {
  const items = await getLatestKotimaaNews(LIMIT);
  const payload = {
    fetchedAt: new Date().toISOString(),
    count: items.length,
    items
  };

  const publicPath = path.join(__dirname, "..", "public", "news.json");
  fs.writeFileSync(publicPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  const docsDir = path.join(__dirname, "..", "docs");
  fs.mkdirSync(docsDir, { recursive: true });

  const docsPath = path.join(docsDir, "news.json");
  fs.writeFileSync(docsPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  console.log(`Kirjoitettu: ${publicPath}`);
  console.log(`Kirjoitettu: ${docsPath}`);
}

main().catch((error) => {
  console.error("news.json generointi epaonnistui:", error);
  process.exit(1);
});
