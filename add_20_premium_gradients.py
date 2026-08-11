from pathlib import Path
from datetime import datetime
import shutil

HTML = Path("src/sidepanel/sidepanel.html")
CSS = Path("src/sidepanel/sidepanel.css")

if not HTML.exists():
    raise SystemExit("ERROR: src/sidepanel/sidepanel.html not found")

if not CSS.exists():
    raise SystemExit("ERROR: src/sidepanel/sidepanel.css not found")

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

html_backup = HTML.with_name(
    f"sidepanel.html.backup_20_gradients_{timestamp}"
)

css_backup = CSS.with_name(
    f"sidepanel.css.backup_20_gradients_{timestamp}"
)

shutil.copy2(HTML, html_backup)
shutil.copy2(CSS, css_backup)

html = HTML.read_text(encoding="utf-8")
css = CSS.read_text(encoding="utf-8")


# =========================================================
# 20 PREMIUM GRADIENT THEMES
# =========================================================

themes = [
    {
        "value": "galaxy",
        "label": "🌌 Galaxy",
        "main": "#0F172A, #4C1D95, #DB2777",
        "soft": "#F5F3FF, #EEF2FF, #FDF2F8",
        "button": "#1E1B4B, #6D28D9, #DB2777",
        "bg": "#F5F3FF",
        "surface2": "#FAF8FF",
        "header": "#6D28D9",
        "primary": "#7C3AED",
        "hover": "#6D28D9",
        "text": "#21133D",
        "text2": "#6B5B82",
        "border": "#E5D8F5",
    },

    {
        "value": "peacock",
        "label": "🦚 Peacock",
        "main": "#0F766E, #06B6D4, #2563EB",
        "soft": "#ECFEFF, #F0FDFA, #EFF6FF",
        "button": "#0F766E, #06B6D4, #2563EB",
        "bg": "#EFFBFC",
        "surface2": "#F4FDFF",
        "header": "#0F766E",
        "primary": "#0F766E",
        "hover": "#115E59",
        "text": "#12343A",
        "text2": "#5B737B",
        "border": "#CBE7EA",
    },

    {
        "value": "crystal",
        "label": "💎 Crystal",
        "main": "#06B6D4, #BAE6FD, #8B5CF6",
        "soft": "#ECFEFF, #F0F9FF, #F5F3FF",
        "button": "#06B6D4, #60A5FA, #8B5CF6",
        "bg": "#F0FAFF",
        "surface2": "#F8FCFF",
        "header": "#0284C7",
        "primary": "#0EA5E9",
        "hover": "#0284C7",
        "text": "#172B3A",
        "text2": "#617386",
        "border": "#CDE7F5",
    },

    {
        "value": "sunrise",
        "label": "🌅 Sunrise",
        "main": "#F97316, #FB7185, #EC4899, #7C3AED",
        "soft": "#FFF7ED, #FFF1F2, #FDF2F8",
        "button": "#F97316, #EC4899, #7C3AED",
        "bg": "#FFF7F2",
        "surface2": "#FFF9F7",
        "header": "#EA580C",
        "primary": "#F97316",
        "hover": "#EA580C",
        "text": "#3B1C1A",
        "text2": "#795B58",
        "border": "#F5D6CE",
    },

    {
        "value": "deep-ocean",
        "label": "🌊 Deep Ocean",
        "main": "#0F172A, #0F766E, #06B6D4",
        "soft": "#ECFEFF, #F0FDFA, #F1F5F9",
        "button": "#0F172A, #0F766E, #06B6D4",
        "bg": "#EFF8FA",
        "surface2": "#F5FBFC",
        "header": "#0F766E",
        "primary": "#0F766E",
        "hover": "#115E59",
        "text": "#102C35",
        "text2": "#60747B",
        "border": "#CBE3E7",
    },

    {
        "value": "neon-city",
        "label": "🌃 Neon City",
        "main": "#020617, #2563EB, #EC4899",
        "soft": "#F1F5FF, #EEF2FF, #FDF2F8",
        "button": "#111827, #2563EB, #EC4899",
        "bg": "#F3F5FA",
        "surface2": "#F8F9FC",
        "header": "#2563EB",
        "primary": "#2563EB",
        "hover": "#1D4ED8",
        "text": "#172033",
        "text2": "#606B80",
        "border": "#D9DEEA",
    },

    {
        "value": "rose-gold",
        "label": "🌹 Rose Gold",
        "main": "#BE123C, #EC4899, #FDE68A",
        "soft": "#FFF1F2, #FDF2F8, #FFFBEB",
        "button": "#BE123C, #EC4899, #F59E0B",
        "bg": "#FFF7F8",
        "surface2": "#FFF9FA",
        "header": "#BE123C",
        "primary": "#E11D48",
        "hover": "#BE123C",
        "text": "#3F1B28",
        "text2": "#7A5A68",
        "border": "#F1D5DC",
    },

    {
        "value": "grape-luxe",
        "label": "🍇 Grape Luxe",
        "main": "#312E81, #7C3AED, #D946EF",
        "soft": "#EEF2FF, #F5F3FF, #FDF4FF",
        "button": "#312E81, #7C3AED, #D946EF",
        "bg": "#F5F2FF",
        "surface2": "#FAF8FF",
        "header": "#6D28D9",
        "primary": "#7C3AED",
        "hover": "#6D28D9",
        "text": "#281B43",
        "text2": "#705E8A",
        "border": "#E2D8F4",
    },

    {
        "value": "emerald-luxe",
        "label": "🌲 Emerald Luxe",
        "main": "#064E3B, #059669, #14B8A6",
        "soft": "#ECFDF5, #F0FDFA, #ECFEFF",
        "button": "#064E3B, #059669, #14B8A6",
        "bg": "#EFFBF6",
        "surface2": "#F5FCF9",
        "header": "#047857",
        "primary": "#059669",
        "hover": "#047857",
        "text": "#12382E",
        "text2": "#5C766C",
        "border": "#CBE6DB",
    },

    {
        "value": "inferno",
        "label": "🔥 Inferno",
        "main": "#991B1B, #EF4444, #F97316, #F59E0B",
        "soft": "#FFF5F5, #FFF7ED, #FFFBEB",
        "button": "#991B1B, #EF4444, #F97316",
        "bg": "#FFF8F4",
        "surface2": "#FFFAF7",
        "header": "#DC2626",
        "primary": "#EF4444",
        "hover": "#DC2626",
        "text": "#3D1B16",
        "text2": "#7A5E57",
        "border": "#F2D4CB",
    },

    {
        "value": "arctic-aurora",
        "label": "🧊 Arctic Aurora",
        "main": "#38BDF8, #06B6D4, #34D399, #8B5CF6",
        "soft": "#F0F9FF, #ECFEFF, #ECFDF5, #F5F3FF",
        "button": "#0EA5E9, #06B6D4, #10B981, #8B5CF6",
        "bg": "#F1FBFC",
        "surface2": "#F7FDFF",
        "header": "#0891B2",
        "primary": "#06B6D4",
        "hover": "#0891B2",
        "text": "#12343C",
        "text2": "#60767D",
        "border": "#CDE7EA",
    },

    {
        "value": "tropical",
        "label": "🌺 Tropical",
        "main": "#059669, #14B8A6, #FB7185",
        "soft": "#ECFDF5, #F0FDFA, #FFF1F2",
        "button": "#059669, #14B8A6, #FB7185",
        "bg": "#F1FBF7",
        "surface2": "#F8FCFA",
        "header": "#059669",
        "primary": "#10B981",
        "hover": "#047857",
        "text": "#17372C",
        "text2": "#61776D",
        "border": "#CEE5DA",
    },

    {
        "value": "lavender-sky",
        "label": "🪻 Lavender Sky",
        "main": "#C4B5FD, #8B5CF6, #38BDF8",
        "soft": "#F5F3FF, #FAF5FF, #F0F9FF",
        "button": "#8B5CF6, #7C3AED, #38BDF8",
        "bg": "#F7F4FF",
        "surface2": "#FBFAFF",
        "header": "#7C3AED",
        "primary": "#8B5CF6",
        "hover": "#7C3AED",
        "text": "#2B2145",
        "text2": "#716585",
        "border": "#E2D9F2",
    },

    {
        "value": "bordeaux-luxe",
        "label": "🍷 Bordeaux Luxe",
        "main": "#4C0519, #881337, #E11D48",
        "soft": "#FFF1F2, #FFF5F6, #FDF2F8",
        "button": "#4C0519, #881337, #E11D48",
        "bg": "#FFF6F7",
        "surface2": "#FFFAFA",
        "header": "#881337",
        "primary": "#9F1239",
        "hover": "#881337",
        "text": "#3C1724",
        "text2": "#785A66",
        "border": "#EFD5DC",
    },

    {
        "value": "electric-storm",
        "label": "⚡ Electric Storm",
        "main": "#172554, #2563EB, #06B6D4, #8B5CF6",
        "soft": "#EFF6FF, #ECFEFF, #F5F3FF",
        "button": "#172554, #2563EB, #06B6D4, #7C3AED",
        "bg": "#F0F6FC",
        "surface2": "#F7FAFF",
        "header": "#2563EB",
        "primary": "#2563EB",
        "hover": "#1D4ED8",
        "text": "#17243D",
        "text2": "#5F6E84",
        "border": "#D5E0F0",
    },

    {
        "value": "obsidian-glow",
        "label": "🖤 Obsidian Glow",
        "main": "#020617, #111827, #312E81, #4C1D95",
        "soft": "#F1F3FA, #EEF2FF, #F5F3FF",
        "button": "#020617, #312E81, #4C1D95",
        "bg": "#F2F3F8",
        "surface2": "#F8F8FC",
        "header": "#312E81",
        "primary": "#4F46E5",
        "hover": "#4338CA",
        "text": "#1B1D2B",
        "text2": "#62667B",
        "border": "#D9DBE6",
    },

    {
        "value": "moonlight",
        "label": "🌙 Moonlight",
        "main": "#334155, #4F46E5, #94A3B8",
        "soft": "#F1F5F9, #EEF2FF, #F8FAFC",
        "button": "#334155, #4F46E5, #64748B",
        "bg": "#F2F5F9",
        "surface2": "#F8FAFC",
        "header": "#475569",
        "primary": "#4F46E5",
        "hover": "#4338CA",
        "text": "#1E293B",
        "text2": "#64748B",
        "border": "#D7DEE8",
    },

    {
        "value": "amber-glow",
        "label": "🧡 Amber Glow",
        "main": "#FDE047, #F59E0B, #F97316, #DC2626",
        "soft": "#FEFCE8, #FFF7ED, #FFF1F2",
        "button": "#F59E0B, #F97316, #DC2626",
        "bg": "#FFF9ED",
        "surface2": "#FFFDF7",
        "header": "#D97706",
        "primary": "#F59E0B",
        "hover": "#D97706",
        "text": "#3B2610",
        "text2": "#78644A",
        "border": "#F2DFC0",
    },

    {
        "value": "cyber-fusion",
        "label": "🧬 Cyber Fusion",
        "main": "#06B6D4, #2563EB, #7C3AED, #EC4899",
        "soft": "#ECFEFF, #EFF6FF, #F5F3FF, #FDF2F8",
        "button": "#06B6D4, #2563EB, #7C3AED, #EC4899",
        "bg": "#F2F6FC",
        "surface2": "#F9FAFF",
        "header": "#2563EB",
        "primary": "#4F46E5",
        "hover": "#4338CA",
        "text": "#17203A",
        "text2": "#626D86",
        "border": "#D8DEEC",
    },

    {
        "value": "royal-gold",
        "label": "🏆 Royal Gold",
        "main": "#312E81, #4338CA, #7C3AED, #F59E0B",
        "soft": "#EEF2FF, #F5F3FF, #FFFBEB",
        "button": "#312E81, #4338CA, #7C3AED, #F59E0B",
        "bg": "#F5F4FC",
        "surface2": "#FAF9FE",
        "header": "#4338CA",
        "primary": "#6366F1",
        "hover": "#4F46E5",
        "text": "#211D3D",
        "text2": "#69627D",
        "border": "#DDD9EC",
    },
]


# =========================================================
# ADD HTML OPTIONS
# =========================================================

html_marker = '              <option value="royal-sapphire">💠 Royal Sapphire</option>'

if html_marker not in html:
    raise SystemExit(
        "ERROR: Royal Sapphire option was not found. "
        "The existing gradient themes may have changed."
    )

html_options = ""

for theme in themes:
    value = theme["value"]

    if f'value="{value}"' not in html:
        html_options += (
            f'\n\n              <option value="{value}">'
            f'{theme["label"]}</option>'
        )

if html_options:
    html = html.replace(
        html_marker,
        html_marker + html_options,
        1
    )
    HTML.write_text(html, encoding="utf-8")
    print(f"✓ Added {len(themes)} new theme options.")
else:
    print("✓ All 20 theme options already exist.")


# =========================================================
# BUILD CSS
# =========================================================

css_blocks = []

for theme in themes:
    selector = f'[data-theme="{theme["value"]}"]'

    if selector in css:
        print(f"  ✓ CSS already exists: {theme['value']}")
        continue

    block = f"""

/* ==========================================================
   {theme["label"].upper()}
   ========================================================== */

{selector} {{
  --bg: {theme["bg"]};
  --surface: #ffffff;
  --surface2: {theme["surface2"]};

  --header: {theme["header"]};
  --primary: {theme["primary"]};
  --primaryHover: {theme["hover"]};

  --text: {theme["text"]};
  --text2: {theme["text2"]};
  --border: {theme["border"]};

  --gradient-main:
    linear-gradient(
      135deg,
      {theme["main"]}
    );

  --gradient-soft:
    linear-gradient(
      135deg,
      {theme["soft"]}
    );

  --gradient-button:
    linear-gradient(
      135deg,
      {theme["button"]}
    );
}}

"""

    css_blocks.append(block)

if css_blocks:
    css += "\n".join(css_blocks)
    CSS.write_text(css, encoding="utf-8")
    print(f"✓ Added {len(css_blocks)} new CSS themes.")
else:
    print("✓ All 20 CSS themes already exist.")


# =========================================================
# FINAL REPORT
# =========================================================

print()
print("========================================================")
print("20 PREMIUM GRADIENT THEMES")
print("========================================================")

for theme in themes:
    print(f"✓ {theme['label']}")

print()
print(f"HTML backup: {html_backup}")
print(f"CSS backup:  {css_backup}")
print()
print("Next:")
print("  git diff --check")
print("  npm run build")
print("========================================================")
