
const newsList = document.getElementById("newsList");
const refreshButton = document.getElementById("refreshNews");

const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[ch]);

function cleanText(value) {
  if (!value) return "";

  const element = document.createElement("div");
  element.innerHTML = String(value);

  return (element.textContent || element.innerText || "")
    .replace(/\u00a0|&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatTime(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Recently";

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit"
  });
}

function fallbackVisual(category) {
  const symbols = {
    "Robotics": "◈",
    "Research": "⌬",
    "AI Agents": "✳",
    "Tools": "⌘",
    "Models": "✦"
  };

  const symbol = symbols[category] || "✳";

  return `
    <div class="news-image news-image-fallback">
      <span>${symbol}</span>
      <small>${escapeHTML(category || "AI NEWS")}</small>
    </div>`;
}

function getNewsBullets(story) {
  const candidates = [
    ...(Array.isArray(story.highlights) ? story.highlights : []),
    story.description,
    story.summary,
    story.snippet
  ];

  const title = cleanText(story.title).toLowerCase();
  const source = cleanText(story.source).toLowerCase();

  const bullets = candidates
    .filter(Boolean)
    .map(cleanText)
    .flatMap(text => text.split(/(?<=[.!?])\s+/))
    .map(text => text.replace(/^[•\-–\s]+/, "").trim())
    .filter(text => text.length > 20)
    .filter(text => text.toLowerCase() !== title)
    .filter(text => text.toLowerCase() !== source)
    .filter(text => !text.includes("nbsp"))
    .filter((text, index, array) =>
      array.findIndex(item => item.toLowerCase() === text.toLowerCase()) === index
    );

  return bullets.slice(0, 3);
}

function renderStories(stories) {
  if (!stories.length) {
    newsList.innerHTML = `
      <div class="news-empty">
        <strong>No suitable stories found right now.</strong>
        <span>Try refreshing in a little while.</span>
      </div>`;
    return;
  }

  newsList.innerHTML = stories.map((story, index) => {
    const image = story.image && /^https:\/\//i.test(story.image)
      ? `
        <img
          class="news-image"
          src="${escapeHTML(story.image)}"
          alt=""
          loading="lazy"
          onerror="this.replaceWith(document.createElement('div'));"
        >`
      : fallbackVisual(story.category);

    const bullets = getNewsBullets(story);

    return `
      <article class="news-story ${index === 0 ? "news-story-featured" : ""}">

        ${image}

        <div class="news-story-content">

          <div class="news-story-meta">
            <span>${escapeHTML(story.category || "AI NEWS")}</span>
            <time>${escapeHTML(formatTime(story.publishedAt))}</time>
          </div>

          <h2>${escapeHTML(cleanText(story.title))}</h2>

          ${
            bullets.length
              ? `
                <ul class="news-highlights">
                  ${bullets.map(point => `
                    <li>${escapeHTML(point)}</li>
                  `).join("")}
                </ul>
              `
              : `
                <p class="news-no-summary">
                  Key highlights are not available for this story yet.
                  Read the original report for more details.
                </p>
              `
          }

          <div class="news-story-footer">
            <span>${escapeHTML(story.source || "News source")}</span>

            ${
              story.link
                ? `
                  <a href="${escapeHTML(story.link)}">
                    Read full article ↗
                  </a>
                `
                : ""
            }
          </div>

        </div>
      </article>
    `;
  }).join("");
}

async function loadNews() {
  if (refreshButton) {
    refreshButton.disabled = true;
    refreshButton.textContent = "↻ Updating…";
  }

  try {
    const response = await fetch(
      "/api/ai-news?refresh=" + Date.now(),
      {
        headers: { Accept: "application/json" },
        cache: "no-store"
      }
    );

    if (!response.ok) {
      throw new Error("News request failed");
    }

    const payload = await response.json();

    const stories = Array.isArray(payload.stories)
      ? payload.stories.slice(0, 6)
      : [];

    renderStories(stories);

  } catch (error) {
    console.error("AI News error:", error);

    newsList.innerHTML = `
      <div class="news-empty">
        <strong>Live AI news is temporarily unavailable.</strong>
        <span>Please try refreshing shortly.</span>
      </div>`;
  } finally {
    if (refreshButton) {
      refreshButton.disabled = false;
      refreshButton.textContent = "↻ Refresh news";
    }
  }
}

// Refresh button
if (refreshButton) {
  refreshButton.addEventListener("click", loadNews);
}

// Mobile navigation
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");

if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });

  mainNav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// Dark and light theme
const themeToggle = document.getElementById("themeToggle");

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const light = document.body.classList.toggle("light-theme");

    themeToggle.textContent = light ? "☾ Dark" : "☼ Light";
  });
}

// Initial news load
loadNews();

// Automatically refresh every 15 minutes
setInterval(loadNews, 15 * 60 * 1000);
