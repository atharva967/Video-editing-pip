"""Build props/pellucid-explainer.json from vo_durations.json. Camera rects are [x, y, width] in the 3200x1800 shots."""
import json, pathlib
here = pathlib.Path(__file__).parent
d = json.load(open(here / "vo_durations.json"))
PAD = 0.45
S = [
 ("s01", None, [("01-landing", 0)], [0, 0, 3200], [500, 150, 2200],
  "Every P&ID hides an afternoon of work: tagging equipment, tracing lines, building the instrument index, checking for missing relief valves."),
 ("s02", "Extract", [("05-summary", 0)], [0, 0, 3200], [540, 110, 2140],
  "Pellucid reads the drawing for you. Upload a dense ISA-5.1 P&ID and in seconds every unit, line, instrument and safety device is catalogued and scored."),
 ("s03", "Extract", [("05-summary", 0)], [440, 400, 2240], [440, 560, 2240],
  "It runs a first HAZOP-lite safety pass, flagging what to verify before you sign off. Like a knock-out drum with no relief device."),
 ("s04", "Extract", [("06-registers", 0)], [300, 0, 2600], [540, 60, 2140],
  "Your equipment list, line list and instrument index are ready to export to CSV."),
 ("s05", "Understand", [("10-graph", 0), ("21-r101-details", 1.8)], [0, 0, 3200], [1240, 90, 1960],
  "Then the drawing becomes a living process graph. Click the reactor to see its service, connections, instruments and safety devices."),
 ("s06", "Understand", [("30-trace-down", 0)], [600, 380, 2240], [700, 520, 1940],
  "Trace upstream or downstream in one click."),
 ("s07", "Understand", [("22-r101-xray", 0)], [0, 150, 2400], [0, 330, 1940],
  "Every item is grounded to the original sheet with a confidence score, so you can verify it on sight."),
 ("s08", "Understand", [("31-ask-typed", 0), ("32-ask-answer", 2.2)], [560, 40, 2080], [660, 70, 1920],
  "Or just ask: “What feeds R-101?” Pellucid answers straight from the graph."),
 ("s09", "Monitor", [(f"33-live-{i}", i * 0.5) for i in range(4)] + [(f"34-anom-{i}", 2.0 + i * 0.55) for i in range(6)],
  [1280, 150, 1920], [1280, 720, 1920],
  "Stream live telemetry, trip an anomaly, and watch the safety engine log the incident."),
 ("s10", None, [("01-landing", 0)], [0, 0, 3200], [0, 0, 3200], "Pellucid. See the process, not the paper."),
]
scenes = []
for key, chip, frames, a, b, cap in S:
    sc = {"vo": key, "dur": round(d[key] + PAD, 2), "caption": cap, "frames": [{"img": i, "at": t} for i, t in frames], "from": a, "to": b}
    if chip: sc["chip"] = chip
    if key == "s09": sc["capTop"] = True
    if key == "s10": sc["end"] = True; sc["dur"] = round(d[key] + 1.2, 2)
    scenes.append(sc)
props = {"fps": 30, "lead": 0.4, "music": "music/pumpupthemind-creative-technology-showreel-241274.mp3", "scenes": scenes}
out = here.parent / "props" / "pellucid-explainer.json"
json.dump(props, open(out, "w"), indent=1, ensure_ascii=False)
print(out, "total", round(0.4 + sum(s["dur"] for s in scenes) + 0.8, 1), "s")
