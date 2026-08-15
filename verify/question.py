import os
from playwright.sync_api import sync_playwright

OUT = os.path.dirname(os.path.abspath(__file__))
logs = []
seen = {"ingame": False}

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--use-gl=swiftshader"])
    page = browser.new_page(viewport={"width": 1000, "height": 640})

    def on_console(m):
        logs.append(m.text)
        if "how you do" in m.text:
            seen["ingame"] = True
    page.on("console", on_console)
    page.on("pageerror", lambda e: logs.append("PAGEERROR: " + str(e)))

    page.goto("http://localhost:5173")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(1500)

    canvas = page.locator("canvas")
    box = canvas.bounding_box()

    def click_prop(fx, fy):
        page.mouse.click(box["x"] + fx * box["width"], box["y"] + fy * box["height"])

    click_prop(0.5, 0.5)          # skip intro
    page.wait_for_timeout(2000)
    for _ in range(6):            # PLAY (retry until in-game)
        click_prop(0.5, 0.56)
        page.wait_for_timeout(2800)
        if seen["ingame"]:
            break

    # The opener question ("DO YOU WANT ME TO MAKE THIS EASIER?") fires ~1.3s
    # after the level starts, then types out. Wait for it, then screenshot.
    page.wait_for_timeout(2600)
    page.screenshot(path=os.path.join(OUT, "08_question.png"))

    # Choose YES (the emphasis/top option at ~y=0.6) — expect the betrayal.
    click_prop(0.5, 0.6)
    page.wait_for_timeout(900)
    page.screenshot(path=os.path.join(OUT, "09_after_yes.png"))

    browser.close()

print("ingame:", seen["ingame"])
print("=== SAY / BABY LINES ===")
for line in logs:
    if "“" in line or "”" in line or "baby" in line.lower() or "PAGEERROR" in line:
        print(line)
