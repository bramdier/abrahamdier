import { getBuiltProjects, getProjectSections, getWorkProjects } from "../data/projects.js";

function createProjectItem(project) {
  const li = document.createElement("li");
  li.className = "project-list__item";
  li.dataset.projectId = project.id;
  li.setAttribute("role", "button");
  li.setAttribute("tabindex", "0");
  li.setAttribute("aria-label", `View ${project.title}`);

  const title = document.createElement("span");
  title.className = "project-list__title";
  title.textContent = project.title;

  const year = document.createElement("span");
  year.className = "project-list__year label-text";
  year.textContent = project.year != null ? String(project.year) : "—";

  li.append(title, year);
  return li;
}

function renderList(container, projects) {
  if (!container) return;
  container.replaceChildren();
  projects.forEach((project) => {
    container.appendChild(createProjectItem(project));
  });
}

export function renderProjectLists() {
  const workProjects = getWorkProjects();
  const builtProjects = getBuiltProjects();
  const sections = getProjectSections();

  renderList(document.querySelector('[data-project-list="work"]'), workProjects);
  renderList(document.querySelector('[data-project-list="built"]'), builtProjects);

  const workLabel = document.querySelector("[data-work-label]");
  const builtLabel = document.querySelector("[data-built-label]");
  const workRange = document.querySelector("[data-work-range]");
  const builtRange = document.querySelector("[data-built-range]");

  if (workLabel) workLabel.textContent = sections.work.label;
  if (builtLabel) builtLabel.textContent = sections.built.label;
  if (workRange) workRange.textContent = sections.work.range_text;
  if (builtRange) builtRange.textContent = sections.built.range_text;
}
