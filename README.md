<p align="center"><img src="logo.png" alt="Tyke’s Sources" width="520"></p>

A website where you can find whatever media you need: **[tyke.lol](https://tyke.lol)**

## Run your own copy

Download this folder and open `index.html`. Nothing to install. To update, download it again.

To host it, put the folder on any web server, or use Docker:

```
docker run -d -p 8080:80 -v /path/to/this/folder:/usr/share/nginx/html:ro nginx:alpine
```

Then open http://localhost:8080

## Good to know

- Works offline, except link icons and online videos.
- Search `starred` to see my most recommended links.

Need help? [Join the Discord](https://discord.gg/JWGgkWvyWD). Editing the site? See [MAINTAINERS.md](MAINTAINERS.md).
