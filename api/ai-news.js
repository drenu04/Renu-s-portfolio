const FEED_URL = "https://news.google.com/rss/search?q=(OpenAI+OR+ChatGPT+OR+DeepSeek+OR+Anthropic+OR+Claude+OR+Gemini+OR+Google+DeepMind+OR+Meta+AI+OR+xAI+OR+NVIDIA+AI+OR+AI+agents+OR+robotics)+when%3A2d&hl=en-IN&gl=IN&ceid=IN%3Aen";

function decodeEntities(value = "") {
  let text = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  const entities = { amp: "&", nbsp: " ", quot: '"', apos: "'", lt: "<", gt: ">" };
  for (let i = 0; i < 3; i++) {
    text = text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, code) => {
      if (code[0] === "#") {
        const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : match;
      }
      return entities[code.toLowerCase()] ?? match;
    });
  }
  return text;
}
function rawTag(item, name) {
  const match = item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"));
  return match ? match[1] : "";
}
function cleanText(value = "") {
  return decodeEntities(value)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ").trim();
}
function extractImage(item, description) {
  const candidates = [
    item.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i)?.[1],
    item.match(/<media:content[^>]+url=["']([^"']+)["']/i)?.[1],
    item.match(/<enclosure[^>]+url=["']([^"']+)["']/i)?.[1],
    description.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1]
  ].filter(Boolean);
  const url = candidates[0] ? decodeEntities(candidates[0]) : "";
  return /^https:\/\//i.test(url) ? url : "";
}
function categoryFor(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  if (/robot|humanoid|autonomous vehicle|drone/.test(text)) return "Robotics";
  if (/research|paper|study|benchmark|scientist|breakthrough/.test(text)) return "Research";
  if (/agent|copilot|automation|workflow/.test(text)) return "AI Agents";
  if (/app|tool|developer|coding|chip|gpu|infrastructure|platform/.test(text)) return "Tools";
  return "Models";
}
function bulletsFrom(description, title) {
  const titleWords = title.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(w => w.length > 3);
  const text = description.replace(/\s*[|–—-]\s*[^|–—-]{2,90}$/, "").trim();
  const sentences = (text.match(/[^.!?]+[.!?]?/g) || []).map(s => s.trim()).filter(s => s.length > 35);
  const unique = [];
  for (const sentence of sentences) {
    const normalized = sentence.toLowerCase();
    if (titleWords.length && titleWords.filter(w => normalized.includes(w)).length > titleWords.length * .8) continue;
    if (!unique.some(x => x.toLowerCase() === normalized)) unique.push(sentence);
    if (unique.length === 3) break;
  }
  return unique;
}
function sourceFrom(title) {
  const parts = title.split(/\s[-–|]\s/);
  return parts.length > 1 ? parts[parts.length - 1].trim() : "Google News";
}

export default async function handler(request, response) {
  try {
    const feedResponse = await fetch(FEED_URL, {
      headers: { "User-Agent": "RenuPortfolio-AINews/1.0" },
      signal: AbortSignal.timeout(12000)
    });
    if (!feedResponse.ok) throw new Error(`News feed returned ${feedResponse.status}`);
    const xml = await feedResponse.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map(match => match[1]);
    const now = Date.now();
    const cutoff = now - 48 * 60 * 60 * 1000;
    const seen = new Set();
    const stories = items.map(item => {
      const rawTitle = cleanText(rawTag(item, "title"));
      const descriptionRaw = rawTag(item, "description");
      const description = cleanText(descriptionRaw);
      const published = Date.parse(cleanText(rawTag(item, "pubDate")));
      const link = cleanText(rawTag(item, "link"));
      if (!rawTitle || !Number.isFinite(published) || published < cutoff || published > now + 60 * 60 * 1000) return null;
      const title = rawTitle.replace(/\s*[|–—-]\s*[^|–—-]{2,90}$/, "").trim();
      const key = title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (!title || seen.has(key)) return null;
      seen.add(key);
      return {
        category: categoryFor(title, description), title,
        source: sourceFrom(rawTitle),
        highlights: bulletsFrom(description, title),
        image: extractImage(item, descriptionRaw),
        publishedAt: new Date(published).toISOString(), link
      };
    }).filter(Boolean).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).slice(0, 6);
    response.setHeader("Cache-Control", "public, s-maxage=900, stale-while-revalidate=300");
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    return response.status(200).json({ updatedAt: new Date().toISOString(), windowHours: 48, stories });
  } catch (error) {
    console.error("AI news feed error:", error);
    response.setHeader("Cache-Control", "no-store");
    return response.status(502).json({ error: "The live AI news feed is temporarily unavailable." });
  }
}
