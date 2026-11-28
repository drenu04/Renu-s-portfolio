const newsList = document.getElementById("newsList");
const updatedLabel = document.getElementById("newsUpdated");
const refreshButton = document.getElementById("refreshNews");
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const formatTime = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Recently" : date.toLocaleString("en-IN", { day:"numeric", month:"short", hour:"numeric", minute:"2-digit" });
};
function fallbackVisual(category) {
  const symbol = category === "Robotics" ? "◈" : category === "Research" ? "⌬" : category === "AI Agents" ? "✳" : category === "Tools" ? "⌘" : "✦";
  return `<div class="news-image news-image-fallback"><span>${symbol}</span><small>${escapeHTML(category)}</small></div>`;
}
function renderStories(stories) {
  if (!stories.length) {
    newsList.innerHTML = `<div class="news-empty"><strong>No suitable stories found right now.</strong><span>Try refreshing in a little while. Only recent stories are shown.</span></div>`;
    return;
  }
  newsList.innerHTML = stories.map((story, index) => {
    const image = story.image && /^https:\/\//i.test(story.image)
      ? `<img class="news-image" src="${escapeHTML(story.image)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'news-image news-image-fallback',innerHTML:'<span>✳</span><small>AI NEWS</small>'}))">`
      : fallbackVisual(story.category);
    const bullets = (story.highlights || []).slice(0, 3);
    return `<article class="news-story ${index === 0 ? "news-story-featured" : ""}">
      ${image}
      <div class="news-story-content">
        <div class="news-story-meta"><span>${escapeHTML(story.category || "AI NEWS")}</span><time>${escapeHTML(formatTime(story.publishedAt))}</time></div>
        <h2>${escapeHTML(story.title)}</h2>
        ${bullets.length ? `<ul>${bullets.map(point => `<li>${escapeHTML(point)}</li>`).join("")}</ul>` : `<p class="news-no-summary">Open the original report for the full story and details.</p>`}
        <div class="news-story-footer"><span>${escapeHTML(story.source || "News source")}</span>${story.link ? `<a href="${escapeHTML(story.link)}" target="_blank" rel="noopener noreferrer">Read full article ↗</a>` : ""}</div>
      </div>
    </article>`;
  }).join("");
}
async function loadNews() {
  refreshButton.disabled = true;
  refreshButton.textContent = "↻ Updating…";
  updatedLabel.textContent = "Fetching recent stories…";
  try {
    const response = await fetch("/api/ai-news?refresh=" + Date.now(), { headers: { Accept: "application/json" }, cache: "no-store" });
    if (!response.ok) throw new Error("News request failed");
    const payload = await response.json();
    const stories = Array.isArray(payload.stories) ? payload.stories.slice(0, 6) : [];
    renderStories(stories);
    updatedLabel.textContent = "Updated " + new Date(payload.updatedAt || Date.now()).toLocaleTimeString("en-IN", {hour:"numeric",minute:"2-digit"});
  } catch (error) {
    newsList.innerHTML = `<div class="news-empty"><strong>Live AI news is temporarily unavailable.</strong><span>Please try again shortly. No sample or outdated headlines are displayed.</span></div>`;
    updatedLabel.textContent = "Feed temporarily unavailable";
  } finally {
    refreshButton.disabled = false;
    refreshButton.textContent = "↻ Refresh news";
  }
}
refreshButton.addEventListener("click", loadNews);
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
menuToggle.addEventListener("click", () => { const open = mainNav.classList.toggle("open"); menuToggle.setAttribute("aria-expanded", String(open)); });
mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => mainNav.classList.remove("open")));
document.getElementById("themeToggle").addEventListener("click", () => {
  const light = document.body.classList.toggle("light-theme");
  document.getElementById("themeToggle").textContent = light ? "☾ Dark" : "☼ Light";
});
loadNews();
setInterval(loadNews, 15 * 60 * 1000);
