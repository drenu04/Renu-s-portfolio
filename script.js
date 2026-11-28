
// Force the AI News navigation to stay in the current browser tab.
const aiNewsNavLink = document.getElementById("aiNewsNavLink");
if (aiNewsNavLink) {
  aiNewsNavLink.removeAttribute("target");
  aiNewsNavLink.addEventListener("click", (event) => {
    event.preventDefault();
    window.location.assign("/ai-news.html");
  });
}

const projectGrid = document.getElementById("projectGrid");

function renderProjects() {
  if (!projectGrid || !Array.isArray(window.portfolioProjects)) return;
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

const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }));
}

renderProjects();
const themeToggle = document.getElementById("themeToggle");
if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const light = document.body.classList.toggle("light-theme");
    themeToggle.textContent = light ? "☾ Dark" : "☼ Light";
  });
}
