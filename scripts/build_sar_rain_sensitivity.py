#!/usr/bin/env python3
"""Generate the standalone GEE SAR sensitivity script from the canonical app."""

from hashlib import sha256
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "app/gaza_sentinel_three_epochs.js"
BODY = ROOT / "analysis/sar_rain_sensitivity_body.js"
OUTPUT = ROOT / "analysis/gaza_sar_rain_sensitivity.js"


def between(source, start, end):
    """Use explicit canonical section boundaries; fail if the source changes."""
    if source.count(start) != 1 or source.count(end) != 1:
        raise ValueError(f"Expected unique extraction boundaries: {start!r}, {end!r}")
    begin = source.index(start)
    finish = source.index(end, begin)
    return source[begin:finish].rstrip()


def build():
    raw = BASE.read_bytes()
    source = raw.decode("utf-8")
    digest = sha256(raw).hexdigest()
    chunks = [
        between(source, "var CFG = {", "var pairDefs = ["),
        "// Sensitivity runs keep the canonical dates but pin this track.\n"
        "CFG.s1Pass = 'DESCENDING';\nCFG.s1RelativeOrbit = 94;",
        between(source, "function withDay(img) {", "var s2Base = "),
        between(source, "function s1SearchCollection(ep) {", "var preflight = "),
        between(source, "function onGrid(image) {", "var s2Bands = "),
        BODY.read_text(encoding="utf-8").rstrip(),
    ]
    header = (
        "/*\n * GENERATED FILE — paste the entire file into the GEE Code Editor.\n"
        " * Regenerate: python3 scripts/build_sar_rain_sensitivity.py\n"
        " * Canonical base: app/gaza_sentinel_three_epochs.js\n"
        f" * Base SHA-256: {digest}\n"
        " * Experiment code: analysis/sar_rain_sensitivity_body.js\n"
        " * SAR-only observation-window sensitivity; not attribution of a cause.\n"
        " * Pre-cutoff is the conservative 2026-11-06T00:00:00Z scenario.\n"
        " * Quantitative support includes T0, T1 and BOTH T2 pairs on the same\n"
        " * fixed 20 m grid. All-surface area and 2021 built-up fractional\n"
        " * weights are reported separately with their own denominators. S2 is unused.\n"
        " * T1 is S1A. Both T2 pairs are S1D; A/D calibration is not corrected.\n"
        " * Overlapping pairs are not independent samples. No causal or damage\n"
        " * classification, flood extent, or building count is inferred.\n"
        " * One startup metadata evaluation; one regional reduction/evaluation\n"
        " * per explicit statistics-button click. Map previews stay scale-dependent.\n"
        " */\n\n"
    )
    OUTPUT.write_text(header + "\n\n".join(chunks) + "\n", encoding="utf-8")
    print(f"Generated {OUTPUT.relative_to(ROOT)}; base SHA-256 {digest}")


if __name__ == "__main__":
    build()
