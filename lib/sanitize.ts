const ALLOWED_HTML_TAGS = new Set([
  "a",
  "b",
  "blockquote",
  "br",
  "code",
  "div",
  "em",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "i",
  "img",
  "li",
  "ol",
  "p",
  "pre",
  "span",
  "strong",
  "table",
  "tbody",
  "td",
  "th",
  "thead",
  "tr",
  "u",
  "ul",
]);

const ALLOWED_HTML_ATTRIBUTES = new Set(["alt", "colspan", "href", "rowspan", "src", "title"]);

function isDangerousUrl(value: string): boolean {
  const normalized = value.trim().toLowerCase();

  return normalized.startsWith("javascript:") || normalized.startsWith("data:") || normalized.startsWith("vbscript:");
}

export function sanitizeHtml(value: string): string {
  if (!value || typeof value !== "string") {
    return "";
  }

  const withoutScripts = value
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  if (typeof window !== "undefined" && typeof DOMParser !== "undefined") {
    const parser = new DOMParser();
    const doc = parser.parseFromString(withoutScripts, "text/html");

    const elements = Array.from(doc.body.querySelectorAll("*"));

    for (const element of elements) {
      const tagName = element.tagName.toLowerCase();

      if (!ALLOWED_HTML_TAGS.has(tagName)) {
        const fragment = doc.createDocumentFragment();

        while (element.firstChild) {
          fragment.appendChild(element.firstChild);
        }

        element.replaceWith(fragment);
        continue;
      }

      const attributes = Array.from(element.attributes);

      for (const attribute of attributes) {
        const name = attribute.name.toLowerCase();
        const attributeValue = attribute.value;

        if (!ALLOWED_HTML_ATTRIBUTES.has(name)) {
          element.removeAttribute(attribute.name);
          continue;
        }

        if ((name === "href" || name === "src") && isDangerousUrl(attributeValue)) {
          element.removeAttribute(attribute.name);
        }
      }
    }

    return doc.body.innerHTML;
  }

  return withoutScripts
    .replace(/href\s*=\s*(?:"|')?\s*(javascript:|data:|vbscript:)[^\s"'>]+/gi, "")
    .replace(/src\s*=\s*(?:"|')?\s*(javascript:|data:|vbscript:)[^\s"'>]+/gi, "");
}
