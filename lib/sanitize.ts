import { FilterXSS } from "xss";

const TAGS = ["b", "blockquote", "br", "code", "div", "em", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "i", "li", "ol", "p", "pre", "span", "strong", "table", "tbody", "thead", "tr", "u", "ul"];

// Works the same on the server and in the browser, so product HTML is safe in the first response too.
const filter = new FilterXSS({
  whiteList: { ...Object.fromEntries(TAGS.map((tag) => [tag, []])), a: ["href", "title"], img: ["src", "alt", "title"], td: ["colspan", "rowspan"], th: ["colspan", "rowspan"] },
  stripIgnoreTag: true,
  stripIgnoreTagBody: ["script", "style", "iframe"],
});

export function sanitizeHtml(value: string): string {
  // The page already has its own h1.
  return typeof value === "string" ? filter.process(value).replace(/<(\/?)h1\b/gi, "<$1h2") : "";
}
