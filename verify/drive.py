import os
from playwright.sync_api import sync_playwright

OUT = os.path.dirname(os.path.abspath(__file__))
shots = []
logs = []


def snap(page, name):
    p = os.path.join(OUT, name)
    page.screenshot(path=p)
    shots.append(p)
    print("shot:", name)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--use-gl=swiftshader"])
    page = browser.new_page(viewport={"width": 1000, "height": 640})
    page.on("console", lambda m: logs.append(m.text))
    page.on("pageerror", lambda e: logs.append("PAGEERROR: " + str(e)))

    page.goto("http://localhost:5173")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(1500)
    snap(page, "01_intro.png")

    canvas = page.locator("canvas")
    box = canvas.bounding_box()

    def click_prop(fx, fy):
        page.mouse.click(box["x"] + fx * box["width"], box["y"] + fy * box["height"])

    # Skip the intro (tap to continue) -> Menu
    click_prop(0.5, 0.5)
    page.wait_for_timeout(1200)
    snap(page, "02_menu.png")

    # Press PLAY (emphasis button at ~y=0.56) -> Loading -> Game
    click_prop(0.5, 0.56)
    page.wait_for_timeout(2600)  # loading (~1.5s) + fade into game
    snap(page, "03_game_start.png")

    # Focus the canvas so keyboard reaches Phaser, then move + jump.
    canvas.click(position={"x": 40, "y": 40})
    page.keyboard.down("ArrowRight")
    page.wait_for_timeout(350)
    page.keyboard.down("Space")
    page.wait_for_timeout(120)
    page.keyboard.up("Space")
    page.wait_for_timeout(300)
    snap(page, "04_running.png")

    # Keep holding right -> run into the first pit and fall -> death.
    page.wait_for_timeout(2200)
    page.keyboard.up("ArrowRight")
    page.wait_for_timeout(900)
    snap(page, "05_after_death.png")

    browser.close()

print("\n=== CONSOLE LOG (filtered) ===")
for line in logs:
    if "baby" in line.lower() or "PAGEERROR" in line or "“" in line or '"' in line or "error" in line.lower():
        print(line)
print("=== END ===")
print("total console lines:", len(logs))
