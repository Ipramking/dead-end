import os
from playwright.sync_api import sync_playwright
OUT=os.path.dirname(os.path.abspath(__file__))
logs=[]
with sync_playwright() as p:
    b=p.chromium.launch(headless=True,args=["--use-gl=swiftshader"])
    pg=b.new_page(viewport={"width":1000,"height":640})
    pg.on("pageerror", lambda e: logs.append("PAGEERROR: "+str(e)))
    pg.goto("http://localhost:5173"); pg.wait_for_load_state("networkidle")
    pg.evaluate("localStorage.setItem('dead-end/save',JSON.stringify({version:1,firstRunDone:true,currentLevel:1,deaths:0,attempts:0,memory:{}}))")
    pg.reload(); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(1500)
    box=pg.locator("canvas").bounding_box()
    pg.mouse.click(box["x"]+0.5*box["width"], box["y"]+0.52*box["height"])  # PLAY
    pg.wait_for_timeout(4000)
    pg.mouse.click(box["x"]+40, box["y"]+40)  # focus
    # re-press right each tick so a keydown lands in-game
    for i in range(8):
        pg.keyboard.up("ArrowRight"); pg.keyboard.down("ArrowRight")
        pg.wait_for_timeout(400)
        if i in (1,6): pg.screenshot(path=os.path.join(OUT,f"char_{i}.png"))
    pg.keyboard.up("ArrowRight")
    b.close()
for l in logs: print(l)
print("done")
