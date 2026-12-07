/**
 * Openformat -> HTML transpiler
 *
 * Syntax
 *   @1 Title ... @6 Title    headings <h1> ... <h6>
 *   \\bold\\                 <strong>
 *   \italic\                 <em>
 *   --                       horizontal line (on its own line)
 *   >python {                code block (any language name)
 *     print("hi")
 *   } >
 *   (title)>https://...      link   <a href>
 *   *(alt)>https://...       image  <img src alt>
 *   (*(alt)>img)>https://... clickable image (image inside a link)
 *   [ a ] [ b ]              table row; a row of [ - ] cells splits header/body
 *   +item                    bullet list
 *   1: item                  numbered list
 *   blank line               ends a paragraph / list
 */
function openformat(src) {
  const esc = (s) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // 1. Pull out code blocks first so nothing inside them gets parsed.
  const codeBlocks = [];
  src = src.replace(/^>[ \t]*([\w+#.-]*)[ \t]*\{\r?\n?([\s\S]*?)\r?\n?\}[ \t]*>/gm,
    (_, lang, code) => {
      const cls = lang ? ` class="language-${esc(lang)}"` : "";
      codeBlocks.push(`<pre><code${cls}>${esc(code)}</code></pre>`);
      return `\u0000CODE${codeBlocks.length - 1}\u0000`;
    });

  // 2. Inline formatting: \\bold\\ first, then \italic\
  // Links/images are pulled out first (so URLs are never touched by the
  // other rules), then put back after everything else is processed.
  const attr = (s) => esc(s).replace(/"/g, "&quot;");
  const parts = [];
  const inline = (text) => {
    // keep sentence punctuation (e.g. a trailing period) out of the URL
    const split = (url) => {
      const tail = (url.match(/[.,;:!?]+$/) || [""])[0];
      return [tail ? url.slice(0, -tail.length) : url, tail];
    };
    const stash = (html, tail) => {
      parts.push(html);
      return `\u0001${parts.length - 1}\u0001${tail}`;
    };
    // images first, so an image can sit inside a link's title
    text = text.replace(/\*\(([^)]*)\)>(https?:\/\/[^\s)]+)/g, (_, alt, u) => {
      const [url, tail] = split(u);
      return stash(`<img src="${attr(url)}" alt="${attr(alt)}">`, tail);
    });
    text = text.replace(/\(([^)]*)\)>(https?:\/\/[^\s)]+)/g, (_, title, u) => {
      const [url, tail] = split(u);
      return stash(`<a href="${attr(url)}">${inline(title)}</a>`, tail);
    });
    return esc(text)
      .replace(/\\\\(.+?)\\\\/g, "<strong>$1</strong>")
      .replace(/\\(.+?)\\/g, "<em>$1</em>")
      .replace(/\u0001(\d+)\u0001/g, (_, i) => parts[+i]);
  };

  // 3. Block parsing, line by line.
  const out = [];
  let para = [];
  let list = null; // { tag, items }

  const flushPara = () => {
    if (para.length) out.push(`<p>${para.join("<br>")}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list) {
      out.push(`<${list.tag}>${list.items.map((i) => `<li>${i}</li>`).join("")}</${list.tag}>`);
    }
    list = null;
  };
  let table = null; // array of rows, each an array of cell strings
  const flushTable = () => {
    if (table) {
      const isSep = (r) => r.every((c) => /^-+$/.test(c.trim()));
      const sep = table.findIndex(isSep);
      const head = sep > 0 ? table.slice(0, sep) : [];
      const body = sep >= 0 ? table.slice(sep + 1) : table;
      const row = (r, tag) =>
        `<tr>${r.map((c) => `<${tag}>${inline(c.trim())}</${tag}>`).join("")}</tr>`;
      out.push(
        "<table>" +
        (head.length ? `<thead>${head.map((r) => row(r, "th")).join("")}</thead>` : "") +
        `<tbody>${body.map((r) => row(r, "td")).join("")}</tbody></table>`
      );
    }
    table = null;
  };
  const flushAll = () => { flushPara(); flushList(); flushTable(); };

  for (const raw of src.split(/\r?\n/)) {
    const line = raw.trimEnd();
    let m;

    if (!line.trim()) { flushAll(); continue; }

    if ((m = line.match(/^\u0000CODE(\d+)\u0000$/))) {
      flushAll();
      out.push(codeBlocks[+m[1]]);
    } else if ((m = line.match(/^@([1-6])\s+(.*)$/))) {
      flushAll();
      out.push(`<h${m[1]}>${inline(m[2])}</h${m[1]}>`);
    } else if (/^--+$/.test(line.trim())) {
      flushAll();
      out.push("<hr>");
    } else if (/^\s*\[[^\]]*\](\s*\[[^\]]*\])*\s*$/.test(line)) {
      flushPara(); flushList();
      if (!table) table = [];
      table.push([...line.matchAll(/\[([^\]]*)\]/g)].map((x) => x[1]));
    } else if ((m = line.match(/^\+\s*(.*)$/))) {
      flushPara(); flushTable();
      if (!list || list.tag !== "ul") { flushList(); list = { tag: "ul", items: [] }; }
      list.items.push(inline(m[1]));
    } else if ((m = line.match(/^\d+:\s*(.*)$/))) {
      flushPara(); flushTable();
      if (!list || list.tag !== "ol") { flushList(); list = { tag: "ol", items: [] }; }
      list.items.push(inline(m[1]));
    } else {
      flushList(); flushTable();
      para.push(inline(line));
    }
  }
  flushAll();

  return out.join("\n");
}

if (typeof module !== "undefined") module.exports = openformat;
if (typeof window !== "undefined") window.openformat = openformat;
