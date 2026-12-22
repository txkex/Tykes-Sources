"""Draws the version graphic for a Discord update: python graphic.py "V1.7" out.png"""
import base64, io, re, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

text, out = sys.argv[1], sys.argv[2]
W, H, ANGLE = 1200, 675, 7

# the site's own font, taken from style.css
css = (Path(__file__).parent.parent / "style.css").read_text(encoding="utf-8")
data = base64.b64decode(re.search(r'"Nitro Break";src:url\(data:font/otf;base64,([^)]+)\)', css).group(1))

size = 460
while True:
    font = ImageFont.truetype(io.BytesIO(data), size)
    box = font.getbbox(text)
    if (box[2] - box[0] <= W * .72 and box[3] - box[1] <= H * .56) or size < 40:
        break
    size -= 10


def layer(dx=0, dy=0):
    """the text as a mask, tilted and centred, moved by dx, dy"""
    m = Image.new("L", (W, H))
    x, y = (W - box[2] - box[0]) / 2, (H - box[3] - box[1]) / 2
    ImageDraw.Draw(m).text((x, y), text, font=font, fill=255)
    return ImageChops.offset(m.rotate(ANGLE, Image.BICUBIC), dx, dy)


img = Image.new("RGB", (W, H), "black")
face = layer()
for blur, color in ((70, (96, 30, 170)), (26, (150, 60, 230))):  # purple glow
    glow = Image.composite(Image.new("RGB", (W, H), color), Image.new("RGB", (W, H)), face.filter(ImageFilter.GaussianBlur(blur)))
    img = ImageChops.add(img, glow)
for i in range(16, 0, -1):  # 3D edge, like the logo on the site
    shade = 1 - i / 22
    img.paste((int(150 * shade), int(80 * shade), int(225 * shade)), (0, 0), layer(-i, i))
img.paste("white", (0, 0), face)
img.save(out, optimize=True)
