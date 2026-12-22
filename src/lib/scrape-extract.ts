import * as cheerio from "cheerio";
import { fetchPublicPage, type RawFetch } from "./scraper";

export type ExtractedLink = {
  url: string;
  text: string;
  rel: string | null;
};

export type ExtractedImage = {
  url: string;
  alt: string | null;
};

export type ScrapedPage = {
  url: string;
  finalUrl: string;
  status: number;
  contentType: string;
  durationMs: number;
  sizeBytes: number;
  title: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  headings: { level: number; text: string }[];
  text: string;
  links: ExtractedLink[];
  images: ExtractedImage[];
  wordCount: number;
};

const MAX_TEXT_LENGTH = 20000;
const MAX_LINKS = 100;
const MAX_IMAGES = 50;

/** Extracts the publicly visible content of a page. */
export function extractHtml(raw: RawFetch): ScrapedPage {
  const $ = cheerio.load(raw.body);

  $("script, style, noscript, iframe, svg, template").remove();

  const title = $("title").first().text().trim() || null;
  const metaDescription =
    $('meta[name="description"]').attr("content")?.trim() || null;
  const metaKeywords = $('meta[name="keywords"]').attr("content")?.trim() || null;

  const headings: { level: number; text: string }[] = [];
  $("h1, h2, h3, h4, h5, h6").each((_i, element) => {
    const tag = element.tagName?.toLowerCase() ?? "h3";
    const text = $(element).text().replace(/\s+/g, " ").trim();
    if (text) headings.push({ level: Number(tag.slice(1)), text });
    if (headings.length >= 60) return false;
  });

  const bodyText = $("body")
    .text()
    .replace(/\s+/g, " ")
    .trim();

  const links: ExtractedLink[] = [];
  const seenLinks = new Set<string>();
  $("a[href]").each((_i, element) => {
    if (links.length >= MAX_LINKS) return false;
    const href = $(element).attr("href");
    if (!href || href.startsWith("#") || href.startsWith("javascript:")) return true;
    let absolute: string;
    try {
      absolute = new URL(href, raw.finalUrl).toString();
    } catch {
      return true;
    }
    if (seenLinks.has(absolute)) return true;
    seenLinks.add(absolute);
    links.push({
      url: absolute,
      text: $(element).text().replace(/\s+/g, " ").trim().slice(0, 200),
      rel: $(element).attr("rel") ?? null,
    });
    return true;
  });

  const images: ExtractedImage[] = [];
  const seenImages = new Set<string>();
  $("img[src]").each((_i, element) => {
    if (images.length >= MAX_IMAGES) return false;
    const src = $(element).attr("src");
    if (!src) return true;
    let absolute: string;
    try {
      absolute = new URL(src, raw.finalUrl).toString();
    } catch {
      return true;
    }
    if (seenImages.has(absolute)) return true;
    seenImages.add(absolute);
    images.push({ url: absolute, alt: $(element).attr("alt") ?? null });
    return true;
  });

  return {
    url: raw.url,
    finalUrl: raw.finalUrl,
    status: raw.status,
    contentType: raw.contentType,
    durationMs: raw.durationMs,
    sizeBytes: raw.sizeBytes,
    title,
    metaDescription,
    metaKeywords,
    headings,
    text: bodyText.slice(0, MAX_TEXT_LENGTH),
    links,
    images,
    wordCount: bodyText ? bodyText.split(/\s+/).length : 0,
  };
}

export async function scrapePage(
  url: string,
  options: { timeoutMs?: number; maxBytes?: number; respectRobots?: boolean } = {},
): Promise<ScrapedPage> {
  const raw = await fetchPublicPage(url, options);
  return extractHtml(raw);
}
