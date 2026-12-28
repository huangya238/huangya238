import json
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

from wardrobe import Size, generate, preview


class WardrobeTest(unittest.TestCase):
    def test_published_samples_match_generator(self):
        folder = Path(__file__).resolve().parent
        self.assertEqual(json.loads((folder / "wardrobe.json").read_text(encoding="utf-8")),
                         generate(Size()))
        self.assertEqual((folder / "preview.svg").read_text(encoding="utf-8"), preview(Size()))

    def test_examples(self):
        for size in (Size(), Size(2100, 2250, 550, 180, 3), Size(3200, 2600, 650, 300, 5)):
            with self.subTest(size=size):
                data = json.loads(json.dumps(generate(size)))
                self.assertEqual(data["unit"], "mm")
                parts = data["parts"]
                self.assertEqual(len(parts), 11 + 2 * size.doors)
                self.assertEqual(len(set(p["name"] for p in parts)), len(parts))
                for p in parts:
                    self.assertGreater(p["height"], 0)
                    self.assertGreaterEqual(p["z"], 0)
                    self.assertLessEqual(p["z"] + p["height"], size.height)
                    points = p["xy"]
                    self.assertEqual(len(set(map(tuple, points))), len(points))
                    for x, y in points:
                        self.assertTrue(0 <= x <= size.width and -20 <= y <= size.depth)
                    pairs = zip(points, points[1:] + points[:1])
                    self.assertGreater(sum(x*b - y*a for (x, y), (a, b) in pairs), 0)
                self.assertTrue(ET.fromstring(preview(size)).tag.endswith("svg"))

    def test_door_gap(self):
        panels = [p for p in generate(Size())["parts"] if p["name"].startswith("Door")]
        for left, right in zip(panels, panels[1:]):
            self.assertEqual(right["xy"][0][0] - left["xy"][1][0], 4)

    def test_reject_bad_sizes(self):
        for size in (Size(doors=0), Size(doors=2), Size(radius=700), Size(width=-10)):
            with self.assertRaises(ValueError):
                generate(size)


if __name__ == "__main__":
    unittest.main()
