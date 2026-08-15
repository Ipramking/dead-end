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
        if "how you do" in m.text or "Let" in m.text:
            seen["ingame"] = True
    page.on("console", on_console)
    page.on("pageerror", lambda e: logs.append("PAGEERROR: " + str(e)))

    # First load to get an origin, then seed the save onto level 2.
    page.goto("http://localhost:5173")
    page.wait_for_load_state("networkidle")
    page.evaluate(
        "localStorage.setItem('dead-end/save', JSON.stringify("
        "{version:1, firstRunDone:true, currentLevel:2, deaths:0, attempts:0, memory:{}}))"
    )
    page.reload()
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(1200)

    canvas = page.locator("canvas")
    box = canvas.bounding_box()

    def click_prop(fx, fy):
        page.mouse.click(box["x"] + fx * box["width"], box["y"] + fy * box["height"])

    # Straight to menu (firstRunDone), then PLAY into level 2.
    for _ in range(6):
        click_prop(0.5, 0.56)
        page.wait_for_timeout(2600)
        if seen["ingame"]:
            break
    page.wait_for_timeout(800)
    page.screenshot(path=os.path.join(OUT, "10_level2_start.png"))

    # Run right — the pressure plate (~col6) fires a question first.
    canvas.click(position={"x": 40, "y": 40})
    page.keyboard.down("ArrowRight")
    page.wait_for_timeout(1300)
    page.keyboard.up("ArrowRight")
    page.wait_for_timeout(700)
    page.screenshot(path=os.path.join(OUT, "11_plate_question.png"))

    # Answer YES (peek → reveal path), then continue to the gravity pad.
    click_prop(0.5, 0.6)
    page.wait_for_timeout(600)
    page.keyboard.down("ArrowRight")
    page.wait_for_timeout(1500)   # reach + trigger the gravity pad → flip up
    page.screenshot(path=os.path.join(OUT, "12_gravity_flip.png"))
    page.wait_for_timeout(1600)   # keep moving along the ceiling
    page.screenshot(path=os.path.join(OUT, "13_on_ceiling.png"))
    page.keyboard.up("ArrowRight")

    browser.close()

print("ingame:", seen["ingame"])
print("=== SAY / BABY / ERRORS ===")
for line in logs:
    if "“" in line or "”" in line or "PAGEERROR" in line.lower() or "error" in line.lower():
        print(line)
