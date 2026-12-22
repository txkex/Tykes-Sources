"""Draws the graphic for a Discord update: python graphic.py "V1.7" out.png"""
import base64, io, random, re, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

text, out = sys.argv[1], sys.argv[2]
W, H = 1200, 675
SITE = Path(__file__).parent.parent

# the site's own font, taken from style.css
css = (SITE / "style.css").read_text(encoding="utf-8")
FONT = base64.b64decode(re.search(r'"Nitro Break";src:url\(data:font/otf;base64,([^)]+)\)', css).group(1))


def solid(color):
    return Image.new("RGB", (W, H), color)


def background():
    """dark purple with soft lights and faint falling code, like the site"""
    img = solid((9, 3, 15))
    for x, y, r, color in ((160, 90, 430, (74, 22, 130)), (1080, 610, 460, (96, 16, 92)), (1080, 60, 330, (22, 26, 96))):
        spot = Image.new("L", (W, H))
        ImageDraw.Draw(spot).ellipse((x - r, y - r, x + r, y + r), fill=200)
        img = ImageChops.add(img, Image.composite(solid(color), solid("black"), spot.filter(ImageFilter.GaussianBlur(150))))
    rng, code, font = random.Random(text), Image.new("L", (W, H)), ImageFont.load_default(17)
    draw = ImageDraw.Draw(code)
    for x in range(22, W, 44):
        top, length = rng.randint(-120, H - 60), rng.randint(7, 16)
        for k in range(length):
            draw.text((x, top + k * 22), rng.choice("01<>/{}[]$#!?=+*;:ABCDEF"), font=font, fill=8 + 62 * k // length, anchor="mm")
    img.paste((235, 220, 255), (0, 0), code)
    return img


def logo_mask(width, cy):
    art = Image.open(SITE / "logo.png").convert("L")
    art = art.crop(art.point(lambda v: 255 if v > 40 else 0).getbbox())
    art = art.resize((width, round(art.height * width / art.width)), Image.LANCZOS)
    m = Image.new("L", (W, H))
    m.paste(art, ((W - width) // 2, cy - art.height // 2))
    return m


def text_mask(max_w, max_h, cy, angle):
    size = 460
    while True:
        font = ImageFont.truetype(io.BytesIO(FONT), size)
        l, t, r, b = font.getbbox(text)
        if (r - l <= max_w and b - t <= max_h) or size < 40:
            break
        size -= 10
    m = Image.new("L", (W, H))
    ImageDraw.Draw(m).text(((W - r - l) / 2, (H - b - t) / 2), text, font=font, fill=255)
    return ImageChops.offset(m.rotate(angle, Image.BICUBIC), 0, cy - H // 2)


def stamp(img, mask, depth, glows):
    """white shape with a purple glow and a 3D edge, like the logo on the site"""
    for blur, color in glows:
        img = ImageChops.add(img, Image.composite(solid(color), solid("black"), mask.filter(ImageFilter.GaussianBlur(blur))))
    for i in range(depth, 0, -1):
        shade = 1 - i / (depth * 1.4)
        img.paste((int(150 * shade), int(80 * shade), int(225 * shade)), (0, 0), ImageChops.offset(mask, -i, i))
    img.paste("white", (0, 0), mask)
    return img


img = background()
img = stamp(img, logo_mask(800, 138), 7, ((22, (120, 45, 200)),))
img = stamp(img, text_mask(W * .62, H * .46, 430, 6), 15, ((60, (90, 28, 160)), (22, (140, 55, 220))))
img.save(out, optimize=True)
