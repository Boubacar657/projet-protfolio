async function loadPortfolio() {
  const grid = document.getElementById("project-grid");

  try {
    const response = await fetch("data.json");
    if (!response.ok) throw new Error("Impossible de charger data.json");
    const data = await response.json();

    document.title = `${data.profile.name} | Portfolio`;
    document.getElementById("intro").textContent = data.profile.intro;
    document.getElementById("about-description").textContent = data.profile.about;
    document.getElementById("contact-text").textContent = data.profile.contactText;
    document.getElementById("email-link").href = `mailto:${data.profile.email}`;
    document.getElementById("project-count").textContent = String(data.projects.length).padStart(2, "0");
    document.getElementById("skill-count").textContent = String(data.skills.length).padStart(2, "0");

    const tags = document.getElementById("skill-tags");
    tags.innerHTML = data.skills.map(skill => `<span>${escapeHTML(skill.name)}</span>`).join("");

    const skillsList = document.getElementById("skills-list");
    skillsList.innerHTML = data.skills.map(skill => `
      <div class="skill-row">
        <span>${escapeHTML(skill.name)}</span><span>${Number(skill.level)}%</span>
        <div class="skill-bar"><i style="width:${Math.max(0, Math.min(100, Number(skill.level)))}%"></i></div>
      </div>
    `).join("");

    grid.innerHTML = data.projects.map(project => `
      <article class="project-card">
        <div class="project-image">
          <span class="image-code">${escapeHTML(project.symbol || "&lt;/&gt;")}</span>
        </div>
        <div class="project-content">
          <h3>${escapeHTML(project.title)}</h3>
          <p>${escapeHTML(project.description)}</p>
          <div class="project-footer">
            <div class="project-tech">
              ${project.technologies.map(tech => `<span>${escapeHTML(tech)}</span>`).join("")}
            </div>
            <a class="project-link" href="${safeURL(project.link)}" target="_blank" rel="noopener noreferrer">Voir le projet ↗</a>
          </div>
        </div>
      </article>
    `).join("");
  } catch (error) {
    grid.innerHTML = `<p class="loading">Erreur de chargement : ${escapeHTML(error.message)}. Lance la page via un petit serveur local (voir README).</p>`;
    console.error(error);
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function safeURL(value) {
  const url = String(value || "#");
  return /^(https?:\/\/|mailto:|#)/i.test(url) ? escapeHTML(url) : "#";
}

document.getElementById("year").textContent = new Date().getFullYear();
loadPortfolio();
