
// ==========================================
// ELEMENTS & INITIAL STATE
// ==========================================

const projectGrid = document.getElementById("projectGrid");
const newsGrid = document.getElementById("newsGrid");
const newsFilters = document.getElementById("newsFilters");

let activeNewsFilter = "All";

// Important: Initialize before calling renderNews()
window.aiNews = [];


// ==========================================
// HTML SAFETY
// ==========================================

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}


// ==========================================
// PROJECTS
// ==========================================

function renderProjects() {
  if (!projectGrid) return;

  const projects = Array.isArray(window.portfolioProjects)
    ? window.portfolioProjects
    : [];

  projectGrid.innerHTML = projects.map(project => {
    const link = project.link || "#";
    const external = link !== "#" && !link.startsWith("#");

    return `
      <article class="project-card">
        <div class="project-visual">
          <span class="project-symbol">
            ${escapeHTML(project.symbol || "")}
          </span>
        </div>

        <div class="project-body">
          <span class="project-type">
            ${escapeHTML(project.type || "")}
          </span>

          <h3>${escapeHTML(project.title || "")}</h3>

          <ul class="project-highlights">
            ${(project.highlights || []).map(point =>
              `<li>${escapeHTML(point)}</li>`
            ).join("")}
          </ul>

          <p class="project-techline">
            ${(project.technologies || []).map(escapeHTML).join(" · ")}
          </p>

          <a class="project-link"
             href="${escapeHTML(link)}"
             ${external ? 'target="_blank" rel="noopener noreferrer"' : ""}>
            ${escapeHTML(project.linkLabel || "View Project")} ↗
          </a>
        </div>
      </article>
    `;
  }).join("");
}


// ==========================================
// AI NEWS
// ==========================================

function renderNews(filter = activeNewsFilter) {
  if (!newsGrid) return;

  activeNewsFilter = filter;

  const allNews = Array.isArray(window.aiNews)
    ? window.aiNews
    : [];

  const items = filter === "All"
    ? allNews
    : allNews.filter(item => item.category === filter);

  if (!items.length) {
    newsGrid.innerHTML = `
      <div class="news-empty">
        <strong>
          ${allNews.length
            ? "No stories in this category yet."
            : "Fetching the latest AI developments…"}
        </strong>
        <span>
          Only stories published in the last 48 hours are shown.
        </span>
      </div>
    `;
    return;
  }

  newsGrid.innerHTML = items.map(item => `
    <article class="news-card">

      <div class="news-meta">
        <span class="news-category">
          ${escapeHTML(item.category || "AI NEWS").toUpperCase()}
        </span>
      </div>

      <h3>${escapeHTML(item.title || "")}</h3>

      ${Array.isArray(item.highlights) && item.highlights.length
        ? `
          <ul class="news-highlights">
            ${item.highlights.map(point =>
              `<li>${escapeHTML(point)}</li>`
            ).join("")}
          </ul>
        `
        : ""
      }

    </article>
  `).join("");
}


// ==========================================
// FETCH LIVE AI NEWS
// ==========================================

async function loadNews() {
  const updated = document.getElementById("newsUpdated");

  if (!newsGrid) return;

  try {
    const response = await fetch("/api/ai-news", {
      headers: {
        Accept: "application/json"
      },
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const payload = await response.json();

    if (!Array.isArray(payload.stories)) {
      throw new Error("Invalid news response");
    }

    window.aiNews = payload.stories;

    if (updated) {
      updated.textContent = "Live · Latest 48 hours";
    }

    renderNews(activeNewsFilter);

  } catch (error) {
    console.error("AI News loading error:", error);

    window.aiNews = [];

    if (updated) {
      updated.textContent = "News feed unavailable";
    }

    newsGrid.innerHTML = `
      <div class="news-empty">
        <strong>
          Live AI news is temporarily unavailable.
        </strong>
        <span>
          Please check again shortly. No sample or outdated headlines are displayed.
        </span>
      </div>
    `;
  }
}


// ==========================================
// NEWS CATEGORY FILTERS
// ==========================================

if (newsFilters) {
  newsFilters.addEventListener("click", event => {
    const button = event.target.closest("button[data-filter]");

    if (!button) return;

    document.querySelectorAll(".filter").forEach(element => {
      element.classList.remove("active");
    });

    button.classList.add("active");

    renderNews(button.dataset.filter);
  });
}


// ==========================================
// MOBILE NAVIGATION
// ==========================================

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


// ==========================================
// INITIALIZE WEBSITE
// ==========================================

renderProjects();
renderNews();
loadNews();


// ==========================================
// AUTOMATIC NEWS REFRESH
// ==========================================

// Refresh every 15 minutes.

setInterval(() => {
  loadNews();
}, 15 * 60 * 1000);


// ==========================================
// LIGHT / DARK THEME
// ==========================================

const themeToggle = document.getElementById("themeToggle");

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const light = document.body.classList.toggle("light-theme");

    themeToggle.textContent = light ? "☾ Dark" : "☼ Light";
  });
}
