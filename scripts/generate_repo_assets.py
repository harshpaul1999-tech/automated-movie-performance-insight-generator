from pathlib import Path
from textwrap import wrap

from PIL import Image, ImageDraw, ImageFont


ROOT = Path("/Users/harshpaul/Documents/Movies1")
OUT_DIR = ROOT / "docs" / "screenshots"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def font(size: int, bold: bool = False):
    candidates = []
    if bold:
        candidates = [
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
            "/System/Library/Fonts/Supplemental/Helvetica.ttc",
        ]
    else:
        candidates = [
            "/System/Library/Fonts/Supplemental/Arial.ttf",
            "/System/Library/Fonts/Supplemental/Helvetica.ttc",
        ]
    for candidate in candidates:
        try:
            return ImageFont.truetype(candidate, size)
        except OSError:
            continue
    return ImageFont.load_default()


TITLE_FONT = font(42, bold=True)
SUBTITLE_FONT = font(24, bold=True)
BODY_FONT = font(20)
SMALL_FONT = font(16)


def draw_wrapped(draw, text, xy, width_chars, fill, body_font):
    x, y = xy
    for line in wrap(text, width_chars):
        draw.text((x, y), line, font=body_font, fill=fill)
        y += int(body_font.size * 1.45)
    return y


def make_workflow_visual():
    image = Image.new("RGB", (1600, 900), "#F5F1E8")
    draw = ImageDraw.Draw(image)

    draw.rounded_rectangle((40, 30, 1560, 870), radius=30, fill="#FFF9EE", outline="#DCCFB9", width=3)
    draw.text((80, 70), "n8n + GenAI Workflow Overview", font=TITLE_FONT, fill="#1D2935")
    draw.text((80, 130), "Dashboard Metrics -> GenAI Profit Insights", font=SUBTITLE_FONT, fill="#0C6C67")

    nodes = [
        ("Daily/Weekly Trigger", 90, 250, "#E5F3F1"),
        ("Analysis Settings", 340, 250, "#F6EFD7"),
        ("Read Dashboard File", 590, 250, "#EAF0FA"),
        ("Inspect Source File", 840, 250, "#FCE8E6"),
        ("Structured / XML / Image Branch", 1090, 250, "#EFE7FA"),
        ("Generate AI Insights", 340, 500, "#DFF4E8"),
        ("Format Delivery Message", 650, 500, "#E9F0FB"),
        ("Email Recipient", 960, 500, "#FFF0DB"),
        ("Send Email", 1270, 500, "#F9E1E6"),
    ]

    box_w = 210
    box_h = 90
    for label, x, y, fill in nodes:
        draw.rounded_rectangle((x, y, x + box_w, y + box_h), radius=22, fill=fill, outline="#51606B", width=2)
        lines = wrap(label, 18)
        start_y = y + 18
        for line in lines:
            text_w = draw.textbbox((0, 0), line, font=BODY_FONT)[2]
            draw.text((x + (box_w - text_w) / 2, start_y), line, font=BODY_FONT, fill="#1D2935")
            start_y += 26

    arrows = [
        ((300, 295), (340, 295)),
        ((550, 295), (590, 295)),
        ((800, 295), (840, 295)),
        ((1050, 295), (1090, 295)),
        ((1195, 340), (445, 500)),
        ((550, 545), (650, 545)),
        ((860, 545), (960, 545)),
        ((1170, 545), (1270, 545)),
    ]

    for start, end in arrows:
        draw.line([start, end], fill="#0C6C67", width=5)
        draw.polygon(
            [
                (end[0], end[1]),
                (end[0] - 18, end[1] - 10),
                (end[0] - 18, end[1] + 10),
            ],
            fill="#0C6C67",
        )

    notes_x = 90
    notes_y = 680
    draw.text((notes_x, notes_y), "Key Logic", font=SUBTITLE_FONT, fill="#1D2935")
    bullet_points = [
        "Supports CSV, XLSX, XLS, ODS, XML, and dashboard images.",
        "Profiles structured data, then sends a business-ready prompt to Groq GenAI.",
        "Produces plain-English performance summary, success patterns, failure patterns, and future investment actions.",
        "Runs manually or on schedule and delivers the result by email.",
    ]
    y = notes_y + 45
    for point in bullet_points:
        draw.text((notes_x, y), "- " + point, font=BODY_FONT, fill="#33414C")
        y += 34

    image.save(OUT_DIR / "workflow-overview.png")


def make_output_visual():
    image = Image.new("RGB", (1500, 950), "#F4EFE6")
    draw = ImageDraw.Draw(image)

    draw.rounded_rectangle((60, 45, 1440, 905), radius=28, fill="#FFF9F0", outline="#D8CDBA", width=3)
    draw.text((100, 80), "Sample Output Email", font=TITLE_FONT, fill="#1D2935")
    draw.text((100, 145), "Subject: Dashboard Performance Review Profit Insight Report", font=SUBTITLE_FONT, fill="#0C6C67")

    card = (100, 210, 1400, 850)
    draw.rounded_rectangle(card, radius=24, fill="#FFFFFF", outline="#D8DEE7", width=2)

    sections = [
        ("Headline", "Revenue growth is being driven by a small number of high-efficiency segments, while weaker segments are absorbing budget without proportional return."),
        ("Success Patterns", "Email/CRM and repeat-customer segments consistently deliver stronger margin quality, indicating that future investment should favor retention-led growth."),
        ("Failure Patterns", "Underperforming paid channels show lower conversion efficiency and weaker profit contribution, suggesting a budget reallocation opportunity."),
        ("Actionable Insights", "Shift spend toward high-margin channels, cut low-yield campaigns, and test smaller controlled budgets before scaling new investments."),
        ("Next Steps", "1. Reallocate budget to top-performing channels. 2. Add margin and cost fields to every dashboard export. 3. Review weekly trigger output with finance and growth teams."),
    ]

    y = 250
    for heading, text in sections:
        draw.text((135, y), heading, font=SUBTITLE_FONT, fill="#1D2935")
        y += 34
        y = draw_wrapped(draw, text, (135, y), 82, "#384550", BODY_FONT)
        y += 26

    footer = "Generated by n8n + Groq GenAI from dashboard source metrics"
    draw.text((100, 875), footer, font=SMALL_FONT, fill="#6A7782")

    image.save(OUT_DIR / "sample-output.png")


if __name__ == "__main__":
    make_workflow_visual()
    make_output_visual()
    print(f"Created assets in {OUT_DIR}")
