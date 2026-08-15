import os
from playwright.sync_api import sync_playwright
OUT=os.path.dirname(os.path.abspath(__file__))
logs=[]
with sync_playwright() as p:
    b=p.chromium.launch(headless=True,args=["--use-gl=swiftshader"])
    pg=b.new_page(viewport={"width":1000,"height":640})
    pg.on("console", lambda m: logs.append(m.type+": "+m.text))
    pg.on("pageerror", lambda e: logs.append("PAGEERROR: "+str(e)))
    pg.goto("http://localhost:5173"); pg.wait_for_load_state("networkidle")
    pg.evaluate("localStorage.setItem('dead-end/save',JSON.stringify({version:1,firstRunDone:true,currentLevel:3,deaths:0,attempts:0,memory:{}}))")
    pg.reload(); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(2000)
    box=pg.locator("canvas").bounding_box()
    pg.mouse.click(box["x"]+0.5*box["width"], box["y"]+0.52*box["height"])
    pg.wait_for_timeout(7000)
    pg.screenshot(path=os.path.join(OUT,"19_level3.png"))
    b.close()
print("=== ALL LOGS ===")
for l in logs: print(l)
