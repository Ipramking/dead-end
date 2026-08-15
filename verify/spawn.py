import os
from playwright.sync_api import sync_playwright

OUT = os.path.dirname(os.path.abspath(__file__))
seen = {"ingame": False}

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--use-gl=swiftshader"])
    page = browser.new_page(viewport={"width": 1000, "height": 640})

    def on_console(m):
        if "how you do" in m.text:
            seen["ingame"] = True
    page.on("console", on_console)

    page.goto("http://localhost:5173")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(1500)

    canvas = page.locator("canvas")
    box = canvas.bounding_box()

    def click_prop(fx, fy):
        page.mouse.click(box["x"] + fx * box["width"], box["y"] + fy * box["height"])

    click_prop(0.5, 0.5)          # skip intro
    page.wait_for_timeout(2000)   # let the menu settle

    # Click PLAY, retrying until the in-game hook fires (robust to tween timing).
    for attempt in range(6):
        click_prop(0.5, 0.56)
        page.wait_for_timeout(2800)
        if seen["ingame"]:
            break
    page.wait_for_timeout(1600)   # let the game fade fully in
    page.screenshot(path=os.path.join(OUT, "06_spawn.png"))
    print("ingame:", seen["ingame"])

    # Nudge + jump to catch the character mid-motion.
    canvas.click(position={"x": 40, "y": 40})
    page.keyboard.down("ArrowRight")
    page.wait_for_timeout(130)
    page.keyboard.down("Space")
    page.wait_for_timeout(140)
    page.keyboard.up("Space")
    page.keyboard.up("ArrowRight")
    page.wait_for_timeout(110)
    page.screenshot(path=os.path.join(OUT, "07_jump.png"))
    browser.close()
