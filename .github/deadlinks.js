/* Checks every link and tutorial on the site and posts the dead ones to Discord. Run by workflows/deadlinks.yml */
const { siteAt, esc } = require("./discord.js");

const wait = ms => new Promise(r => setTimeout(r, ms));
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const YT = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/;

/* returns "" when the link looks fine, or a short reason */
async function once(url) {
  const yt = url.match(YT);
  /* a removed YouTube video still opens a normal page, so ask YouTube about the video itself */
  const target = yt ? "https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=" + yt[1] : url;
  try {
    const res = await fetch(target, { headers: { "User-Agent": UA, Accept: "text/html,*/*" }, signal: AbortSignal.timeout(20000) });
    res.body?.cancel().catch(() => {});
    if (yt) return res.status === 404 || res.status === 400 ? "video removed" : "";
    if (res.status === 404 || res.status === 410) return "page not found";
    /* 401, 403, 429 and 503 usually mean the site blocks automatic checks, not that it is down */
    if (res.status >= 500 && res.status !== 503) return "server error " + res.status;
    return "";
  } catch (e) {
    const code = e.cause?.code || e.name || "";
    if (/ENOTFOUND|EAI_AGAIN/.test(code)) return "site no longer exists";
    if (/CERT|SELF_SIGNED|ALTNAME/.test(code)) return "bad security certificate";
    return "not responding";
  }
}
/* only counts as dead after failing three times in a row */
async function check(url) {
  let why = "";
  for (let i = 0; i < 3; i++) {
    if (i) await wait(+process.env.RETRY_MS || 15000);
    why = await once(url);
    if (!why) return "";
  }
  return why;
}

async function main() {
  const items = [...new Map(siteAt("HEAD").filter(x => /^https?:/i.test(x.url)).map(x => [x.url, x])).values()];
  const dead = [], queue = [...items];
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let x; (x = queue.shift());) { const why = await check(x.url); if (why) dead.push({ ...x, why }); }
  }));
  dead.sort((a, b) => items.findIndex(x => x.url === a.url) - items.findIndex(x => x.url === b.url));
  console.log(items.length + " checked, " + dead.length + " dead");
  dead.forEach(d => console.log("- " + d.name + ": " + d.why + " (" + d.url + ")"));
  /* the weekly run stays quiet when all is well; a run started by hand always answers */
  if (!dead.length && process.env.MANUAL !== "true") return;
  if (process.env.DRY_RUN) return;
  if (!process.env.DEADLINK_WEBHOOK) throw new Error("The DEADLINK_WEBHOOK secret is missing.");

  const rows = dead.map(d => "- [" + esc(d.name) + "](" + d.page + ") (" + esc(d.section) + "): " + d.why);
  let text = rows.join("\n");
  if (text.length > 3900) text = text.slice(0, text.lastIndexOf("\n", 3900)) + "\n- and more";
  const res = await fetch(process.env.DEADLINK_WEBHOOK.trim(), {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: "Tyke’s Sources", avatar_url: "https://tyke.lol/apple-touch-icon.png", allowed_mentions: { parse: [] },
      embeds: [{
        color: dead.length ? 0xe0483f : 0x3fae5a,
        title: dead.length ? dead.length + (dead.length === 1 ? " dead link" : " dead links") : "All links are working",
        description: dead.length ? text : items.length + " links checked.",
        footer: { text: "Open a link yourself before removing it. Some sites block checks." }, timestamp: new Date().toISOString()
      }]
    })
  }).catch(() => { throw new Error("Could not reach Discord. Check the DEADLINK_WEBHOOK secret."); });
  if (!res.ok) throw new Error("Discord refused the message (" + res.status + "). Check the DEADLINK_WEBHOOK secret.");
  console.log("Posted to Discord.");
}
main().then(() => process.exit(0), e => { console.error(e.message); process.exit(1); });
