import json
import math
import os
import struct
import subprocess
import sys
import wave

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

# ---------------------------------------------------------------------------
# Paths & Constants
# ---------------------------------------------------------------------------
ROOT_DIR = r"d:\Projects\Ramya fashions and products"
SAREE_DIR = os.path.join(ROOT_DIR, "public", "sarees", "Semi Soft Silk Sarees")
META_PATH = os.path.join(ROOT_DIR, "src", "data", "customShadeMeta.json")
LOGO_PATH = os.path.join(ROOT_DIR, "public", "brand-logo.jpg")
OUTPUT_DIR = os.path.join(ROOT_DIR, "youtube-shorts")
os.makedirs(OUTPUT_DIR, exist_ok=True)

OUTPUT_MP4 = os.path.join(OUTPUT_DIR, "Ramya-Fashions-Semi-Soft-Silk-Sarees-Short.mp4")
AUDIO_WAV = os.path.join(OUTPUT_DIR, "_ambient_luxury_bed.wav")
PREVIEW_DIR = os.path.join(OUTPUT_DIR, "_previews")
os.makedirs(PREVIEW_DIR, exist_ok=True)

W, H = 1080, 1920
FPS = 30

# Durations (seconds)
INTRO_SEC = 4.0
SLIDE_SEC = 3.0
OUTRO_SEC = 6.0
TRANS_SEC = 0.40  # Crossfade overlap duration

# Brand Palette
EMERALD_DARK = (6, 22, 16)
EMERALD_MID = (16, 54, 40)
GOLD_LIGHT = (245, 220, 148)
GOLD_MAIN = (212, 175, 55)
GOLD_DEEP = (152, 114, 30)
IVORY = (250, 246, 238)
CREAM_SOFT = (224, 214, 194)
CRIMSON = (158, 34, 62)

# Fonts
FONT_DIR = r"C:\Windows\Fonts"


def load_font(name: str, size: int) -> ImageFont.FreeTypeFont:
    path = os.path.join(FONT_DIR, name)
    if not os.path.exists(path):
        path = os.path.join(FONT_DIR, "georgia.ttf")
    return ImageFont.truetype(path, size)


F_SERIF_XL = load_font("palab.ttf", 72)
F_SERIF_LG = load_font("palab.ttf", 54)
F_SERIF_MD = load_font("palab.ttf", 40)
F_SERIF_SM = load_font("palab.ttf", 31)
F_ITALIC_MD = load_font("georgiai.ttf", 33)
F_ITALIC_SM = load_font("georgiai.ttf", 27)
F_SANS_XL = load_font("segoeuib.ttf", 62)
F_SANS_LG = load_font("segoeuib.ttf", 38)
F_SANS_MD = load_font("seguisb.ttf", 30)
F_SANS_SM = load_font("seguisb.ttf", 24)
F_SANS_XS = load_font("segoeuib.ttf", 20)
F_SANS_PRICE_OLD = load_font("segoeui.ttf", 32)


def hex_to_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def ease_in_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    if t < 0.5:
        return 4 * t * t * t
    return 1 - pow(-2 * t + 2, 3) / 2


def draw_tracked_text(draw, center_x, y, text, font, fill, tracking=2, anchor_y="top"):
    widths = [draw.textbbox((0, 0), ch, font=font)[2] - draw.textbbox((0, 0), ch, font=font)[0] for ch in text]
    # Use font.getlength for accurate advance widths
    advances = [font.getlength(ch) for ch in text]
    total_w = sum(advances) + tracking * max(0, len(text) - 1)
    x = center_x - total_w / 2.0
    for ch, adv in zip(text, advances):
        if anchor_y == "middle":
            bbox = draw.textbbox((0, 0), ch, font=font)
            ch_y = y - (bbox[1] + bbox[3]) / 2.0
        else:
            ch_y = y
        draw.text((x, ch_y), ch, font=font, fill=fill)
        x += adv + tracking


def draw_gold_divider(draw, cx, y, half_w=260, alpha=230):
    col_main = (*GOLD_MAIN, alpha)
    col_light = (*GOLD_LIGHT, alpha)
    draw.line([(cx - half_w, y), (cx - 18, y)], fill=col_main, width=2)
    draw.line([(cx + 18, y), (cx + half_w, y)], fill=col_main, width=2)
    # Center diamond ornament
    pts = [(cx, y - 8), (cx + 10, y), (cx, y + 8), (cx - 10, y)]
    draw.polygon(pts, fill=col_light)
    # Small side dots
    draw.ellipse((cx - half_w - 6, y - 3, cx - half_w, y + 3), fill=col_main)
    draw.ellipse((cx + half_w, y - 3, cx + half_w + 6, y + 3), fill=col_main)


def create_luxury_bg() -> np.ndarray:
    """Rich emerald-obsidian radial gradient background with subtle silk vignette."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    cx, cy = W * 0.5, H * 0.38
    dist = np.sqrt(((xx - cx) / (W * 0.85)) ** 2 + ((yy - cy) / (H * 0.65)) ** 2)
    t = np.clip(dist, 0.0, 1.0)
    # Smooth radial blend from EMERALD_MID glow to deep obsidian
    r = EMERALD_MID[0] * (1 - t) + EMERALD_DARK[0] * t
    g = EMERALD_MID[1] * (1 - t) + EMERALD_DARK[1] * t
    b = EMERALD_MID[2] * (1 - t) + EMERALD_DARK[2] * t
    bg = np.stack([r, g, b], axis=-1)

    # Warm gold subtle halo behind upper center
    dist2 = np.sqrt(((xx - W * 0.5) / (W * 0.52)) ** 2 + ((yy - H * 0.31) / (H * 0.25)) ** 2)
    glow = np.clip(1.0 - dist2, 0.0, 1.0) ** 2.6 * 0.22
    bg[:, :, 0] += GOLD_MAIN[0] * glow
    bg[:, :, 1] += GOLD_MAIN[1] * glow
    bg[:, :, 2] += GOLD_MAIN[2] * glow
    return np.clip(bg, 0, 255).astype(np.uint8)


def make_circular_logo(size: int = 330) -> Image.Image:
    raw = Image.open(LOGO_PATH).convert("RGB").resize((size, size), Image.Resampling.LANCZOS)
    pad = 22
    canvas = Image.new("RGBA", (size + pad * 2, size + pad * 2), (0, 0, 0, 0))
    # Soft outer glow
    glow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((pad - 6, pad - 6, pad + size + 6, pad + size + 6), fill=(*GOLD_MAIN, 110))
    glow = glow.filter(ImageFilter.GaussianBlur(14))
    canvas = Image.alpha_composite(canvas, glow)

    # Circular mask for logo
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size, size), fill=255)
    canvas.paste(raw.convert("RGBA"), (pad, pad), mask)

    # Double gold border rings
    d = ImageDraw.Draw(canvas)
    d.ellipse((pad - 3, pad - 3, pad + size + 3, pad + size + 3), outline=(*GOLD_LIGHT, 245), width=5)
    d.ellipse((pad - 11, pad - 11, pad + size + 11, pad + size + 11), outline=(*GOLD_MAIN, 150), width=2)
    return canvas


class BokehParticles:
    def __init__(self, count: int = 38, seed: int = 42):
        rng = np.random.default_rng(seed)
        self.x = rng.uniform(0, W, count)
        self.y = rng.uniform(0, H, count)
        self.speed = rng.uniform(18, 52, count)
        self.radius = rng.uniform(2.0, 7.5, count)
        self.alpha = rng.uniform(0.18, 0.55, count)
        self.phase = rng.uniform(0, 2 * math.pi, count)
        self.drift = rng.uniform(-14, 14, count)

    def render_onto(self, frame_rgb: np.ndarray, t_sec: float) -> np.ndarray:
        overlay = frame_rgb.copy()
        for i in range(len(self.x)):
            px = (self.x[i] + math.sin(t_sec * 0.7 + self.phase[i]) * self.drift[i]) % W
            py = (self.y[i] - t_sec * self.speed[i]) % H
            twinkle = 0.65 + 0.35 * math.sin(t_sec * 2.1 + self.phase[i])
            a = float(self.alpha[i] * twinkle)
            r = int(round(self.radius[i]))
            color = (245, 222, 148)
            cv2.circle(overlay, (int(px), int(py)), r, color, -1, lineType=cv2.LINE_AA)
        return cv2.addWeighted(overlay, 0.42, frame_rgb, 0.58, 0)


def draw_corner_ornaments(draw: ImageDraw.ImageDraw, margin=36, length=62, alpha=185):
    col = (*GOLD_MAIN, alpha)
    w = 3
    # Top-left
    draw.line([(margin, margin), (margin + length, margin)], fill=col, width=w)
    draw.line([(margin, margin), (margin, margin + length)], fill=col, width=w)
    # Top-right
    draw.line([(W - margin, margin), (W - margin - length, margin)], fill=col, width=w)
    draw.line([(W - margin, margin), (W - margin, margin + length)], fill=col, width=w)
    # Bottom-left
    draw.line([(margin, H - margin), (margin + length, H - margin)], fill=col, width=w)
    draw.line([(margin, H - margin), (margin, H - margin - length)], fill=col, width=w)
    # Bottom-right
    draw.line([(W - margin, H - margin), (W - margin - length, H - margin)], fill=col, width=w)
    draw.line([(W - margin, H - margin), (W - margin, H - margin - length)], fill=col, width=w)


def build_intro_overlay(logo_img: Image.Image) -> Image.Image:
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)

    # Elegant double outer border
    d.rounded_rectangle((36, 52, W - 36, H - 52), radius=24, outline=(*GOLD_MAIN, 140), width=2)
    d.rounded_rectangle((48, 64, W - 48, H - 64), radius=20, outline=(*GOLD_LIGHT, 70), width=1)
    draw_corner_ornaments(d, margin=36, length=74, alpha=230)

    # Brand logo
    lx = (W - logo_img.width) // 2
    ly = 215
    ov.alpha_composite(logo_img, (lx, ly))

    # Top eyebrow pill
    pill_w, pill_h = 460, 54
    px0 = (W - pill_w) // 2
    py0 = 635
    d.rounded_rectangle((px0, py0, px0 + pill_w, py0 + pill_h), radius=27, fill=(*GOLD_MAIN, 34), outline=(*GOLD_LIGHT, 210), width=2)
    draw_tracked_text(d, W / 2, py0 + pill_h / 2, "NEW LAUNCH COLLECTION", F_SANS_XS, (*GOLD_LIGHT, 255), tracking=5, anchor_y="middle")

    # Main luxury headline
    d.text((W / 2, 770), "Semi Soft Silk", font=F_SERIF_XL, fill=(*IVORY, 255), anchor="mm")
    d.text((W / 2, 856), "Sarees", font=F_SERIF_XL, fill=(*GOLD_LIGHT, 255), anchor="mm")

    draw_gold_divider(d, W / 2, 932, half_w=280, alpha=220)

    # Subtitle
    d.text((W / 2, 995), "Grand Kolam Butta  •  Golden Zari Weave", font=F_ITALIC_MD, fill=(*CREAM_SOFT, 250), anchor="mm")
    d.text((W / 2, 1052), "Rich Pallu & Matching Blouse Included", font=F_SANS_SM, fill=(*GOLD_LIGHT, 225), anchor="mm")

    # Price highlight luxury card
    cx0, cy0, cx1, cy1 = 130, 1135, W - 130, 1345
    d.rounded_rectangle((cx0, cy0, cx1, cy1), radius=28, fill=(8, 28, 20, 220), outline=(*GOLD_MAIN, 215), width=3)
    d.rounded_rectangle((cx0 + 10, cy0 + 10, cx1 - 10, cy1 - 10), radius=20, outline=(*GOLD_LIGHT, 70), width=1)
    draw_tracked_text(d, W / 2, cy0 + 48, "DIRECT MANUFACTURER OFFER", F_SANS_XS, (*GOLD_LIGHT, 235), tracking=4, anchor_y="middle")

    # Price row
    d.text((W / 2 - 165, cy0 + 125), "MRP ₹1,750", font=F_SANS_PRICE_OLD, fill=(190, 182, 168, 220), anchor="mm")
    # Strikethrough line on MRP
    mrp_bb = d.textbbox((W / 2 - 165, cy0 + 125), "MRP ₹1,750", font=F_SANS_PRICE_OLD, anchor="mm")
    d.line([(mrp_bb[0] + 68, cy0 + 126), (mrp_bb[2] + 2, cy0 + 124)], fill=(235, 110, 110, 240), width=3)

    d.text((W / 2 + 52, cy0 + 122), "₹999", font=F_SANS_XL, fill=(*GOLD_LIGHT, 255), anchor="mm")
    d.rounded_rectangle((W / 2 + 150, cy0 + 98, W / 2 + 278, cy0 + 148), radius=25, fill=(*CRIMSON, 255))
    d.text((W / 2 + 214, cy0 + 123), "43% OFF", font=F_SANS_XS, fill=(*IVORY, 255), anchor="mm")

    d.text((W / 2, cy0 + 178), "Inclusive of All Taxes (GST)", font=F_SANS_SM, fill=(*CREAM_SOFT, 220), anchor="mm")

    # 15 shades badge
    d.rounded_rectangle((310, 1410, W - 310, 1472), radius=31, fill=(*GOLD_MAIN, 245))
    draw_tracked_text(d, W / 2, 1441, "15 ROYAL SHADES", F_SANS_SM, (12, 26, 20, 255), tracking=4, anchor_y="middle")

    # Website CTA
    draw_tracked_text(d, W / 2, 1570, "SHOP ONLINE AT", F_SANS_XS, (*GOLD_LIGHT, 220), tracking=5, anchor_y="middle")
    d.text((W / 2, 1622), "www.ramyafashionsandproducts.in", font=F_SANS_LG, fill=(*IVORY, 255), anchor="mm")
    d.text((W / 2, 1682), "WhatsApp: +91 95151 89060  •  Pan-India Delivery", font=F_SANS_SM, fill=(*CREAM_SOFT, 215), anchor="mm")

    return ov


def build_outro_overlay(logo_img: Image.Image) -> Image.Image:
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)

    d.rounded_rectangle((36, 52, W - 36, H - 52), radius=24, outline=(*GOLD_MAIN, 145), width=2)
    d.rounded_rectangle((48, 64, W - 48, H - 64), radius=20, outline=(*GOLD_LIGHT, 75), width=1)
    draw_corner_ornaments(d, margin=36, length=74, alpha=230)

    lx = (W - logo_img.width) // 2
    ov.alpha_composite(logo_img, (lx, 175))

    draw_tracked_text(d, W / 2, 575, "RAMYA FASHIONS & PRODUCTS", F_SANS_XS, (*GOLD_LIGHT, 235), tracking=5, anchor_y="middle")
    d.text((W / 2, 650), "Order Yours Today", font=F_SERIF_XL, fill=(*IVORY, 255), anchor="mm")
    draw_gold_divider(d, W / 2, 718, half_w=260, alpha=225)

    # Offer summary box
    ox0, oy0, ox1, oy1 = 96, 775, W - 96, 1025
    d.rounded_rectangle((ox0, oy0, ox1, oy1), radius=28, fill=(8, 28, 20, 225), outline=(*GOLD_MAIN, 215), width=3)
    d.text((W / 2, oy0 + 52), "Semi Soft Silk Sarees (15 Shades)", font=F_SERIF_MD, fill=(*GOLD_LIGHT, 255), anchor="mm")
    d.text((W / 2 - 195, oy0 + 128), "MRP ₹1,750", font=F_SANS_PRICE_OLD, fill=(195, 188, 174, 220), anchor="mm")
    mrp_bb = d.textbbox((W / 2 - 195, oy0 + 128), "MRP ₹1,750", font=F_SANS_PRICE_OLD, anchor="mm")
    d.line([(mrp_bb[0] + 68, oy0 + 129), (mrp_bb[2] + 2, oy0 + 127)], fill=(235, 110, 110, 240), width=3)
    d.text((W / 2 + 100, oy0 + 124), "₹999 Only", font=F_SANS_XL, fill=(*IVORY, 255), anchor="mm")
    d.text((W / 2, oy0 + 195), "Incl. GST  •  Matching Blouse Included  •  Direct Manufacturer", font=F_SANS_SM, fill=(*CREAM_SOFT, 235), anchor="mm")

    # Website prominent card
    wx0, wy0, wx1, wy1 = 96, 1075, W - 96, 1265
    d.rounded_rectangle((wx0, wy0, wx1, wy1), radius=28, fill=(*GOLD_MAIN, 245))
    draw_tracked_text(d, W / 2, wy0 + 50, "ORDER DIRECTLY ON OUR WEBSITE", F_SANS_XS, (18, 34, 26, 255), tracking=4, anchor_y="middle")
    d.text((W / 2, wy0 + 114), "www.ramyafashionsandproducts.in", font=F_SANS_LG, fill=(8, 22, 16, 255), anchor="mm")
    d.text((W / 2, wy0 + 158), "Search code: SSSS-01 to SSSS-15", font=F_SANS_SM, fill=(28, 48, 38, 255), anchor="mm")

    # WhatsApp & Channel details
    cx0, cy0, cx1, cy1 = 96, 1315, W - 96, 1525
    d.rounded_rectangle((cx0, cy0, cx1, cy1), radius=26, fill=(10, 32, 24, 220), outline=(*GOLD_LIGHT, 150), width=2)
    d.text((W / 2, cy0 + 48), "WhatsApp Orders & Bulk Enquiries", font=F_SANS_SM, fill=(*GOLD_LIGHT, 235), anchor="mm")
    d.text((W / 2, cy0 + 102), "+91 95151 89060", font=F_SERIF_LG, fill=(*IVORY, 255), anchor="mm")
    d.text((W / 2, cy0 + 162), "Pan-India Delivery in 5–7 Working Days", font=F_SANS_SM, fill=(*CREAM_SOFT, 235), anchor="mm")

    # YouTube Subscribe badge
    d.rounded_rectangle((220, 1585, W - 220, 1665), radius=40, fill=(*CRIMSON, 250), outline=(*GOLD_LIGHT, 190), width=2)
    d.text((W / 2, 1625), "Subscribe: @RamyaFashionsBoutique", font=F_SANS_MD, fill=(*IVORY, 255), anchor="mm")

    d.text((W / 2, 1732), "Like  •  Share  •  Comment Your Favourite Shade!", font=F_ITALIC_SM, fill=(*GOLD_LIGHT, 235), anchor="mm")

    return ov


def build_slide_overlay(idx: int, total: int, code: str, shade_name: str, body_hex: str, border_hex: str) -> Image.Image:
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)

    # Top subtle dark gradient scrim for crisp top bar legibility
    for y in range(210):
        a = int(195 * (1 - y / 210) ** 1.6)
        d.line([(0, y), (W, y)], fill=(6, 18, 13, a))

    # Bottom smooth luxury dark emerald scrim (protects text card & YT UI zone)
    scrim_start = 1230
    for y in range(scrim_start, H):
        prog = (y - scrim_start) / (H - scrim_start)
        a = int(min(248, 255 * (prog ** 1.15)))
        d.line([(0, y), (W, y)], fill=(6, 20, 14, a))

    # Minimal luxury top bar
    d.rounded_rectangle((46, 56, W - 46, 134), radius=39, fill=(8, 26, 19, 185), outline=(*GOLD_MAIN, 175), width=2)
    d.text((84, 95), "RAMYA FASHIONS", font=F_SANS_SM, fill=(*GOLD_LIGHT, 255), anchor="lm")
    d.ellipse((326, 91, 334, 99), fill=(*GOLD_MAIN, 230))
    d.text((352, 95), "Semi Soft Silk", font=F_ITALIC_SM, fill=(*IVORY, 235), anchor="lm")
    # Counter pill on right
    d.rounded_rectangle((W - 190, 70, W - 66, 120), radius=25, fill=(*GOLD_MAIN, 235))
    d.text((W - 128, 95), f"{idx:02d} / {total:02d}", font=F_SANS_SM, fill=(10, 24, 18, 255), anchor="mm")

    # Lower luxury glass card (kept comfortably above YouTube Shorts bottom title area)
    cx0, cy0, cx1, cy1 = 46, 1348, W - 46, 1698
    d.rounded_rectangle((cx0, cy0, cx1, cy1), radius=28, fill=(7, 24, 18, 228), outline=(*GOLD_MAIN, 215), width=2)
    d.rounded_rectangle((cx0 + 8, cy0 + 8, cx1 - 8, cy1 - 8), radius=22, outline=(*GOLD_LIGHT, 65), width=1)

    # Top row inside card: code pill + color swatch dots + 43% OFF badge
    d.rounded_rectangle((cx0 + 28, cy0 + 24, cx0 + 196, cy0 + 70), radius=23, fill=(*GOLD_MAIN, 240))
    d.text((cx0 + 112, cy0 + 47), code, font=F_SANS_SM, fill=(10, 24, 18, 255), anchor="mm")

    # Swatch dots showing exact body & border color
    b_rgb = hex_to_rgb(body_hex)
    br_rgb = hex_to_rgb(border_hex)
    d.ellipse((cx0 + 216, cy0 + 31, cx0 + 248, cy0 + 63), fill=(*b_rgb, 255), outline=(*IVORY, 230), width=2)
    d.ellipse((cx0 + 240, cy0 + 31, cx0 + 272, cy0 + 63), fill=(*br_rgb, 255), outline=(*IVORY, 230), width=2)

    # Savings badge on right
    d.rounded_rectangle((cx1 - 178, cy0 + 24, cx1 - 28, cy0 + 70), radius=23, fill=(*CRIMSON, 250))
    d.text((cx1 - 103, cy0 + 47), "43% OFF", font=F_SANS_XS, fill=(*IVORY, 255), anchor="mm")

    # Shade Name
    # Fit slightly smaller font if shade name is long
    name_font = F_SERIF_LG if len(shade_name) <= 27 else F_SERIF_MD
    d.text((cx0 + 32, cy0 + 118), shade_name, font=name_font, fill=(*IVORY, 255), anchor="lm")

    # Subtle specs line
    d.text((cx0 + 32, cy0 + 168), "Kolam Butta  •  Golden Zari  •  Matching Blouse", font=F_SANS_SM, fill=(*CREAM_SOFT, 230), anchor="lm")

    # Thin gold divider inside card
    d.line([(cx0 + 30, cy0 + 202), (cx1 - 30, cy0 + 202)], fill=(*GOLD_MAIN, 145), width=2)

    # Price row
    d.text((cx0 + 32, cy0 + 248), "₹1,750", font=F_SANS_PRICE_OLD, fill=(188, 180, 166, 220), anchor="lm")
    old_bb = d.textbbox((cx0 + 32, cy0 + 248), "₹1,750", font=F_SANS_PRICE_OLD, anchor="lm")
    d.line([(old_bb[0] - 2, cy0 + 250), (old_bb[2] + 4, cy0 + 246)], fill=(235, 110, 110, 240), width=3)

    d.text((old_bb[2] + 24, cy0 + 244), "₹999", font=F_SANS_XL, fill=(*GOLD_LIGHT, 255), anchor="lm")
    price_bb = d.textbbox((old_bb[2] + 24, cy0 + 244), "₹999", font=F_SANS_XL, anchor="lm")
    d.text((price_bb[2] + 16, cy0 + 250), "Incl. GST", font=F_SANS_SM, fill=(*CREAM_SOFT, 225), anchor="lm")

    # Compact order callout on right side of price row
    d.rounded_rectangle((cx1 - 282, cy0 + 220, cx1 - 28, cy0 + 276), radius=28, fill=(*GOLD_MAIN, 34), outline=(*GOLD_LIGHT, 195), width=2)
    d.text((cx1 - 155, cy0 + 248), "ORDER ONLINE", font=F_SANS_XS, fill=(*GOLD_LIGHT, 255), anchor="mm")

    # Website line at bottom of card
    d.text((W / 2, cy0 + 312), "www.ramyafashionsandproducts.in   •   WhatsApp: 95151 89060", font=F_SANS_SM, fill=(*GOLD_LIGHT, 245), anchor="mm")

    # Subtle bottom footer bar
    d.text((W / 2, 1742), "YouTube: @RamyaFashionsBoutique   •   Pan-India Delivery", font=F_SANS_XS, fill=(*CREAM_SOFT, 190), anchor="mm")

    return ov


def prepare_saree_layers(img_path: str) -> tuple[np.ndarray, np.ndarray]:
    """Return (blurred_bg_rgb, crisp_fg_rgb) resized for clean editorial Ken Burns."""
    pil = Image.open(img_path).convert("RGB")
    # Slight luxury color/contrast boost so silk sheen & zari pop
    pil = ImageEnhance.Color(pil).enhance(1.08)
    pil = ImageEnhance.Contrast(pil).enhance(1.05)

    # Full-bleed blurred background
    iw, ih = pil.size
    scale_bg = max(W / iw, H / ih)
    bw, bh = int(round(iw * scale_bg)), int(round(ih * scale_bg))
    bg = pil.resize((bw, bh), Image.Resampling.BILINEAR)
    left = (bw - W) // 2
    top = (bh - H) // 2
    bg = bg.crop((left, top, left + W, top + H))
    bg = bg.filter(ImageFilter.GaussianBlur(radius=34))
    bg_arr = (np.array(bg, dtype=np.float32) * 0.34).astype(np.uint8)

    # Crisp foreground slightly larger than W so Ken Burns zoom/pan stays sharp
    fg_w = int(round(W * 1.12))
    fg_h = int(round(ih * (fg_w / iw)))
    fg = pil.resize((fg_w, fg_h), Image.Resampling.LANCZOS)
    return bg_arr, np.array(fg, dtype=np.uint8)


def compose_saree_frame(bg_rgb: np.ndarray, fg_rgb: np.ndarray, progress: float, mode: int) -> np.ndarray:
    """Smooth Ken Burns framing without chopping off the saree."""
    p = ease_in_out_cubic(progress)
    frame = bg_rgb.copy()

    fh, fw = fg_rgb.shape[:2]
    # Zoom between 1.00 and 1.07 (alternating in/out)
    if mode % 2 == 0:
        scale = 0.90 + 0.065 * p
        shift_x = int(round((p - 0.5) * 28))
        shift_y = int(round((0.5 - p) * 24))
    else:
        scale = 0.965 - 0.065 * p
        shift_x = int(round((0.5 - p) * 28))
        shift_y = int(round((p - 0.5) * 24))

    tw = int(round(fw * scale))
    th = int(round(fh * scale))
    resized = cv2.resize(fg_rgb, (tw, th), interpolation=cv2.INTER_LINEAR)

    # Target vertical placement: center face & kolams cleanly in upper-middle (y ~ 115..1470)
    dst_x = (W - tw) // 2 + shift_x
    dst_y = 105 + shift_y

    # Clip to canvas
    src_x0 = max(0, -dst_x)
    src_y0 = max(0, -dst_y)
    dst_x0 = max(0, dst_x)
    dst_y0 = max(0, dst_y)
    copy_w = min(tw - src_x0, W - dst_x0)
    copy_h = min(th - src_y0, H - dst_y0)

    if copy_w > 0 and copy_h > 0:
        region = resized[src_y0:src_y0 + copy_h, src_x0:src_x0 + copy_w]
        # Feather top & bottom edges smoothly into blurred background
        alpha = np.ones((copy_h, copy_w, 1), dtype=np.float32)
        fade_top = min(56, copy_h // 6)
        fade_bot = min(130, copy_h // 5)
        if fade_top > 0:
            alpha[:fade_top, :, 0] *= np.linspace(0.0, 1.0, fade_top)[:, None]
        if fade_bot > 0:
            alpha[-fade_bot:, :, 0] *= np.linspace(1.0, 0.0, fade_bot)[:, None]
        bg_roi = frame[dst_y0:dst_y0 + copy_h, dst_x0:dst_x0 + copy_w].astype(np.float32)
        blended = region.astype(np.float32) * alpha + bg_roi * (1.0 - alpha)
        frame[dst_y0:dst_y0 + copy_h, dst_x0:dst_x0 + copy_w] = blended.astype(np.uint8)

    return frame


def alpha_composite_np(base_rgb: np.ndarray, overlay_rgba: np.ndarray, opacity: float = 1.0) -> np.ndarray:
    if opacity <= 0.0:
        return base_rgb
    a = (overlay_rgba[:, :, 3:4].astype(np.float32) / 255.0) * opacity
    ov_rgb = overlay_rgba[:, :, :3].astype(np.float32)
    out = base_rgb.astype(np.float32) * (1.0 - a) + ov_rgb * a
    return out.astype(np.uint8)


def generate_luxury_music(duration_sec: float, wav_path: str, slide_starts: list[float]):
    """Synthesize a lush, royalty-free ambient Indian-classical-inspired chime & pad bed."""
    sr = 44100
    n = int(round(duration_sec * sr))
    t = np.linspace(0, duration_sec, n, endpoint=False, dtype=np.float64)

    # Warm tanpura-inspired drone (Sa-Pa-Sa: D2, A2, D3, F#3 subtle shimmer)
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)

    drone_freqs = [
        (73.42, 0.16, 0.00),   # D2
        (110.00, 0.11, 0.45),  # A2
        (146.83, 0.12, 0.90),  # D3
        (220.00, 0.055, 1.35), # A3
        (293.66, 0.032, 2.10), # D4
    ]
    for freq, amp, phase in drone_freqs:
        lfo = 0.72 + 0.28 * np.sin(2 * math.pi * (0.11 + freq * 0.00025) * t + phase)
        sig = amp * lfo * (
            np.sin(2 * math.pi * freq * t + phase)
            + 0.22 * np.sin(2 * math.pi * freq * 2.0 * t + phase * 1.3)
        )
        left += sig * (0.92 + 0.08 * np.sin(2 * math.pi * 0.09 * t + phase))
        right += sig * (0.92 - 0.08 * np.sin(2 * math.pi * 0.09 * t + phase))

    # Gentle luxury bell/harp arpeggio in D major pentatonic (D4, E4, F#4, A4, B4, D5, E5, F#5)
    scale = [293.66, 329.63, 369.99, 440.00, 493.88, 587.33, 659.25, 739.99]

    def add_chime(start_s: float, freq: float, amp: float, decay: float, pan: float):
        i0 = int(round(start_s * sr))
        if i0 >= n:
            return
        dur = min(3.2, duration_sec - start_s)
        length = int(round(dur * sr))
        if length <= 0:
            return
        lt = np.arange(length, dtype=np.float64) / sr
        env = (1.0 - np.exp(-lt * 65.0)) * np.exp(-lt * decay)
        tone = amp * env * (
            np.sin(2 * math.pi * freq * lt)
            + 0.30 * np.sin(2 * math.pi * freq * 2.0 * lt) * np.exp(-lt * 2.2)
            + 0.12 * np.sin(2 * math.pi * freq * 3.0 * lt) * np.exp(-lt * 3.8)
        )
        left[i0:i0 + length] += tone * math.sqrt(1.0 - pan)
        right[i0:i0 + length] += tone * math.sqrt(pan)

    # Opening flourish
    for k, f in enumerate([293.66, 369.99, 440.00, 587.33]):
        add_chime(0.25 + k * 0.42, f, 0.13, 1.35, 0.25 + k * 0.16)

    # Soft shimmer chime on each saree transition
    for idx, st in enumerate(slide_starts):
        f = scale[idx % len(scale)]
        pan = 0.28 + 0.44 * ((idx % 5) / 4.0)
        add_chime(st + 0.06, f, 0.12, 1.45, pan)
        add_chime(st + 1.35, scale[(idx + 2) % len(scale)], 0.06, 1.9, 1.0 - pan)

    # Closing resolution chord
    outro_t = duration_sec - OUTRO_SEC + 0.2
    for k, f in enumerate([293.66, 369.99, 440.00, 587.33, 739.99]):
        add_chime(outro_t + k * 0.32, f, 0.12, 0.85, 0.2 + k * 0.15)

    # Master fade-in & fade-out
    fi = int(sr * 1.4)
    fo = int(sr * 2.4)
    fade = np.ones(n, dtype=np.float64)
    fade[:fi] = np.linspace(0.0, 1.0, fi)
    fade[-fo:] = np.linspace(1.0, 0.0, fo)
    left *= fade
    right *= fade

    # Gentle soft-clip & normalize to -2 dBFS peak
    stereo = np.stack([left, right], axis=-1)
    peak = np.max(np.abs(stereo)) + 1e-9
    stereo = stereo / peak * 0.72

    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(wav_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def main():
    print("Loading metadata and brand assets...")
    with open(META_PATH, "r", encoding="utf-8") as f:
        meta = json.load(f)

    shades = []
    for i in range(1, 16):
        code = f"SSSS-{i:02d}"
        info = meta[code]
        img_path = os.path.join(SAREE_DIR, f"{i}.jpeg")
        shades.append((i, code, info["name"], info["bodyColor"], info["borderColor"], img_path))

    # Calculate timeline with crossfades
    # Scenes: [intro, slide1..slide15, outro]
    durations = [INTRO_SEC] + [SLIDE_SEC] * len(shades) + [OUTRO_SEC]
    scene_starts = []
    cur = 0.0
    for k, d in enumerate(durations):
        scene_starts.append(cur)
        cur += d - (TRANS_SEC if k < len(durations) - 1 else 0.0)
    total_duration = cur
    total_frames = int(round(total_duration * FPS))
    print(f"Timeline: {len(durations)} scenes, total duration = {total_duration:.2f}s ({total_frames} frames @ {FPS} fps)")

    print("Generating royalty-free luxury ambient music bed...")
    generate_luxury_music(total_duration, AUDIO_WAV, scene_starts[1:-1])

    base_bg = create_luxury_bg()
    logo_img = make_circular_logo(330)
    intro_ov = np.array(build_intro_overlay(logo_img))
    outro_ov = np.array(build_outro_overlay(logo_img))
    particles = BokehParticles(count=42, seed=2026)

    print("Preloading saree layers and luxury overlays...")
    slide_data = []
    for idx, code, name, body_hex, border_hex, img_path in shades:
        bg_rgb, fg_rgb = prepare_saree_layers(img_path)
        ov_rgba = np.array(build_slide_overlay(idx, len(shades), code, name, body_hex, border_hex))
        slide_data.append((bg_rgb, fg_rgb, ov_rgba))

    def render_scene(scene_idx: int, local_t: float, global_t: float) -> np.ndarray:
        dur = durations[scene_idx]
        prog = max(0.0, min(1.0, local_t / dur))
        if scene_idx == 0:
            fr = particles.render_onto(base_bg, global_t)
            # Smooth fade-in on intro text
            op = min(1.0, local_t / 0.55)
            return alpha_composite_np(fr, intro_ov, op)
        elif scene_idx == len(durations) - 1:
            fr = particles.render_onto(base_bg, global_t)
            op = min(1.0, local_t / 0.50)
            return alpha_composite_np(fr, outro_ov, op)
        else:
            s_i = scene_idx - 1
            bg_rgb, fg_rgb, ov_rgba = slide_data[s_i]
            fr = compose_saree_frame(bg_rgb, fg_rgb, prog, s_i)
            fr = particles.render_onto(fr, global_t)
            # Gentle card settle
            op = min(1.0, local_t / 0.30)
            return alpha_composite_np(fr, ov_rgba, op)

    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [
        ffmpeg_exe,
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-s", f"{W}x{H}",
        "-pix_fmt", "rgb24",
        "-r", str(FPS),
        "-i", "-",
        "-i", AUDIO_WAV,
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "19",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        "-movflags", "+faststart",
        OUTPUT_MP4,
    ]

    print(f"Encoding video to: {OUTPUT_MP4}")
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

    # Save key preview frames for visual QA
    preview_targets = {
        int(1.8 * FPS): "01_intro.jpg",
        int((scene_starts[1] + 1.4) * FPS): "02_slide_01_olive_bronze.jpg",
        int((scene_starts[7] + 1.4) * FPS): "03_slide_07_rani_pink.jpg",
        int((scene_starts[14] + 1.4) * FPS): "04_slide_14_royal_sapphire.jpg",
        int((scene_starts[-1] + 2.5) * FPS): "05_outro_cta.jpg",
    }

    try:
        for f_idx in range(total_frames):
            gt = f_idx / FPS

            # Find active scene(s)
            active = []
            for s_idx, st in enumerate(scene_starts):
                end = st + durations[s_idx]
                if st <= gt < end:
                    active.append((s_idx, gt - st))

            if len(active) == 1:
                s_idx, lt = active[0]
                frame = render_scene(s_idx, lt, gt)
            elif len(active) >= 2:
                s0, lt0 = active[-2]
                s1, lt1 = active[-1]
                alpha = ease_in_out_cubic(lt1 / TRANS_SEC)
                fr0 = render_scene(s0, lt0, gt)
                fr1 = render_scene(s1, lt1, gt)
                frame = cv2.addWeighted(fr0, 1.0 - alpha, fr1, alpha, 0)
            else:
                frame = render_scene(len(durations) - 1, durations[-1], gt)

            if f_idx in preview_targets:
                p_out = os.path.join(PREVIEW_DIR, preview_targets[f_idx])
                Image.fromarray(frame).save(p_out, quality=92)

            proc.stdin.write(frame.tobytes())

            if (f_idx + 1) % (FPS * 5) == 0 or f_idx == total_frames - 1:
                pct = (f_idx + 1) / total_frames * 100.0
                print(f"  Rendered {f_idx + 1}/{total_frames} frames ({pct:.1f}%)", flush=True)

        proc.stdin.close()
        stderr = proc.stderr.read().decode("utf-8", errors="replace")
        ret = proc.wait()
        if ret != 0:
            print("FFMPEG ERROR:", stderr, file=sys.stderr)
            sys.exit(ret)
    finally:
        if os.path.exists(AUDIO_WAV):
            os.remove(AUDIO_WAV)

    size_mb = os.path.getsize(OUTPUT_MP4) / (1024 * 1024)
    print(f"DONE! Created {OUTPUT_MP4} ({size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
