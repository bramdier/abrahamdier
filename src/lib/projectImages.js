import { supabase } from "./supabaseClient.js";

export const PROJECT_IMAGE_BUCKET = "project-images";
export const MAX_PROJECT_IMAGES = 12;
export const MAX_PROJECT_IMAGE_BYTES = 5 * 1024 * 1024;
export const PROJECT_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const EXTENSION_BY_TYPE = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function getProjectImageUrl(storagePath) {
  if (!storagePath) return "";
  const { data } = supabase.storage.from(PROJECT_IMAGE_BUCKET).getPublicUrl(storagePath);
  return data?.publicUrl ?? "";
}

export function sortProjectImages(images) {
  return [...(images ?? [])].sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return String(a.created_at ?? "").localeCompare(String(b.created_at ?? ""));
  });
}

export function validateProjectImageFile(file) {
  if (!PROJECT_IMAGE_TYPES.includes(file.type)) {
    return "Use a JPG, PNG, WEBP, or GIF image.";
  }
  if (file.size > MAX_PROJECT_IMAGE_BYTES) {
    return "Each image must be 5 MB or smaller.";
  }
  return "";
}

export function projectImageObjectPath(projectId, file) {
  const extension = EXTENSION_BY_TYPE[file.type] || "jpg";
  return `${projectId}/${crypto.randomUUID()}.${extension}`;
}

export async function uploadProjectImageFile(projectId, file) {
  const storagePath = projectImageObjectPath(projectId, file);
  const { error } = await supabase.storage.from(PROJECT_IMAGE_BUCKET).upload(storagePath, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;
  return storagePath;
}

export async function removeProjectImageFiles(storagePaths) {
  const paths = (storagePaths ?? []).filter(Boolean);
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(PROJECT_IMAGE_BUCKET).remove(paths);
  if (error) throw error;
}
