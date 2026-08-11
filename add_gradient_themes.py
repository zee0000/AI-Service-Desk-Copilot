from pathlib import Path

html_file = Path("src/sidepanel/sidepanel.html")
css_file = Path("src/sidepanel/sidepanel.css")

# =========================================================
# HTML THEME OPTIONS
# =========================================================

html = html_file.read_text(encoding="utf-8")

marker = '''              <option value="midnight">🌌 Midnight Neon</option>'''

new_options = '''

              <option value="aurora">🌈 Aurora Gradient</option>

              <option value="ocean-sunset">🌊 Ocean Sunset</option>

              <option value="nebula">💜 Nebula</option>

              <option value="emerald">💎 Emerald</option>

              <option value="solar-flare">🔥 Solar Flare</option>

              <option value="royal-sapphire">💠 Royal Sapphire</option>'''

if 'value="aurora"' not in html:
    if marker not in html:
        raise SystemExit("ERROR: Midnight theme option was not found.")

    html = html.replace(
        marker,
        marker + new_options,
        1
    )

    html_file.write_text(html, encoding="utf-8")
    print("✓ Added 6 gradient themes to theme selector.")
else:
    print("✓ Gradient theme options already exist.")


# =========================================================
# CSS THEMES
# =========================================================

css = css_file.read_text(encoding="utf-8")

themes = r'''

/* ==========================================================
   PREMIUM GRADIENT THEMES
   ========================================================== */


/* ==========================================================
   AURORA
   ========================================================== */

[data-theme="aurora"] {
  --bg: #eef2ff;
  --surface: #ffffff;
  --surface2: #f5f7ff;

  --header: #6366f1;
  --primary: #6366f1;
  --primaryHover: #4f46e5;

  --text: #172033;
  --text2: #64748b;
  --border: #d9def7;

  --gradient-main:
    linear-gradient(
      135deg,
      #06b6d4 0%,
      #6366f1 48%,
      #8b5cf6 100%
    );

  --gradient-soft:
    linear-gradient(
      135deg,
      #ecfeff 0%,
      #eef2ff 50%,
      #f5f3ff 100%
    );

  --gradient-button:
    linear-gradient(
      135deg,
      #06b6d4,
      #6366f1,
      #8b5cf6
    );
}


/* ==========================================================
   OCEAN SUNSET
   ========================================================== */

[data-theme="ocean-sunset"] {
  --bg: #eefcfb;
  --surface: #ffffff;
  --surface2: #f4fbff;

  --header: #0f766e;
  --primary: #0f766e;
  --primaryHover: #115e59;

  --text: #16313a;
  --text2: #5f737d;
  --border: #cce8e7;

  --gradient-main:
    linear-gradient(
      135deg,
      #06b6d4 0%,
      #0f766e 42%,
      #7c3aed 72%,
      #ec4899 100%
    );

  --gradient-soft:
    linear-gradient(
      135deg,
      #ecfeff 0%,
      #f0fdfa 50%,
      #fdf2f8 100%
    );

  --gradient-button:
    linear-gradient(
      135deg,
      #06b6d4,
      #0f766e,
      #7c3aed
    );
}


/* ==========================================================
   NEBULA
   ========================================================== */

[data-theme="nebula"] {
  --bg: #f5f0ff;
  --surface: #ffffff;
  --surface2: #faf7ff;

  --header: #7c3aed;
  --primary: #7c3aed;
  --primaryHover: #6d28d9;

  --text: #24133f;
  --text2: #725b91;
  --border: #e4d8f7;

  --gradient-main:
    linear-gradient(
      135deg,
      #4c1d95 0%,
      #7c3aed 45%,
      #c026d3 75%,
      #ec4899 100%
    );

  --gradient-soft:
    linear-gradient(
      135deg,
      #f5f3ff 0%,
      #faf5ff 50%,
      #fdf2f8 100%
    );

  --gradient-button:
    linear-gradient(
      135deg,
      #6366f1,
      #8b5cf6,
      #c026d3
    );
}


/* ==========================================================
   EMERALD
   ========================================================== */

[data-theme="emerald"] {
  --bg: #ecfdf5;
  --surface: #ffffff;
  --surface2: #f3fdf8;

  --header: #059669;
  --primary: #059669;
  --primaryHover: #047857;

  --text: #12352b;
  --text2: #5d766d;
  --border: #cce9dc;

  --gradient-main:
    linear-gradient(
      135deg,
      #059669 0%,
      #10b981 45%,
      #14b8a6 75%,
      #06b6d4 100%
    );

  --gradient-soft:
    linear-gradient(
      135deg,
      #ecfdf5 0%,
      #f0fdfa 50%,
      #ecfeff 100%
    );

  --gradient-button:
    linear-gradient(
      135deg,
      #059669,
      #10b981,
      #06b6d4
    );
}


/* ==========================================================
   SOLAR FLARE
   ========================================================== */

[data-theme="solar-flare"] {
  --bg: #fff7ed;
  --surface: #ffffff;
  --surface2: #fffaf5;

  --header: #ea580c;
  --primary: #ea580c;
  --primaryHover: #c2410c;

  --text: #3b1d12;
  --text2: #7c6257;
  --border: #f4d5bf;

  --gradient-main:
    linear-gradient(
      135deg,
      #f97316 0%,
      #ef4444 45%,
      #ec4899 75%,
      #8b5cf6 100%
    );

  --gradient-soft:
    linear-gradient(
      135deg,
      #fff7ed 0%,
      #fff1f2 50%,
      #fdf2f8 100%
    );

  --gradient-button:
    linear-gradient(
      135deg,
      #f97316,
      #ef4444,
      #ec4899
    );
}


/* ==========================================================
   ROYAL SAPPHIRE
   ========================================================== */

[data-theme="royal-sapphire"] {
  --bg: #eef2ff;
  --surface: #ffffff;
  --surface2: #f5f7ff;

  --header: #4338ca;
  --primary: #4f46e5;
  --primaryHover: #3730a3;

  --text: #182047;
  --text2: #626b91;
  --border: #d8ddf5;

  --gradient-main:
    linear-gradient(
      135deg,
      #1d4ed8 0%,
      #4338ca 45%,
      #7c3aed 75%,
      #a855f7 100%
    );

  --gradient-soft:
    linear-gradient(
      135deg,
      #eff6ff 0%,
      #eef2ff 50%,
      #f5f3ff 100%
    );

  --gradient-button:
    linear-gradient(
      135deg,
      #2563eb,
      #4f46e5,
      #7c3aed
    );
}


/* ==========================================================
   THEME-AWARE REPORTS
   ========================================================== */

.reports-dashboard {
  background: var(--surface);
  color: var(--text);
}

.reports-header {
  background: var(--gradient-soft);
  border-color: var(--border);
}

.reports-icon {
  background: var(--gradient-main);
  color: #ffffff;
}

.reports-title {
  color: var(--text);
}

.reports-subtitle {
  color: var(--text2);
}

.reports-generate-btn {
  background: var(--gradient-button);
  color: #ffffff;
}

.reports-generate-btn:hover {
  filter: brightness(1.06);
}

.report-option {
  background: var(--surface);
  border-color: var(--border);
  color: var(--text);
}

.report-option-icon {
  background: var(--surface2);
}

.report-option-title {
  color: var(--text);
}

.report-option-description {
  color: var(--text2);
}


/* ==========================================================
   THEME-AWARE DASHBOARD CARDS
   ========================================================== */

.dashboard-card {
  background: var(--surface);
  color: var(--text);
  border-color: var(--border);
}

.dashboard-card-header {
  border-color: var(--border);
}

.dashboard-card-title {
  color: var(--text);
}


[data-theme="aurora"] .dashboard-card-header,
[data-theme="ocean-sunset"] .dashboard-card-header,
[data-theme="nebula"] .dashboard-card-header,
[data-theme="emerald"] .dashboard-card-header,
[data-theme="solar-flare"] .dashboard-card-header,
[data-theme="royal-sapphire"] .dashboard-card-header {
  background: var(--gradient-soft);
}
'''

# Use a unique marker so the script is safely repeatable.
if '[data-theme="aurora"]' not in css:
    css += themes
    css_file.write_text(css, encoding="utf-8")
    print("✓ Added premium gradient CSS themes.")
else:
    print("✓ Gradient CSS themes already exist.")

print("")
print("Done.")
print("New themes:")
print("  🌈 Aurora Gradient")
print("  🌊 Ocean Sunset")
print("  💜 Nebula")
print("  💎 Emerald")
print("  🔥 Solar Flare")
print("  💠 Royal Sapphire")
