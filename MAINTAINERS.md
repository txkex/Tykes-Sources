# Editing the site

## Links

In `index.html`, find the `LINKS` block:

```
@@Jailbreaks@@
##PS3 Jailbreak##
https://ps3.com
https://site.com | Custom Name &&description&& ^playstation $star
https://www.youtube.com/watch?v=VIDEO_ID | Video title
```

| Write | To get |
| --- | --- |
| `@@Name@@` | A section, with a button in the top bar |
| `##Name##` | A group inside the section |
| `\| Name` | A custom name (otherwise it comes from the address) |
| `&&text&&` | A description, all on one line |
| `^tag` | A tag. For more than one: `^xbox,pc` |
| `$star` | A gold star |
| `$new=2026-12-22` | Shows it under Recently added for 30 days from that date. Works on tutorials too |
| `$video` | Treats the link as a video |

Video links go in the group's **Tutorials** dropdown. Google Drive, archive.org and sites the page doesn't recognize need `$video`.

## Tags

These get an icon and color. Any other tag is a plain purple bubble.

| Tag | Also works |
| --- | --- |
| `xbox` | `xbox360` `xboxone` `xboxseries` |
| `playstation` | `ps` `ps1`-`ps5` `psp` `psvita` `vita` |
| `nintendo` | `switch` `wii` `wiiu` `3ds` `ds` `gamecube` `n64` |
| `pc` | `windows` |
| `vr` | `quest` `oculus` `psvr` |
| `mobile` | `android` `ios` `iphone` `phone` |
| `games` | `game` |
| `setup` | `guide` |

To add more, edit `KINDS` in `common.js`.

## Tutorials page

In `tutorials.js`. Any link with a video works, and so does a file in a `videos` folder.

```
##PS3 Jailbreaks## ^playstation
https://files.catbox.moe/abc123.mp4 | Title | Description $star
```

- Each group gets its own page. The tag picks its icon. A group with no videos yet says "Coming soon".
- For notes, add this under a video. Code gets a Copy button, and a block of only links becomes a list:

```
[notes]
--Title--
code or links
[/notes]
```

- If a video starts on a black screen, add `$preview=45` to use the picture from 45 seconds in.
- Use MP4 (H.264) or WebM for your own files.
- If a video can't play on the page, it shows a "Watch the video" button.

## FAQ

In `faq.js`:

```
##Category##
?Question
Answer
```

## Other settings

- **T logo link:** `HOME_URL` in `index.html`
- **First-visit Discord popup:** bottom of `common.js`. It shows once per browser, so use a private window to see it again.
- **Discord updates:** each push posts new and removed links and new tutorials. The code is `.github/discord.js`, and it needs the `DISCORD_WEBHOOK` secret. Set `PING_ROLE` there to ping a role. For a version number and a message, put `version: 1.7` in `.github/update.txt` with your message under it. `skip: Name, Name` leaves items out. The version graphic is drawn by `.github/graphic.py`.
- **Dead links:** every Monday `.github/deadlinks.js` checks each link and posts the broken ones to Discord. It needs the `DEADLINK_WEBHOOK` secret.
- Lines starting with `//` are ignored. Don't use backticks in `tutorials.js` or `faq.js`.
