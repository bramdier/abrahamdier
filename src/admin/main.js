import "../input.css";
import "./admin.css";
import { supabase } from "../lib/supabaseClient.js";
import {
  MAX_PROJECT_IMAGES,
  getProjectImageUrl,
  removeProjectImageFiles,
  sortProjectImages,
  uploadProjectImageFile,
  validateProjectImageFile,
} from "../lib/projectImages.js";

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
const imageInput = document.getElementById("project-images");
const imageList = document.getElementById("admin-image-list");
const imageStatusEl = document.getElementById("admin-images-status");

let currentCollection = "work";
let projects = [];
let sections = {};
let editorImages = [];
let pendingFiles = [];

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

function showImageStatus(message) {
  if (!imageStatusEl) return;
  imageStatusEl.hidden = !message;
  imageStatusEl.textContent = message || "";
}

function revokePendingPreviews() {
  pendingFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
  pendingFiles = [];
}

function currentImageCount() {
  return editorImages.length + pendingFiles.length;
}

function renderImageManager() {
  if (!imageList) return;
  imageList.replaceChildren();

  const items = [
    ...editorImages.map((image) => ({
      key: image.id,
      url: image.url || getProjectImageUrl(image.storage_path),
      pending: false,
      image,
    })),
    ...pendingFiles.map((item, index) => ({
      key: `pending-${index}`,
      url: item.previewUrl,
      pending: true,
      index,
    })),
  ];

  if (items.length === 0) {
    const empty = document.createElement("li");
    empty.className = "admin-empty";
    empty.textContent = "No images yet.";
    imageList.appendChild(empty);
    return;
  }

  items.forEach((item, index) => {
    const li = document.createElement("li");
    li.className = "admin-image";

    const img = document.createElement("img");
    img.src = item.url;
    img.alt = item.pending ? "Pending image" : item.image.alt || "Project image";

    const actions = document.createElement("div");
    actions.className = "admin-image__actions";

    const left = document.createElement("button");
    left.type = "button";
    left.className = "admin-mini";
    left.textContent = "Left";
    left.disabled = index === 0;
    left.addEventListener("click", () => moveImage(index, -1));

    const right = document.createElement("button");
    right.type = "button";
    right.className = "admin-mini";
    right.textContent = "Right";
    right.disabled = index === items.length - 1;
    right.addEventListener("click", () => moveImage(index, 1));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "admin-mini admin-mini--danger";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => removeImage(item));

    actions.append(left, right, remove);
    li.append(img, actions);
    imageList.appendChild(li);
  });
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
    const imageCount = project.images?.length ?? 0;
    meta.textContent = [project.company, project.year, project.id, imageCount ? `${imageCount} image${imageCount === 1 ? "" : "s"}` : null]
      .filter(Boolean)
      .join(" · ");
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
  editorImages = sortProjectImages(project?.images ?? []);
  revokePendingPreviews();
  if (imageInput) imageInput.value = "";
  showImageStatus(project ? "" : "Save the project first if you want images to upload immediately. Selected images will upload with Save.");
  renderImageManager();
  projectForm.title.focus();
}

function closeEditor() {
  editor.hidden = true;
  projectForm.reset();
  projectForm.id.readOnly = false;
  editorImages = [];
  revokePendingPreviews();
  if (imageInput) imageInput.value = "";
  showImageStatus("");
  renderImageManager();
}

async function loadCmsData() {
  showStatus("Loading content…");
  const [
    { data: projectRows, error: projectError },
    { data: sectionRows, error: sectionError },
    { data: imageRows, error: imageError },
  ] = await Promise.all([
    supabase.from("projects").select("*").order("sort_order", { ascending: true }),
    supabase.from("project_sections").select("*"),
    supabase.from("project_images").select("*").order("sort_order", { ascending: true }),
  ]);

  if (projectError || sectionError) {
    showStatus(projectError?.message || sectionError?.message || "Could not load content.");
    return;
  }

  const imagesByProject = {};
  (imageError ? [] : imageRows ?? []).forEach((image) => {
    if (!imagesByProject[image.project_id]) imagesByProject[image.project_id] = [];
    imagesByProject[image.project_id].push({
      ...image,
      url: getProjectImageUrl(image.storage_path),
    });
  });

  projects = (projectRows ?? []).map((project) => ({
    ...project,
    images: sortProjectImages(imagesByProject[project.id] ?? []),
  }));
  sections = Object.fromEntries((sectionRows ?? []).map((section) => [section.id, section]));
  fillSectionForm();
  renderProjects();
  if (imageError) {
    showStatus(imageError.message);
    return;
  }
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

async function persistImageOrder() {
  const updates = editorImages.map((image, index) =>
    supabase.from("project_images").update({ sort_order: index + 1 }).eq("id", image.id)
  );
  const results = await Promise.all(updates);
  const failed = results.find((result) => result.error);
  if (failed?.error) throw failed.error;
  editorImages = editorImages.map((image, index) => ({ ...image, sort_order: index + 1 }));
}

async function moveImage(index, direction) {
  const nextIndex = index + direction;
  const total = currentImageCount();
  if (nextIndex < 0 || nextIndex >= total) return;

  const savedCount = editorImages.length;
  if (index < savedCount && nextIndex < savedCount) {
    const nextImages = [...editorImages];
    [nextImages[index], nextImages[nextIndex]] = [nextImages[nextIndex], nextImages[index]];
    editorImages = nextImages;
    try {
      await persistImageOrder();
    } catch (error) {
      showError(editorError, error.message);
      return;
    }
    renderImageManager();
    return;
  }

  if (index >= savedCount && nextIndex >= savedCount) {
    const pendingIndex = index - savedCount;
    const pendingNext = nextIndex - savedCount;
    const nextPending = [...pendingFiles];
    [nextPending[pendingIndex], nextPending[pendingNext]] = [nextPending[pendingNext], nextPending[pendingIndex]];
    pendingFiles = nextPending;
    renderImageManager();
  }
}

async function removeImage(item) {
  if (item.pending) {
    const pending = pendingFiles[item.index];
    if (pending) URL.revokeObjectURL(pending.previewUrl);
    pendingFiles = pendingFiles.filter((_, index) => index !== item.index);
    renderImageManager();
    return;
  }

  const confirmed = window.confirm("Remove this image?");
  if (!confirmed) return;

  const { error } = await supabase.from("project_images").delete().eq("id", item.image.id);
  if (error) {
    showError(editorError, error.message);
    return;
  }

  try {
    await removeProjectImageFiles([item.image.storage_path]);
  } catch (storageError) {
    showError(editorError, storageError.message);
  }

  editorImages = editorImages.filter((image) => image.id !== item.image.id);
  try {
    await persistImageOrder();
  } catch (orderError) {
    showError(editorError, orderError.message);
  }
  renderImageManager();
}

async function insertImageRecord(projectId, storagePath, sortOrder, alt) {
  const { data, error } = await supabase
    .from("project_images")
    .insert({
      project_id: projectId,
      storage_path: storagePath,
      alt,
      sort_order: sortOrder,
    })
    .select("*")
    .single();
  if (error) {
    await removeProjectImageFiles([storagePath]).catch(() => {});
    throw error;
  }
  return { ...data, url: getProjectImageUrl(data.storage_path) };
}

async function uploadFilesForProject(projectId, files, alt) {
  const uploaded = [];
  for (const file of files) {
    const storagePath = await uploadProjectImageFile(projectId, file);
    const image = await insertImageRecord(projectId, storagePath, editorImages.length + uploaded.length + 1, alt);
    uploaded.push(image);
  }
  return uploaded;
}

async function handleImageSelection(fileList) {
  const files = [...(fileList ?? [])];
  if (files.length === 0) return;

  showError(editorError, "");
  const remaining = MAX_PROJECT_IMAGES - currentImageCount();
  if (remaining <= 0) {
    showError(editorError, `Each project can have up to ${MAX_PROJECT_IMAGES} images.`);
    return;
  }

  const accepted = [];
  for (const file of files.slice(0, remaining)) {
    const problem = validateProjectImageFile(file);
    if (problem) {
      showError(editorError, problem);
      return;
    }
    accepted.push(file);
  }

  const projectId = projectForm.original_id.value;
  if (!projectId) {
    pendingFiles = [
      ...pendingFiles,
      ...accepted.map((file) => ({ file, previewUrl: URL.createObjectURL(file) })),
    ];
    showImageStatus("Images will upload when you save this project.");
    renderImageManager();
    return;
  }

  showImageStatus("Uploading images…");
  try {
    const uploaded = await uploadFilesForProject(projectId, accepted, projectForm.title.value.trim());
    editorImages = [...editorImages, ...uploaded];
    showImageStatus("Images uploaded.");
    renderImageManager();
  } catch (error) {
    showError(editorError, error.message);
    showImageStatus("");
  }
}

async function deleteProject(project) {
  const confirmed = window.confirm(`Delete "${project.title}"?`);
  if (!confirmed) return;

  const storagePaths = (project.images ?? []).map((image) => image.storage_path);
  const { error } = await supabase.from("projects").delete().eq("id", project.id);
  if (error) {
    showStatus(error.message);
    return;
  }

  try {
    await removeProjectImageFiles(storagePaths);
  } catch (storageError) {
    showStatus(storageError.message);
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
imageInput?.addEventListener("change", async () => {
  await handleImageSelection(imageInput.files);
  imageInput.value = "";
});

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

  if (pendingFiles.length > 0) {
    showImageStatus("Uploading images…");
    try {
      while (pendingFiles.length > 0) {
        const next = pendingFiles[0];
        const uploaded = await uploadFilesForProject(payload.id, [next.file], payload.title);
        editorImages = [...editorImages, ...uploaded];
        URL.revokeObjectURL(next.previewUrl);
        pendingFiles = pendingFiles.slice(1);
      }
    } catch (uploadError) {
      showError(editorError, uploadError.message);
      projectForm.original_id.value = payload.id;
      projectForm.id.readOnly = true;
      editorTitle.textContent = "Edit project";
      showImageStatus("Project saved. Fix the image upload, then save again.");
      await loadCmsData();
      const saved = projects.find((project) => project.id === payload.id);
      editorImages = sortProjectImages(saved?.images ?? editorImages);
      renderImageManager();
      return;
    }
  }

  closeEditor();
  await loadCmsData();
  showStatus("Project saved.");
});

supabase.auth.onAuthStateChange(() => {
  refreshSession();
});

refreshSession();
