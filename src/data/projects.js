import { supabase } from "../lib/supabaseClient.js";
import { getProjectImageUrl, sortProjectImages } from "../lib/projectImages.js";

const FALLBACK_WORK = [
  {
    id: "erp-trans-continent",
    title: "Enterprise Resource Planning (ERP)",
    company: "Trans Continent",
    year: null,
    description:
      "Integrated ERP web application streamlining end-to-end logistics—shipment management, container tracking, operational reporting, customer services, and admin processes. The core operational backbone improving visibility, efficiency, and data accuracy.",
    tags: ["Enterprise Systems", "Logistics", "Web Application"],
    link: null,
    collection: "work",
    sort_order: 1,
  },
  {
    id: "ctms",
    title: "Container Tracking Management System",
    company: "Trans Continent",
    year: null,
    description:
      "Real-time visibility into container movements throughout the logistics lifecycle. Enables teams and customers to track status, locations, and movement history—reducing manual tracking and improving transparency.",
    tags: ["Tracking", "Real-time", "Logistics"],
    link: null,
    collection: "work",
    sort_order: 2,
  },
  {
    id: "wms",
    title: "Warehouse Management System",
    company: "Trans Continent",
    year: null,
    description:
      "Warehouse management solution optimizing inventory control, inbound/outbound operations, stock monitoring, and warehouse utilization for improved accuracy and operational productivity.",
    tags: ["WMS", "Inventory", "Operations"],
    link: null,
    collection: "work",
    sort_order: 3,
  },
  {
    id: "ai-customer-service",
    title: "AI-Powered Customer Service Automation",
    company: "Trans Continent",
    year: null,
    description:
      "Intelligent customer service platform leveraging Agentic AI to assist logistics and support teams—automating inquiries, operational requests, and knowledge retrieval for faster, consistent responses.",
    tags: ["Agentic AI", "Automation", "Customer Service"],
    link: null,
    collection: "work",
    sort_order: 4,
  },
  {
    id: "dsas",
    title: "Dynamic Scheduling Automation System",
    company: "Semesta Energy Services",
    year: null,
    description:
      "AI/ML-powered planning platform for petroleum distribution—optimizing scheduling and transportation for crude oil, LPG, fuel, and intermediates with predictive scenarios and route recommendations.",
    tags: ["AI", "ML", "Energy Supply Chain"],
    link: null,
    collection: "work",
    sort_order: 5,
  },
  {
    id: "gms",
    title: "General Management System",
    company: "KB Insurance",
    year: null,
    description:
      "Comprehensive operational platform supporting procurement, warehouse management, asset management, and general affairs—centralizing workflows and improving organizational efficiency.",
    tags: ["Enterprise", "Insurance", "Operations"],
    link: null,
    collection: "work",
    sort_order: 6,
  },
  {
    id: "pms",
    title: "Policy Management System",
    company: "KB Insurance",
    year: null,
    description:
      "Insurance policy management platform for lifecycle management, issuance, endorsements, customer data, and operational reporting—with data integrity and regulatory compliance built in.",
    tags: ["Insurance", "Policy Lifecycle", "Compliance"],
    link: null,
    collection: "work",
    sort_order: 7,
  },
  {
    id: "bpk-education",
    title: "International Education & Assessment",
    company: "BPK PENABUR",
    year: null,
    description:
      "Delivered IGCSE curriculum instruction and facilitated academic assessments for international students—creating engaging learning environments and supporting achievement of global academic standards.",
    tags: ["IGCSE", "Education", "Assessment"],
    link: null,
    collection: "work",
    sort_order: 8,
  },
  {
    id: "lepkom-lms",
    title: "Learning Management System",
    company: "LEPKOM Gunadarma",
    year: null,
    description:
      "Implemented and supported LMS solutions for higher education—deploying digital learning platforms, supporting academic operations, and enhancing ed-tech adoption across campus stakeholders.",
    tags: ["LMS", "Higher Education", "Ed-Tech"],
    link: null,
    collection: "work",
    sort_order: 9,
  },
];

const FALLBACK_BUILT = [
  {
    id: "dierhaul",
    title: "Dierhaul",
    company: null,
    year: null,
    description: "One-stop solution system for logistic operational management.",
    tags: ["Logistics"],
    link: "https://www.dierhaul.my.id/",
    collection: "built",
    sort_order: 1,
  },
  {
    id: "tcontinent",
    title: "Landing Page for Trans Continent",
    company: null,
    year: null,
    description: "Landing page for Trans Continent, a logistics company.",
    tags: ["Logistics", "Web"],
    link: "https://tcontinent.com/",
    collection: "built",
    sort_order: 2,
  },
  {
    id: "soes-sorgawi",
    title: "Landing Page for Soes Sorgawi",
    company: null,
    year: null,
    description: "Landing page for Soes Sorgawi",
    tags: ["Food", "Web"],
    link: "https://soessorgawi.industries.my.id/",
    collection: "built",
    sort_order: 3,
  },
  {
    id: "eprocurement",
    title: "eProcurement",
    company: null,
    year: null,
    description: "Procurement management system for vendor and purchasing workflows.",
    tags: ["Procurement", "Enterprise"],
    link: "https://ebusiness.kbinsure.co.id/vendor/user/login",
    collection: "built",
    sort_order: 4,
  },
  {
    id: "loja-app",
    title: "Loja App",
    company: null,
    year: null,
    description: "Blogging and personal writing website for sharing thoughts, experiences, and insights.",
    tags: ["Mobile", "Personal"],
    link: "https://loja.my.id",
    collection: "built",
    sort_order: 5,
  },
];

const FALLBACK_SECTIONS = {
  work: { id: "work", label: "Work Projects Concept", range_text: "2019 - Present" },
  built: { id: "built", label: "Projects", range_text: "Project i've built" },
};

let workProjects = [...FALLBACK_WORK];
let builtProjects = [...FALLBACK_BUILT];
let sections = { ...FALLBACK_SECTIONS };

function sortProjects(projects) {
  return [...projects].sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.title.localeCompare(b.title);
  });
}

function normalizeImage(row) {
  return {
    id: row.id,
    project_id: row.project_id,
    storage_path: row.storage_path,
    alt: row.alt ?? "",
    sort_order: row.sort_order ?? 0,
    created_at: row.created_at ?? null,
    url: getProjectImageUrl(row.storage_path),
  };
}

function imagesForProject(projectId, imageRows) {
  return sortProjectImages(
    (imageRows ?? []).filter((image) => image.project_id === projectId).map(normalizeImage)
  );
}

function normalizeProject(row, imageRows = []) {
  return {
    id: row.id,
    collection: row.collection,
    title: row.title,
    company: row.company || null,
    year: row.year ?? null,
    description: row.description ?? "",
    tags: Array.isArray(row.tags) ? row.tags : [],
    link: row.link || null,
    sort_order: row.sort_order ?? 0,
    images: imagesForProject(row.id, imageRows),
  };
}

export function getWorkProjects() {
  return workProjects;
}

export function getBuiltProjects() {
  return builtProjects;
}

export function getProjectSections() {
  return sections;
}

export function getProjectById(id) {
  return [...workProjects, ...builtProjects].find((project) => project.id === id) ?? null;
}

export function isBuiltProject(id) {
  return builtProjects.some((project) => project.id === id);
}

export async function loadProjects() {
  const [
    { data: projectRows, error: projectError },
    { data: sectionRows, error: sectionError },
    { data: imageRows, error: imageError },
  ] = await Promise.all([
    supabase.from("projects").select("*").order("sort_order", { ascending: true }),
    supabase.from("project_sections").select("*"),
    supabase.from("project_images").select("*").order("sort_order", { ascending: true }),
  ]);

  if (projectError || sectionError || !projectRows?.length) {
    workProjects = [...FALLBACK_WORK];
    builtProjects = [...FALLBACK_BUILT];
    sections = { ...FALLBACK_SECTIONS };
    return { workProjects, builtProjects, sections, source: "fallback" };
  }

  const normalized = projectRows.map((row) => normalizeProject(row, imageError ? [] : imageRows));
  workProjects = sortProjects(normalized.filter((project) => project.collection === "work"));
  builtProjects = sortProjects(normalized.filter((project) => project.collection === "built"));

  const nextSections = { ...FALLBACK_SECTIONS };
  (sectionRows ?? []).forEach((section) => {
    if (section.id === "work" || section.id === "built") {
      nextSections[section.id] = {
        id: section.id,
        label: section.label,
        range_text: section.range_text,
      };
    }
  });
  sections = nextSections;

  return { workProjects, builtProjects, sections, source: "supabase" };
}
