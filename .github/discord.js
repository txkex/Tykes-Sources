/* Posts to Discord when links or tutorials change. Run by workflows/discord.yml after each push. */
const { execFileSync } = require("child_process");
const fs = require("fs"), os = require("os"), path = require("path");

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
    return repo || name;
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
    line = line.replace(/&&[\s\S]*?(?:&&|$)/, " ").replace(/(^|\s)(\^\S+|\$(star(red)?|video|preview=\d+|new=[\d-]+))(?=\s|$)/gi, " ");
    const [url, title] = line.split("|").map(s => s.trim());
    if (!/^https?:\/\//i.test(url) && !(allVideos && VIDEO.test(url))) continue;
    items.push({ url, name: title || nameOf(url), section: allVideos ? "Tutorials" : section || "Other", group, place: section + "|" + group, video: allVideos || forced || VIDEO.test(url) });
  }
  addPages(items, allVideos);
  return items;
}
/* where each item is on the site. Same ids as slug() and tutSlug() in common.js and browseView() in index.html */
function addPages(items, tutorials) {
  const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const sections = [...new Set(items.map(x => x.place.split("|")[0]))];
  for (const x of items) {
    if (tutorials) { x.page = SITE + "/tutorials.html#" + slug(x.group); continue; }
    const name = x.place.split("|")[0], id = "s-" + sections.indexOf(name) + "-" + slug(name);
    const groups = [...new Set(items.filter(y => y.place.startsWith(name + "|")).map(y => y.group))];
    x.page = SITE + "/#" + id + (x.group ? "-" + groups.indexOf(x.group) : "");
  }
}
function siteAt(ref) {
  const links = fileAt(ref, "index.html").match(/<script[^>]*id="links"[^>]*>([\s\S]*?)<\/script>/);
  const tuts = fileAt(ref, "tutorials.js").match(/`([\s\S]*)`;/);
  return [...parse(links ? links[1] : "", false), ...parse(tuts ? tuts[1] : "", true)];
}

/* returns [{ section, text }], like { section: "Jailbreaks", text: "Added Bad Builder" } */
const labels = u => { try { return new URL(u).hostname.split("."); } catch { return []; } };
/* moanatv.lfmx.app -> moanatv.live is the same site with a new address */
const sameSite = (a, b) => a.name === b.name || [[a, b], [b, a]].some(([x, y]) => x.name.length > 3 && x.name !== "Github" && labels(y.url).includes(x.name.toLowerCase()));
function compare(before, after, skip = []) {
  const skipped = x => skip.includes(x.name.toLowerCase());
  const has = (list, x) => list.some(y => y.url === x.url && y.place === x.place);
  const added = after.filter(x => !has(before, x)), removed = before.filter(x => !has(after, x)), out = [];
  for (const a of added) {
    let i = removed.findIndex(r => r.url === a.url), word = "Moved";
    if (i < 0) { i = removed.findIndex(r => r.place === a.place && sameSite(a, r)); word = "Updated"; }
    if (i < 0) word = "Added"; else removed.splice(i, 1);
    if (!skipped(a)) out.push({ section: a.section, text: word + " " + "[" + esc(a.name) + "](" + a.page + ")" });
  }
  for (const r of removed) if (!skipped(r)) out.push({ section: r.section, text: "Removed " + esc(r.name) });
  /* sections in the order they have on the site */
  const order = [...new Set([...after, ...before].map(x => x.section))];
  return out.sort((a, b) => order.indexOf(a.section) - order.indexOf(b.section));
}

/* .github/update.txt holds the optional title and message. It only counts when it changed in this push. */
function readUpdate(before, after) {
  const now = fileAt(after, ".github/update.txt"), u = { title: "Site Update", graphic: "Update", text: "", since: "", skip: [] };
  if (!now || now === fileAt(before, ".github/update.txt")) return u;
  const rest = [];
  for (const line of now.split(/\r?\n/)) {
    const m = line.match(/^(version|since|skip):\s*(.*)$/i);
    if (!m) rest.push(line);
    else if (/version/i.test(m[1])) { if (m[2]) { u.graphic = "V" + m[2].replace(/^v/i, "").trim(); u.title = "Update " + u.graphic; } }
    else if (/skip/i.test(m[1])) u.skip = m[2].toLowerCase().split(",").map(x => x.trim()).filter(Boolean);
    else u.since = m[2].trim();
  }
  u.text = rest.join("\n").trim();
  return u;
}

const esc = s => s.replace(/[\\*_~`|[\]<>]/g, "\\$&");
function embed(title, description) {
  return {
    username: "Tyke’s Sources", avatar_url: SITE + "/apple-touch-icon.png",
    content: PING_ROLE ? "<@&" + PING_ROLE + ">" : undefined,
    allowed_mentions: { parse: [], roles: PING_ROLE ? [PING_ROLE] : [] },
    embeds: [{ color: 0x9b3fe0, author: { name: "Tyke’s Sources", url: SITE, icon_url: SITE + "/apple-touch-icon.png" }, title, url: SITE, description, footer: { text: "tyke.lol" }, timestamp: new Date().toISOString() }]
  };
}
function message(changes, u) {
  const parts = u.text ? ["**" + u.text.replace(/\*\*/g, "").replace(/\n\s*\n/g, "**\n\n**") + "**"] : [];
  for (const name of new Set(changes.map(c => c.section)))
    parts.push("### " + esc(name) + "\n" + changes.filter(c => c.section === name).map(c => "- " + c.text).join("\n"));
  const text = parts.join("\n");
  return text && embed(u.title, text.length > 4000 ? text.slice(0, text.lastIndexOf("\n", 4000)) + "\n- and more" : text);
}

async function main() {
  let body, graphic = "Test";
  if (process.env.TEST === "true") {
    body = embed("Test", "Updates are connected. New links and tutorials will be posted here.");
    body.content = undefined;
  } else {
    let before = process.env.BEFORE || "";
    try { if (/^0*$/.test(before)) throw 0; git("cat-file", "-e", before + "^{commit}"); } catch { before = "HEAD~1"; }
    const u = readUpdate(before, "HEAD");
    if (u.since) { git("cat-file", "-e", u.since + "^{commit}"); before = u.since; }
    body = message(compare(siteAt(before), siteAt("HEAD"), u.skip), u);
    graphic = u.graphic;
  }
  if (!body) return console.log("No link or tutorial changes.");
  /* the version graphic. If it cannot be drawn the update is still posted without it */
  let image;
  try {
    const out = path.join(os.tmpdir(), "update.png");
    execFileSync(process.env.PYTHON || "python3", [path.join(__dirname, "graphic.py"), graphic, out], { stdio: ["ignore", "ignore", "inherit"] });
    image = fs.readFileSync(out);
    body.embeds[0].image = { url: "attachment://update.png" };
  } catch { console.log("::warning::Could not draw the graphic, posting without it."); }
  if (process.env.DRY_RUN) return console.log(JSON.stringify(body, null, 2).replace(/\\n/g, "\n"));
  if (!process.env.DISCORD_WEBHOOK) throw new Error("The DISCORD_WEBHOOK secret is missing.");
  const form = new FormData();
  form.append("payload_json", JSON.stringify(body));
  if (image) form.append("files[0]", new Blob([image], { type: "image/png" }), "update.png");
  const res = await fetch(process.env.DISCORD_WEBHOOK.trim(), { method: "POST", body: form })
    .catch(() => { throw new Error("Could not reach Discord. Check the DISCORD_WEBHOOK secret."); });
  if (!res.ok) throw new Error("Discord refused the message (" + res.status + "). Check the DISCORD_WEBHOOK secret.");
  console.log("Posted to Discord.");
}
module.exports = { siteAt, esc };
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
