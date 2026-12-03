export const DEFAULT_TEMPLATES: Readonly<Record<string, string>> = {
  bsc: "https://bugzilla.suse.com/show_bug.cgi?id={id}",
  boo: "https://bugzilla.opensuse.org/show_bug.cgi?id={id}",
  jsc: "https://jira.suse.com/browse/{id}",
};

const CVE = /^CVE-\d{4}-\d{4,}$/;
const GITHUB_ID = /^([^/#]+)\/([^/#]+)#(\d+)$/;

/** Splits a reference into its prefix (before the first `#`) and id (after it). */
export function splitReference(text: string): { prefix: string; id: string } {
  if (CVE.test(text)) return { prefix: "CVE", id: text };
  const hash = text.indexOf("#");
  if (hash === -1) return { prefix: text, id: "" };
  return { prefix: text.slice(0, hash), id: text.slice(hash + 1) };
}

const expand = (template: string, id: string): string => template.split("{id}").join(id);

function builtin(prefix: string, id: string): string | undefined {
  if (prefix === "CVE") return `https://www.cve.org/CVERecord?id=${id}`;
  if (prefix === "gh") {
    const m = GITHUB_ID.exec(id);
    return m ? `https://github.com/${m[1]}/${m[2]}/issues/${m[3]}` : undefined;
  }
  if (Object.hasOwn(DEFAULT_TEMPLATES, prefix)) return expand(DEFAULT_TEMPLATES[prefix], id);
  return undefined;
}

/**
 * Resolves a reference to a URL, or `undefined`. The user map (case-sensitive prefix → template)
 * wins over the defaults. A non-string user value resolves to nothing and is reported through
 * `onInvalid`; it never throws.
 */
export function resolveReference(
  text: string,
  userMap: Readonly<Record<string, unknown>> = {},
  onInvalid?: (prefix: string, value: unknown) => void,
): string | undefined {
  const { prefix, id } = splitReference(text);
  if (Object.hasOwn(userMap, prefix)) {
    const value = userMap[prefix];
    if (typeof value === "string") return expand(value, id);
    onInvalid?.(prefix, value);
    return undefined;
  }
  return builtin(prefix, id);
}
