/* Tutorials page content.
   ##Group Name##                 starts a group (add ^xbox, ^playstation, ^nintendo, ^pc, ^vr, ^mobile, ^games or ^setup at the end to pick its icon)
   address | Title | Description  one video per line. The description is optional.
   The address can be any link with a video: YouTube, Vimeo, Streamable, Google Drive, a file host like catbox, or a file in the videos folder.
   If a site does not allow its video to play here, the card shows a "Watch the video" button instead.
   Add $preview=45 at the end to use the picture from 45 seconds in, for videos that start on a black screen.
   Add $new=2026-12-22 (the date you added it) to list it under Recently added on the main page for 30 days.
   For notes under a video, put them between [notes] and [/notes] lines. --Title-- starts a block.
   Add $star at the end to star a video. Lines starting with // are ignored. Don't use backticks ( ` ) in here. */
const TUTORIALS=`
##Internet Safety## ^pc
https://files.catbox.moe/co8z12.mp4 | How to get Adblock | Short video on how to install UBlock Origin ^pc $star

##Games## ^games
https://files.catbox.moe/jalwox.mp4 | Mario Kart World Recomp Tutorial | How to get the Switch 2 title Mario Kart World running on your computer with good FPS. Side note: the video stutters do not reflect actual FPS. ^nintendo ^pc $new=2026-12-22
https://files.catbox.moe/eg0hrm.mp4 | GTA 6 On PC Tutorial | How to get GTA 6 running on PC with the Vodka Launcher. Side note: the video stutters do not reflect actual FPS. ^pc $preview=45 $new=2026-12-22
https://files.catbox.moe/r70g5h.mp4 | Extracting Xbox 360 and Original Xbox Games | How to use XDVDMulleter and isoextract to extract Xbox games for emulators or jailbroken consoles. ^xbox $preview=85 $new=2026-12-22
https://files.catbox.moe/79c2o6.mp4 | Multi Game Disc Extraction for Xbox 360 | How to use Xbox Image Browser to extract multi-disc games for the Xbox 360. ^xbox $preview=105 $new=2026-12-22
https://files.catbox.moe/3o1r37.mp4 | PS3 ISO Extraction and Creation Tutorial | How to extract and create PlayStation 3 games with PS3 ISO Tools. ^playstation $preview=145 $new=2026-12-22

##Setup Guides## ^setup
https://files.catbox.moe/jaedn7.mp4 | How to run a Local LLM Tutorial | How to run a local AI model on your computer, offline or online, with LM Studio. ^pc $new=2026-12-22
[notes]
--MCP format--
{
  "mcpServers": {
    "searxng": {
      "command": "npx",
      "args": ["-y", "mcp-searxng"],
      "env": {
        "SEARXNG_URL": "https://your-searxng-instance-url.com"
      }
    }
  }
}
--settings.yml edit--
search:
  formats:
    - html
    - json
--YouTube videos--
https://www.youtube.com/watch?v=x8oH1Qt_Kt8 | How to install SearXNG with Docker and set URL search
https://www.youtube.com/watch?v=7NT915czFOQ | How to Make Your Local AI in LM Studio SEARCH The Web
[/notes]
https://files.catbox.moe/aisvl3.mp4 | Ascendara Game Launcher Tutorial | A look at the Ascendara game launcher and how to download games with it. P.S. This video is a little outdated, but it should be about the same. ^pc $preview=8 $new=2026-12-22
`;
