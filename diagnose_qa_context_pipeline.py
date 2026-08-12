from pathlib import Path
import re

files = [
    Path("src/sidepanel/sidepanel.js"),
    Path("src/ai/qa/qa-evaluator.js"),
    Path("src/ai/qa/qa-engine.js"),
]

patterns = [
    r"runQAAudioAnalysis",
    r"evaluateQA",
    r"currentQAIncidentContext",
    r"incidentContext",
    r"knowledge",
    r"attachments",
    r"fields",
    r"metadata",
    r"workNotes",
    r"timeline",
    r"communications",
    r"fieldChanges",
    r"buildQAContext",
]

for path in files:
    if not path.exists():
        print(f"\nFILE NOT FOUND: {path}")
        continue

    lines = path.read_text().splitlines()

    print("\n")
    print("=" * 80)
    print(path)
    print("=" * 80)

    matches = []

    for number, line in enumerate(lines, 1):
        for pattern in patterns:
            if re.search(pattern, line, re.I):
                matches.append(number)
                break

    # Remove duplicates while preserving order
    seen = set()
    matches = [
        x for x in matches
        if not (x in seen or seen.add(x))
    ]

    for number in matches:
        start = max(1, number - 3)
        end = min(len(lines), number + 5)

        print(f"\n--- lines {start}-{end} ---")

        for i in range(start, end + 1):
            print(f"{i}: {lines[i-1]}")

print("\n")
print("=" * 80)
print("QA CONTEXT PIPELINE DIAGNOSTIC COMPLETE")
print("=" * 80)
