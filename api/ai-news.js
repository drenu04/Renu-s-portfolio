
const FEED_URL =
  "https://news.google.com/rss/search?q=(OpenAI+OR+ChatGPT+OR+DeepSeek+OR+Anthropic+OR+Claude+OR+Gemini+OR+Google+DeepMind+OR+Meta+AI+OR+xAI+OR+NVIDIA+AI+OR+AI+agents+OR+robotics)+when%3A2d&hl=en-IN&gl=IN&ceid=IN%3Aen";

function decodeEntities(value = "") {
  const entities = {
    amp: "&",
    nbsp: " ",
    quot: '"',
    apos: "'",
    lt: "<",
    gt: ">"
  };

  let text = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");

  for (let i = 0; i < 3; i++) {
    text = text.replace(
      /&(#x[\da-f]+|#\d+|[a-z]+);/gi,
      (match, code) => {
        if (code[0] === "#") {
          const number = code[1].toLowerCase() === "x"
            ? parseInt(code.slice(2), 16)
            : parseInt(code.slice(1), 10);

          return Number.isFinite(number) && number <= 0x10ffff
            ? String.fromCodePoint(number)
            : match;
        }

        return entities[code.toLowerCase()] ?? match;
      }
    );
  }

  return text;
}

function rawTag(item, name) {
  const match = item.match(
    new RegExp(
      `<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`,
      "i"
    )
  );

  return match ? match[1] : "";
}

function cleanText(value = "") {
  return decodeEntities(value)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractImage(item, description) {
  const candidates = [
    item.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i)?.[1],
    item.match(/<media:content[^>]+url=["']([^"']+)["']/i)?.[1],
    item.match(/<enclosure[^>]+url=["']([^"']+)["']/i)?.[1],
    description.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1]
  ].filter(Boolean);

  const url = candidates[0]
    ? decodeEntities(candidates[0])
    : "";

  return /^https:\/\//i.test(url) ? url : "";
}

function sourceFrom(title) {
  const parts = title.split(/\s[-–|]\s/);

  return parts.length > 1
    ? parts[parts.length - 1].trim()
    : "Google News";
}

function removeSourceSuffix(text, source) {
  let result = text.trim();

  if (source) {
    const escaped = source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    result = result.replace(
      new RegExp(`\\s*[-–|]\\s*${escaped}\\s*$`, "i"),
      ""
    );
  }

  return result.trim();
}

function categoryFor(title, description) {
  const text = `${title} ${description}`.toLowerCase();

  if (/robot|humanoid|autonomous vehicle|drone/.test(text)) {
    return "Robotics";
  }

  if (/research|paper|study|benchmark|scientist|breakthrough/.test(text)) {
    return "Research";
  }

  if (/agent|copilot|automation|workflow/.test(text)) {
    return "AI Agents";
  }

  if (/app|tool|developer|coding|chip|gpu|infrastructure|platform/.test(text)) {
    return "Tools";
  }

  return "Models";
}

// Extract only useful information actually present in the RSS description.
function bulletsFrom(description, title, source) {
  const cleanTitle = title.toLowerCase();

  let text = removeSourceSuffix(description, source);

  const sentences = text
    .split(/(?<=[.!?])\s+|(?:\s*[;]\s*)/)
    .map(sentence => sentence.trim())
    .filter(sentence => sentence.length > 25)
    .filter(sentence => sentence.toLowerCase() !== cleanTitle)
    .filter(sentence => !sentence.toLowerCase().includes("read more"))
    .filter(sentence => !sentence.toLowerCase().includes("click here"));

  const unique = [];

  for (const sentence of sentences) {
    const normalized = sentence.toLowerCase();

    if (unique.some(point => point.toLowerCase() === normalized)) {
      continue;
    }

    unique.push(sentence);

    if (unique.length === 3) break;
  }

  // Do not invent summaries when the RSS description lacks information.
  return unique.length >= 2 ? unique : [];
}

function parseStory(item) {
  const rawTitle = cleanText(rawTag(item, "title"));
  const descriptionRaw = rawTag(item, "description");
  const description = cleanText(descriptionRaw);

  const published = Date.parse(cleanText(rawTag(item, "pubDate")));
  const link = cleanText(rawTag(item, "link"));

  if (!rawTitle || !Number.isFinite(published)) {
    return null;
  }

  const source = sourceFrom(rawTitle);
  const title = removeSourceSuffix(rawTitle, source);

  const highlights = bulletsFrom(description, title, source);

  // Every displayed story must have at least two useful bullet points.
  if (highlights.length < 2) {
    return null;
  }

  return {
    category: categoryFor(title, description),
    title,
    source,
    highlights,
    image: extractImage(item, descriptionRaw),
    publishedAt: new Date(published).toISOString(),
    link
  };
}

export default async function handler(request, response) {
  try {
    const feedResponse = await fetch(FEED_URL, {
      headers: {
        "User-Agent": "RenuPortfolio-AINews/1.0"
      },
      signal: AbortSignal.timeout(12000)
    });

    if (!feedResponse.ok) {
      throw new Error(`News feed returned ${feedResponse.status}`);
    }

    const xml = await feedResponse.text();

    const items = [
      ...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)
    ].map(match => match[1]);

    const now = Date.now();
    const cutoff = now - 48 * 60 * 60 * 1000;

    const seen = new Set();

    const stories = items
      .map(parseStory)
      .filter(Boolean)
      .filter(story => {
        const published = Date.parse(story.publishedAt);

        return published >= cutoff &&
          published <= now + 60 * 60 * 1000;
      })
      .filter(story => {
        const key = story.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, " ")
          .trim();

        if (seen.has(key)) return false;

        seen.add(key);
        return true;
      })
      .sort(
        (a, b) =>
          Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
      )
      .slice(0, 6);

    response.setHeader(
      "Cache-Control",
      "public, s-maxage=900, stale-while-revalidate=300"
    );

    return response.status(200).json({
      updatedAt: new Date().toISOString(),
      windowHours: 48,
      stories
    });

  } catch (error) {
    console.error("AI news feed error:", error);

    response.setHeader("Cache-Control", "no-store");

    return response.status(502).json({
      error: "The live AI news feed is temporarily unavailable."
    });
  }
}
