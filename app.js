const TELETEXT_JSON_URL = "https://yle.fi/aihe/yle-ttv/json";
const KOTIMAA_INDEX_PAGE = "102_0001";
const DEFAULT_LIMIT = 8;

function decodeHtmlEntities(input) {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(parseInt(num, 10)));
}

function stripTags(html) {
  return html.replace(/<[^>]*>/g, "");
}

function extractPreText(htmlSnippet) {
  const preMatch = htmlSnippet.match(/<pre[^>]*>([\s\S]*?)<\/pre>/i);
  if (!preMatch) {
    return decodeHtmlEntities(stripTags(htmlSnippet));
  }
  return decodeHtmlEntities(preMatch[1]);
}

function getCleanLines(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function parseKotimaaIndexStories(preText) {
  const lines = getCleanLines(preText);
  const seen = new Set();
  const stories = [];

  for (const line of lines) {
    const match = line.match(/^(\d{3})\s+(.+)$/);
    if (!match) {
      continue;
    }

    const page = Number(match[1]);
    const title = match[2].trim();

    // Kotimaa-juttusivut ovat tyypillisesti 103-129.
    if (page < 103 || page > 129) {
      continue;
    }
    if (seen.has(page)) {
      continue;
    }

    seen.add(page);
    stories.push({
      page,
      indexTitle: title,
      pageKey: `${page}_0001`,
      url: `https://yle.fi/aihe/tekstitv?P=${page}`
    });
  }

  return stories;
}

async function fetchTeletextPage(pageKey) {
  const response = await fetch(`${TELETEXT_JSON_URL}?P=${encodeURIComponent(pageKey)}`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} haettaessa sivua ${pageKey}`);
  }

  const payload = await response.json();
  if (!payload || !Array.isArray(payload.data) || payload.data.length === 0) {
    throw new Error(`Tyhja vastaus sivulle ${pageKey}`);
  }

  return payload.data[0];
}

function extractStoryFields(pageData) {
  const textHtml = pageData?.content?.text ?? "";
  const preText = extractPreText(textHtml);
  const lines = getCleanLines(preText);

  const title = lines[0] ?? "(otsikko puuttuu)";
  const summaryLines = lines.slice(1, 4);

  return {
    title,
    summary: summaryLines.join(" ")
  };
}

async function getLatestKotimaaNews(limit = DEFAULT_LIMIT) {
  const indexPageData = await fetchTeletextPage(KOTIMAA_INDEX_PAGE);
  const indexPreText = extractPreText(indexPageData?.content?.text ?? "");
  const indexStories = parseKotimaaIndexStories(indexPreText).slice(0, limit);

  const details = await Promise.all(
    indexStories.map(async (story) => {
      try {
        const detailPage = await fetchTeletextPage(story.pageKey);
        const fields = extractStoryFields(detailPage);
        return {
          page: story.page,
          title: fields.title || story.indexTitle,
          summary: fields.summary,
          url: story.url
        };
      } catch {
        return {
          page: story.page,
          title: story.indexTitle,
          summary: "Yksityiskohtia ei saatu haettua.",
          url: story.url
        };
      }
    })
  );

  return details;
}

function printNews(newsItems) {
  console.log("Viimeisimmat kotimaan uutiset (Yle Teksti-TV):\n");

  newsItems.forEach((item, index) => {
    console.log(`${index + 1}. [${item.page}] ${item.title}`);
    if (item.summary) {
      console.log(`   ${item.summary}`);
    }
    console.log(`   ${item.url}\n`);
  });
}

async function main() {
  const limitArg = Number(process.argv[2]);
  const limit = Number.isFinite(limitArg) && limitArg > 0 ? Math.min(limitArg, 20) : DEFAULT_LIMIT;

  try {
    const news = await getLatestKotimaaNews(limit);

    if (news.length === 0) {
      console.log("Kotimaan uutisia ei loytynyt juuri nyt Teksti-TV API:sta.");
      process.exit(0);
    }

    printNews(news);
  } catch (error) {
    console.error("Uutisten haku epaonnistui:");
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  getLatestKotimaaNews
};
