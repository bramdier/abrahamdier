import "../input.css";
import "./admin.css";
import { supabase } from "../lib/supabaseClient.js";

const loginSection = document.getElementById("admin-login");
const panelSection = document.getElementById("admin-panel");
const loginForm = document.getElementById("admin-login-form");
const errorEl = document.getElementById("admin-error");
const emailEl = document.getElementById("admin-user-email");
const signOutBtn = document.getElementById("admin-sign-out");
const headingEl = document.getElementById("admin-heading");
const introEl = document.getElementById("admin-intro");
const sectionForm = document.getElementById("admin-section-form");
const projectForm = document.getElementById("admin-project-form");
const projectList = document.getElementById("admin-project-list");
const editor = document.getElementById("admin-editor");
const editorTitle = document.getElementById("admin-editor-title");
const editorError = document.getElementById("admin-editor-error");
const statusEl = document.getElementById("admin-status");
const listTitle = document.getElementById("admin-list-title");
const addBtn = document.getElementById("admin-add");
const cancelBtn = document.getElementById("admin-cancel");

let currentCollection = "work";
let projects = [];
let sections = {};

function showError(el, message) {
  if (!el) return;
  el.hidden = !message;
  el.textContent = message || "";
}

function showStatus(message) {
  if (!statusEl) return;
  statusEl.hidden = !message;
  statusEl.textContent = message || "";
}

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseTags(value) {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function setSignedIn(session) {
  const signedIn = Boolean(session);
  loginSection.hidden = signedIn;
  panelSection.hidden = !signedIn;
  document.body.classList.toggle("admin-body--signed-in", signedIn);
  if (headingEl) headingEl.textContent = signedIn ? "Work and Built" : "Sign in";
  if (introEl) {
    introEl.textContent = signedIn
      ? "Edit the public Work and Built lists. Changes appear on the portfolio after save."
      : "Use your Supabase account to manage Work and Built.";
  }
  if (emailEl) emailEl.textContent = session?.user?.email ?? "";
}

function collectionProjects() {
  return projects
    .filter((project) => project.collection === currentCollection)
    .sort((a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title));
}

function fillSectionForm() {
  const section = sections[currentCollection];
  if (!sectionForm || !section) return;
  sectionForm.label.value = section.label ?? "";
  sectionForm.range_text.value = section.range_text ?? "";
}

function renderProjects() {
  if (!projectList) return;
  const items = collectionProjects();
  listTitle.textContent = currentCollection === "work" ? "Work projects" : "Built projects";
  projectList.replaceChildren();

  if (items.length === 0) {
    const empty = document.createElement("li");
    empty.className = "admin-empty";
    empty.textContent = "No projects yet.";
    projectList.appendChild(empty);
    return;
  }

  items.forEach((project, index) => {
    const li = document.createElement("li");
    li.className = "admin-project";

    const copy = document.createElement("div");
    const title = document.createElement("p");
    title.className = "admin-project__title";
    title.textContent = project.title;
    const meta = document.createElement("p");
    meta.className = "admin-project__meta";
    meta.textContent = [project.company, project.year, project.id].filter(Boolean).join(" · ");
    copy.append(title, meta);

    const actions = document.createElement("div");
    actions.className = "admin-project__actions";

    const up = document.createElement("button");
    up.type = "button";
    up.className = "admin-mini";
    up.textContent = "Up";
    up.disabled = index === 0;
    up.addEventListener("click", () => moveProject(project.id, -1));

    const down = document.createElement("button");
    down.type = "button";
    down.className = "admin-mini";
    down.textContent = "Down";
    down.disabled = index === items.length - 1;
    down.addEventListener("click", () => moveProject(project.id, 1));

    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "admin-mini";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => openEditor(project));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "admin-mini admin-mini--danger";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => deleteProject(project));

    actions.append(up, down, edit, remove);
    li.append(copy, actions);
    projectList.appendChild(li);
  });
}

function openEditor(project = null) {
  editor.hidden = false;
  editorTitle.textContent = project ? "Edit project" : "Add project";
  showError(editorError, "");
  projectForm.original_id.value = project?.id ?? "";
  projectForm.id.value = project?.id ?? "";
  projectForm.id.readOnly = Boolean(project);
  projectForm.title.value = project?.title ?? "";
  projectForm.company.value = project?.company ?? "";
  projectForm.year.value = project?.year ?? "";
  projectForm.description.value = project?.description ?? "";
  projectForm.tags.value = project?.tags?.join(", ") ?? "";
  projectForm.link.value = project?.link ?? "";
  projectForm.title.focus();
}

function closeEditor() {
  editor.hidden = true;
  projectForm.reset();
  projectForm.id.readOnly = false;
}

async function loadCmsData() {
  showStatus("Loading content…");
  const [{ data: projectRows, error: projectError }, { data: sectionRows, error: sectionError }] =
    await Promise.all([
      supabase.from("projects").select("*").order("sort_order", { ascending: true }),
      supabase.from("project_sections").select("*"),
    ]);

  if (projectError || sectionError) {
    showStatus(projectError?.message || sectionError?.message || "Could not load content.");
    return;
  }

  projects = projectRows ?? [];
  sections = Object.fromEntries((sectionRows ?? []).map((section) => [section.id, section]));
  fillSectionForm();
  renderProjects();
  showStatus("");
}

async function moveProject(id, direction) {
  const items = collectionProjects();
  const index = items.findIndex((project) => project.id === id);
  const swapWith = items[index + direction];
  if (!swapWith) return;

  const current = items[index];
  const { error: firstError } = await supabase
    .from("projects")
    .update({ sort_order: swapWith.sort_order, updated_at: new Date().toISOString() })
    .eq("id", current.id);
  const { error: secondError } = await supabase
    .from("projects")
    .update({ sort_order: current.sort_order, updated_at: new Date().toISOString() })
    .eq("id", swapWith.id);

  if (firstError || secondError) {
    showStatus(firstError?.message || secondError?.message);
    return;
  }

  await loadCmsData();
}

async function deleteProject(project) {
  const confirmed = window.confirm(`Delete "${project.title}"?`);
  if (!confirmed) return;

  const { error } = await supabase.from("projects").delete().eq("id", project.id);
  if (error) {
    showStatus(error.message);
    return;
  }

  if (projectForm.original_id.value === project.id) closeEditor();
  await loadCmsData();
}

async function refreshSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    showError(errorEl, error.message);
    setSignedIn(null);
    return;
  }

  setSignedIn(data.session);
  if (data.session) {
    await loadCmsData();
  }
}

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError(errorEl, "");

  const form = new FormData(loginForm);
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    showError(errorEl, error.message);
    return;
  }

  loginForm.reset();
  await refreshSession();
});

signOutBtn?.addEventListener("click", async () => {
  await supabase.auth.signOut();
  closeEditor();
  setSignedIn(null);
});

document.querySelectorAll(".admin-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    currentCollection = tab.dataset.collection;
    document.querySelectorAll(".admin-tab").forEach((item) => {
      const active = item === tab;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
    });
    closeEditor();
    fillSectionForm();
    renderProjects();
  });
});

sectionForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const { error } = await supabase
    .from("project_sections")
    .update({
      label: sectionForm.label.value.trim(),
      range_text: sectionForm.range_text.value.trim(),
    })
    .eq("id", currentCollection);

  if (error) {
    showStatus(error.message);
    return;
  }

  await loadCmsData();
  showStatus("Section saved.");
});

addBtn?.addEventListener("click", () => openEditor());
cancelBtn?.addEventListener("click", closeEditor);

projectForm?.title.addEventListener("input", () => {
  if (!projectForm.original_id.value && !projectForm.id.value) {
    projectForm.id.value = slugify(projectForm.title.value);
  }
});

projectForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError(editorError, "");

  const originalId = projectForm.original_id.value;
  const payload = {
    id: slugify(projectForm.id.value || projectForm.title.value),
    collection: currentCollection,
    title: projectForm.title.value.trim(),
    company: projectForm.company.value.trim() || null,
    year: projectForm.year.value ? Number(projectForm.year.value) : null,
    description: projectForm.description.value.trim(),
    tags: parseTags(projectForm.tags.value),
    link: projectForm.link.value.trim() || null,
    updated_at: new Date().toISOString(),
  };

  if (!payload.id || !payload.title) {
    showError(editorError, "Title and ID are required.");
    return;
  }

  let error;
  if (originalId) {
    ({ error } = await supabase.from("projects").update(payload).eq("id", originalId));
  } else {
    const nextOrder =
      collectionProjects().reduce((max, project) => Math.max(max, project.sort_order), 0) + 1;
    ({ error } = await supabase.from("projects").insert({ ...payload, sort_order: nextOrder }));
  }

  if (error) {
    showError(editorError, error.message);
    return;
  }

  closeEditor();
  await loadCmsData();
  showStatus("Project saved.");
});

supabase.auth.onAuthStateChange(() => {
  refreshSession();
});

refreshSession();
