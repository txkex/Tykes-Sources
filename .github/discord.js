/* Posts to Discord when links or tutorials change. Run by workflows/discord.yml after each push. */
const { execFileSync } = require("child_process");

const SITE = "https://tyke.lol";
const PING_ROLE = ""; // a role ID to ping, or empty to ping nobody

const VIDEO = /youtu\.be\/|youtube\.com\/(watch|shorts|live|embed)|vimeo\.com\/(video\/)?\d|streamable\.com\/|dailymotion\.com\/video|dai\.ly\/|twitch\.tv\/(videos\/|\w+\/clip\/)|tiktok\.com\/@[\w.-]+\/video|loom\.com\/(share|embed)|rumble\.com\/embed|\.(mp4|webm|ogv|mov|m4v)(\?|$)/i;

const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1e8, stdio: ["ignore", "pipe", "ignore"] });
const fileAt = (ref, path) => { try { return git("show", ref + ":" + path); } catch { return ""; } };

function nameOf(url) {
  try {
    const u = new URL(url), p = u.hostname.replace(/^www\./, "").split(".");
    const w = p.length > 1 ? p[p.length - 2] : p[0], name = w[0].toUpperCase() + w.slice(1);
    const repo = u.hostname === "github.com" && u.pathname.split("/")[2];
    return repo ? name + ": " + repo : name;
  } catch { return url; }
}

/* reads the @@Section@@ / ##Group## / link format used by index.html and tutorials.js */
function parse(text, allVideos) {
  const items = [];
  let section = "", group = "", notes = false;
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.trim(), m;
    if (/^\[notes\]$/i.test(line)) { notes = true; continue; }
    if (/^\[\/notes\]$/i.test(line)) { notes = false; continue; }
    if (notes || !line || line.startsWith("//")) continue;
    if ((m = line.match(/^@@\s*(.+?)\s*@{1,2}$/))) { section = m[1]; group = ""; continue; }
    if (line.startsWith("#")) { group = line.replace(/\s\^\S+\s*$/, "").replace(/^#+\s*|[\s#]+$/g, ""); continue; }
    const forced = /\s\$video(\s|$)/i.test(line);
    line = line.replace(/&&[\s\S]*?(?:&&|$)/, " ").replace(/(^|\s)(\^\S+|\$(star(red)?|video))(?=\s|$)/gi, " ");
    const [url, title] = line.split("|").map(s => s.trim());
    if (!/^https?:\/\//i.test(url) && !(allVideos && VIDEO.test(url))) continue;
    items.push({ url, name: title || nameOf(url), place: [section, group].filter(Boolean).join(" › "), video: allVideos || forced || VIDEO.test(url) });
  }
  return items;
}
function siteAt(ref) {
  const links = fileAt(ref, "index.html").match(/<script[^>]*id="links"[^>]*>([\s\S]*?)<\/script>/);
  const tuts = fileAt(ref, "tutorials.js").match(/`([\s\S]*)`;/);
  return [...parse(links ? links[1] : "", false), ...parse(tuts ? tuts[1] : "", true)];
}

function compare(before, after) {
  const key = x => x.url + "|" + x.place, has = (list, x) => list.some(y => key(y) === key(x));
  let added = after.filter(x => !has(before, x)), removed = before.filter(x => !has(after, x));
  const moved = [];
  /* same address in a new place, or same name with a new address: a change, not a new link */
  added = added.filter(a => {
    const i = removed.findIndex(r => r.video === a.video && (r.url === a.url || (r.name === a.name && r.place === a.place)));
    if (i < 0) return true;
    if (removed[i].url !== a.url && !a.video) moved.push(a);
    removed.splice(i, 1);
    return false;
  });
  return {
    tutorials: added.filter(x => x.video), added: added.filter(x => !x.video),
    moved, removed: removed.filter(x => !x.video)
  };
}

const esc = s => s.replace(/[\\*_~`|[\]<>]/g, "\\$&");
function block(title, list, link) {
  if (!list.length) return "";
  const row = x => "• " + (link && /^https?:/i.test(x.url) ? "[" + esc(x.name) + "](" + x.url.replace(/\(/g, "%28").replace(/\)/g, "%29") + ")" : esc(x.name)) + (x.place ? " (" + esc(x.place) + ")" : "");
  const rows = list.slice(0, 10).map(row);
  if (list.length > 10) rows.push("• and " + (list.length - 10) + " more");
  return "**" + title + "**\n" + rows.join("\n");
}
function message(d) {
  const text = [
    block("New tutorials", d.tutorials, true), block("New links", d.added, true),
    block("New address", d.moved, true), block("Removed", d.removed, false)
  ].filter(Boolean).join("\n\n");
  return text && {
    content: PING_ROLE ? "<@&" + PING_ROLE + ">" : undefined,
    allowed_mentions: { parse: [], roles: PING_ROLE ? [PING_ROLE] : [] },
    embeds: [{ title: "Tyke’s Sources was updated", url: SITE, color: 0x9b3fe0, description: text.length > 4000 ? text.slice(0, text.lastIndexOf("\n", 4000)) : text }]
  };
}

async function main() {
  let body;
  if (process.env.TEST === "true") {
    body = { allowed_mentions: { parse: [] }, embeds: [{ title: "Test: updates are connected", url: SITE, color: 0x9b3fe0, description: "New links and tutorials will be posted here." }] };
  } else {
    let before = process.env.BEFORE || "";
    try { if (/^0*$/.test(before)) throw 0; git("cat-file", "-e", before + "^{commit}"); } catch { before = "HEAD~1"; }
    body = message(compare(siteAt(before), siteAt(process.env.AFTER || "HEAD")));
  }
  if (!body) return console.log("No link or tutorial changes.");
  if (process.env.DRY_RUN) return console.log(JSON.stringify(body, null, 2).replace(/\\n/g, "\n"));
  if (!process.env.DISCORD_WEBHOOK) throw new Error("The DISCORD_WEBHOOK secret is missing.");
  const res = await fetch(process.env.DISCORD_WEBHOOK.trim(), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    .catch(() => { throw new Error("Could not reach Discord. Check the DISCORD_WEBHOOK secret."); });
  if (!res.ok) throw new Error("Discord refused the message (" + res.status + "). Check the DISCORD_WEBHOOK secret.");
  console.log("Posted to Discord.");
}
main().catch(e => { console.error(e.message); process.exit(1); });
