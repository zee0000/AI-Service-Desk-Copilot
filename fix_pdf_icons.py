from pathlib import Path
from datetime import datetime
import re
import shutil

ROOT = Path.cwd()
PDF = ROOT / "src/ai/reports/pdf-report.js"

if not PDF.exists():
    raise SystemExit(f"ERROR: {PDF} not found")

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = PDF.with_name(f"pdf-report.js.backup_icons_{timestamp}")

shutil.copy2(PDF, backup)
print(f"Backup created: {backup}")

text = PDF.read_text(encoding="utf-8")

old = r'''this\.doc\.text\(`\$\{icon\} \$\{title\}`, this\.margin \+ 10, this\.y \+ 1\);'''

new = r'''this.doc.text(title, this.margin + 10, this.y + 1);'''

text2, count = re.subn(old, new, text)

if count == 0:
    raise SystemExit(
        "ERROR: Could not find the PDF emoji heading line.\n"
        "No changes were made to the original file."
    )

PDF.write_text(text2, encoding="utf-8")

print(f"Fixed {count} PDF section-title rendering call.")
print("PDF emojis removed from headings.")
print("Section titles remain intact.")
print()
print("Validation:")
print("  git diff --check")
print("  npm run build")
