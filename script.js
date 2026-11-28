const projectGrid = document.getElementById("projectGrid");
const newsGrid = document.getElementById("newsGrid");
let activeNewsFilter = "All";

function renderProjects() {
  projectGrid.innerHTML = window.portfolioProjects.map((project) => `
    <article class="project-card">
      <div class="project-visual"><span class="project-symbol">${project.symbol}</span></div>
      <div class="project-body">
        <span class="project-type">${project.type}</span>
        <h3>${project.title}</h3>
        <ul class="project-highlights">${project.highlights.map(point => `<li>${point}</li>`).join("")}</ul>
        <p class="project-techline">${project.technologies.join(" · ")}</p>
        <a class="project-link" href="${project.link}" ${(project.link === "#" || project.link.startsWith("#")) ? "" : 'target="_blank" rel="noreferrer"'}>${project.linkLabel} ↗</a>
      </div>
    </article>`).join("");
}

function renderNews(filter = activeNewsFilter) {
  activeNewsFilter = filter;
  const items = filter === "All" ? window.aiNews : window.aiNews.filter(item => item.category === filter);
  if (!items.length) {
    newsGrid.innerHTML = `<div class="news-empty"><strong>${window.aiNews.length ? "No stories in this category yet." : "Fetching the latest AI developments…"}</strong><span>Only stories published in the last 48 hours are shown.</span></div>`;
    return;
  }
  newsGrid.innerHTML = items.map(item => `
    <article class="news-card">
      <div class="news-meta"><span class="news-category">${item.category.toUpperCase()}</span></div>
      <h3>${item.title}</h3>
      ${item.highlights?.length ? `<ul class="news-highlights">${item.highlights.map(point => `<li>${point}</li>`).join("")}</ul>` : ""}
    </article>`).join("");
}

async function loadNews() {
  const updated = document.getElementById("newsUpdated");
  try {
    const response = await fetch("/api/ai-news", { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("Live news request failed");
    const payload = await response.json();
    window.aiNews = Array.isArray(payload.stories) ? payload.stories : [];
    if (updated) updated.textContent = "Live · Latest 48 hours";
    renderNews(activeNewsFilter);
  } catch (error) {
    window.aiNews = [];
    if (updated) updated.textContent = "News feed unavailable";
    newsGrid.innerHTML = `<div class="news-empty"><strong>Live AI news is temporarily unavailable.</strong><span>Please check again shortly. No sample or outdated headlines are displayed.</span></div>`;
  }
}

document.getElementById("newsFilters").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-filter]");
  if (!button) return;
  document.querySelectorAll(".filter").forEach(el => el.classList.remove("active"));
  button.classList.add("active");
  renderNews(button.dataset.filter);
});

const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
menuToggle.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});
mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}));

renderProjects();
renderNews();
loadNews();
// Refresh the live feed periodically while the page remains open.
setInterval(loadNews, 15 * 60 * 1000);

const themeToggle = document.getElementById("themeToggle");
themeToggle.addEventListener("click", () => {
  const light = document.body.classList.toggle("light-theme");
  themeToggle.textContent = light ? "☾ Dark" : "☼ Light";
});
