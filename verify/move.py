import os
from playwright.sync_api import sync_playwright
OUT=os.path.dirname(os.path.abspath(__file__))
with sync_playwright() as p:
    b=p.chromium.launch(headless=True,args=["--use-gl=swiftshader"])
    pg=b.new_page(viewport={"width":1000,"height":640})
    pg.goto("http://localhost:5173"); pg.wait_for_load_state("networkidle")
    pg.evaluate("localStorage.setItem('dead-end/save',JSON.stringify({version:1,firstRunDone:true,currentLevel:2,deaths:0,attempts:0,memory:{}}))")
    pg.reload(); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(1200)
    box=pg.locator("canvas").bounding_box()
    pg.mouse.click(box["x"]+0.5*box["width"], box["y"]+0.52*box["height"])  # PLAY
    pg.wait_for_timeout(3200)
    # single hold, no re-press — tests the global listener catches held keys
    pg.keyboard.down("ArrowRight")
    pg.wait_for_timeout(2600)
    pg.screenshot(path=os.path.join(OUT,"18_move_check.png"))
    pg.keyboard.up("ArrowRight")
    b.close(); print("done")
