"""Generate a wardrobe as millimetre-based extrusions and an SVG design sheet."""

import argparse
import json
import math
from dataclasses import asdict, dataclass
from pathlib import Path


@dataclass(frozen=True)
class Size:
    width: int = 2400
    height: int = 2480
    depth: int = 600
    radius: int = 200
    doors: int = 4

    @property
    def end(self):
        return max(420, self.radius + 100)

    @property
    def pitch(self):
        return (self.width - self.end) / self.doors

    def validate(self):
        limits = dict(width=(1200, 4200), height=(1800, 3000), depth=(450, 800),
                      radius=(90, 350), doors=(2, 8))
        for key, value in asdict(self).items():
            low, high = limits[key]
            if type(value) is not int or not low <= value <= high:
                raise ValueError(f"{key} must be an integer in [{low}, {high}]")
        if not 260 <= self.pitch <= 720:
            raise ValueError("Door pitch must be 260–720 mm. Change width or doors.")


def arc(radius, inset=0, steps=24):
    """Sample concentric quarter circles about (radius, radius)."""
    r = radius - inset
    for i in range(steps + 1):
        angle = i * math.pi / (2 * steps)
        yield (radius - r * math.cos(angle), radius - r * math.sin(angle))


def generate(s):
    s.validate()
    w, h, d, r, end = s.width, s.height, s.depth, s.radius, s.end
    parts = []

    def add(name, finish, z, height, points):
        outline = [[round(x, 3), round(y, 3)] for x, y in points]
        parts.append(dict(name=name, finish=finish, z=z, height=height, xy=outline))

    def box(name, finish, x1, y1, x2, y2, z, height):
        add(name, finish, z, height, [(x1, y1), (x2, y1), (x2, y2), (x1, y2)])

    def curved(x, inset=0):
        return [(inset, d), *arc(r, inset), (x, inset), (x, d)]

    add("Plinth", "base", 0, 75, curved(w - 20, 35))
    add("Cap", "ivory", h - 30, 30, curved(w))
    low, high = round(h * 0.34), round(h * 0.72)
    for label, bottom, top in [("Lower", 75, low), ("Upper", high, h - 30)]:
        add(label + " core", "oak", bottom, top - bottom, curved(end - 2, 22))
        shell = [(0, d), *arc(r), (end - 2, 0), (end - 2, 20),
                 *reversed(list(arc(r, 20))), (20, d)]
        add(label + " curved front", "ivory", bottom + 2, top - bottom - 4, shell)
    box("Niche back", "oak", 0, d - 18, end, d, low + 20, high - low - 40)
    add("Niche sill", "oak", low, 20, curved(end))
    add("Niche head", "oak", high - 20, 20, curved(end))
    shelf = [(0, d - 18), *arc(r), (end, 0), (end, d - 18)]
    add("Niche shelf", "oak", (low + high) // 2 - 10, 20, shelf)
    box("Body", "base", end, 22, w, d, 75, h - 105)
    for i in range(s.doors):
        x1, x2 = end + i * s.pitch + 2, end + (i + 1) * s.pitch - 2
        box(f"Door {i + 1}", "ivory", x1, 0, x2, 20, 77, h - 109)
        x = x1 + 32 if i % 2 else x2 - 32
        box(f"Pull {i + 1}", "brass", x - 6, -20, x + 6, 0, 950, 220)
    return dict(schema="wardrobe-1", unit="mm", parameters=asdict(s), parts=parts)


def preview(s):
    """Draw a front elevation and plan at the same scale."""
    s.validate()
    w, h, d, r, end = s.width, s.height, s.depth, s.radius, s.end
    k = min(640 / w, 664 / (h + d))
    x0, y0 = 418 + (640 - w * k) / 2, 408 + (664 - (h + d) * k) / 2
    low, high = round(h * 0.34), round(h * 0.72)
    svg = [f'''<svg xmlns="http://www.w3.org/2000/svg" width="1140" height="850" viewBox="0 0 1140 850">
<title>Wardrobe / elevation and plan in millimetres</title>
<defs>
 <linearGradient id="curve"><stop stop-color="#bdb29c"/><stop offset=".7" stop-color="#f6f1e7"/><stop offset="1" stop-color="#ede7d9"/></linearGradient>
 <linearGradient id="wood" x2="0" y2="1"><stop stop-color="#825e48"/><stop offset="1" stop-color="#cf9e6e"/></linearGradient>
</defs>
<rect width="1140" height="850" fill="#f7f5ee"/>
<rect width="352" height="850" fill="#153e3a"/>
<g font-family="Arial, sans-serif" fill="#faf6eb">
<text x="40" y="78" font-size="16" letter-spacing="3" fill="#e4ba85">01   /   JOINERY</text>
<text x="40" y="174" font-size="48">Radius</text>
<text x="40" y="232" font-size="48">Wardrobe</text>
<text x="40" y="280" font-size="17" fill="#c6dbd2">Elevation + plan     /     mm</text>
<path stroke="#74978a" d="M40 326 H312 M40 714 H312"/>''']
    for i, (name, value) in enumerate(asdict(s).items()):
        y = 391 + 65 * i
        svg.append(f'<text x="40" y="{y}" font-size="20">{name.title()}</text>'
                   f'<text x="310" y="{y}" text-anchor="end" font-size="23">{value}</text>')
    svg.append(f'''<text x="40" y="785" font-size="15" letter-spacing="2">PYTHON    /    SKETCHUP</text>
</g>
<g transform="translate({x0:.2f} {y0 + k * h - 340:.2f}) scale({k:.5f} {-k:.5f})" stroke="#635f52" stroke-width="3" fill="#ede7d9">
 <rect width="{w}" height="{h - 75}" y="75"/>
 <rect width="{w - 55}" height="75" x="35" fill="#817562"/>
 <rect width="{r}" height="{h - 75}" y="75" fill="url(#curve)" stroke="none"/>
 <path d="M0 {h-30} H{w} M{end} 75 V{h-30}" fill="none"/>
 <rect y="{low}" width="{end}" height="{high-low}" fill="url(#wood)"/>
 <path d="M0 {low+10} H{end} M0 {(high+low)//2} H{end} M0 {high-10} H{end}" stroke="#e3bb90" stroke-width="20"/>''')
    for i in range(s.doors):
        x = end + s.pitch * i
        handle = x + (34 if i % 2 else s.pitch - 34)
        svg.append(f'<rect x="{x+2:.2f}" width="{s.pitch-4:.2f}" y="77" height="{h-109}"/>'
                   f'<path d="M{handle:.2f} 950 v220" stroke="#986632" stroke-width="14"/>')
    svg.append(f'''</g>
<g transform="translate({x0:.2f} {y0 + k * (h+d) - 284:.2f}) scale({k:.5f} {-k:.5f})" fill="#e6ddcc" stroke="#635f52" stroke-width="4">
 <path d="M0 {d} V{r} A{r} {r} 0 0 1 {r} 0 H{w} V{d} Z"/>
 <path d="M{end} 0 V{d} M{r} 0 V{r} H0" fill="none" stroke-dasharray="14 9"/>
</g>
<text font-family="Arial, sans-serif" font-size="17" fill="#153e3a" x="{x0:.2f}" y="{y0 + k * (h+d) - 246:.2f}">R {r}   /   {end} mm end unit</text>
</svg>''')
    return "\n".join(svg) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name, value in asdict(Size()).items():
        parser.add_argument("--" + name, type=int, default=value)
    parser.add_argument("--out", type=Path, default=Path("output"))
    args = vars(parser.parse_args())
    out = args.pop("out")
    size = Size(**args)
    try:
        model = generate(size)
    except ValueError as exc:
        parser.error(str(exc))
    out.mkdir(parents=True, exist_ok=True)
    (out / "wardrobe.json").write_text(json.dumps(model, indent=2), encoding="utf-8")
    (out / "preview.svg").write_text(preview(size), encoding="utf-8")
    print(f"{len(model['parts'])} parts written to {out}")


if __name__ == "__main__":
    main()
