import os
from playwright.sync_api import sync_playwright

OUT = os.path.dirname(os.path.abspath(__file__))

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--use-gl=swiftshader"])
    page = browser.new_page(viewport={"width": 1000, "height": 640})

    page.goto("http://localhost:5173")
    page.wait_for_load_state("networkidle")
    page.evaluate(
        "localStorage.setItem('dead-end/save', JSON.stringify("
        "{version:1, firstRunDone:true, currentLevel:2, deaths:0, attempts:0, memory:{}}))"
    )
    page.reload()
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(1000)

    box = page.locator("canvas").bounding_box()
    page.mouse.click(box["x"] + 0.5 * box["width"], box["y"] + 0.56 * box["height"])  # PLAY
    page.wait_for_timeout(2600)                       # into the level
    page.mouse.click(box["x"] + 40, box["y"] + 40)    # focus the canvas

    # Re-press RIGHT each tick so a fresh keydown always lands in-game; snapshot.
    for i in range(12):
        page.keyboard.up("ArrowRight")
        page.keyboard.down("ArrowRight")
        page.wait_for_timeout(450)
        page.screenshot(path=os.path.join(OUT, f"seq_{i:02d}.png"))
    page.keyboard.up("ArrowRight")
    browser.close()
    print("done")
