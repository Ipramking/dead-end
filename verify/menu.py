import os
from playwright.sync_api import sync_playwright
OUT = os.path.dirname(os.path.abspath(__file__))
with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=["--use-gl=swiftshader"])
    pg = b.new_page(viewport={"width":1000,"height":640})
    pg.goto("http://localhost:5173"); pg.wait_for_load_state("networkidle")
    # mark first-run done so we land on menu directly
    pg.evaluate("localStorage.setItem('dead-end/save', JSON.stringify({version:1,firstRunDone:true,currentLevel:3,deaths:2,attempts:5,memory:{}}))")
    pg.reload(); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(1400)
    pg.screenshot(path=os.path.join(OUT,"17_menu_buttons.png"))
    b.close(); print("done")
