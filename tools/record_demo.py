"""Real browser workflow against temporary, fabricated budget data."""
import json
import subprocess
from tempfile import TemporaryDirectory
from datetime import datetime, timezone
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
def main():
    with TemporaryDirectory() as d,sync_playwright() as p:
        frames=Path(d)
        chrome=Path("C:/Program Files/Google/Chrome/Application/chrome.exe")
        b=p.chromium.launch(executable_path=str(chrome) if chrome.exists() else None,headless=True)
        page=b.new_page(viewport={"width":1440,"height":1050},accept_downloads=True)
        # Exercise a short calendar month; do not depend on the wall clock.
        page.clock.set_fixed_time(datetime(2027,2,15,12,tzinfo=timezone.utc))
        capture="--capture" in sys.argv
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("dialog",lambda d:d.accept())
        page.goto((ROOT/"index.html").as_uri())
        expect(page.locator("#rows tr")).to_have_count(0)
        counter=[0]
        def hold(n=8):
            for _ in range(n):
                page.screenshot(path=str(frames/f"{counter[0]:04d}.png"),animations="disabled")
                counter[0]+=1
        page.click("#demo")
        hold(10)
        expect(page.locator("#rows tr")).to_have_count(11)
        expect(page.locator("#income")).to_contain_text("42.000,00")
        expect(page.locator("#chart svg")).to_have_count(7)
        expect(page.locator("#outlook svg")).to_have_count(12)
        assert page.locator("#due-list .due-row").count() > 0
        expect(page.locator("#flow-plot path")).to_have_count(3)
        last_day=page.locator("#flow-slider").get_attribute("max")
        assert last_day=="28",last_day
        page.locator("#flow-plot").scroll_into_view_if_needed()
        for day in range(1,29,2):
            page.locator("#flow-slider").fill(str(day))
            hold(1)
        page.locator("#flow-slider").fill(last_day)
        hold(8)
        expect(page.locator("#flow-forecast")).to_have_text(page.locator("#forecast").inner_text())
        expect(page.locator("#flow-actual")).to_have_text(page.locator("#net").inner_text())
        page.fill("#flow-opening","1.250,50")
        page.click("#flow-apply")
        hold(12)
        page.screenshot(path=str(ROOT/"docs/cashflow-scenario.png"),animations="disabled")
        expect(page.locator("#flow-scenario-status")).to_contain_text("1.250,50")
        assert page.locator("#flow-forecast").inner_text()!=page.locator("#forecast").inner_text()
        page.click("#flow-reset")
        expect(page.locator("#flow-forecast")).to_have_text(page.locator("#forecast").inner_text())
        page.locator("#flow-slider").fill("1")
        expect(page.locator("#flow-actual")).to_contain_text("42.000,00")
        page.locator("#flow-slider").fill("24")
        if capture:page.screenshot(path=str(ROOT/"docs/hane-desktop.png"),full_page=True)
        if capture:page.screenshot(path=str(ROOT/"docs/hane-dashboard.png"))
        page.click("#theme-toggle")
        page.locator("#flow-plot").scroll_into_view_if_needed()
        hold(10)
        expect(page.locator("html")).to_have_attribute("data-theme","dark")
        if capture:page.screenshot(path=str(ROOT/"docs/hane-dark.png"))
        page.reload()
        expect(page.locator("html")).to_have_attribute("data-theme","dark")
        page.click("#theme-toggle")
        expect(page.locator("html")).to_have_attribute("data-theme","light")
        page.click("#data-open")
        expect(page.locator("#demo")).to_be_focused()
        with page.expect_download() as dl:page.click("#backup")
        backup=Path(dl.value.path()).read_bytes()
        original=json.loads(backup)
        assert len(original["entries"])==16
        page.fill("#amount","1.000,01")
        page.fill("#date","2028-01-31")
        page.select_option("#category","Borç / taksit")
        page.fill("#note","Deneme taksidi")
        page.select_option("#status-field","planned")
        page.fill("#installments","3")
        page.click("#submit")
        expect(page.locator("#message")).to_have_text("3 aylık taksit planı oluşturuldu.")
        expect(page.locator("#rows tr")).to_have_count(1)
        expect(page.locator("#plan-expense")).to_contain_text("333,34")
        page.get_by_role("button",name="Tamamla: Deneme taksidi (1/3)").click()
        expect(page.locator("#expense")).to_contain_text("333,34")
        page.click("#next")
        expect(page.locator("#rows tr")).to_have_count(1)
        expect(page.locator("#rows")).to_contain_text("29.02.2028")
        expect(page.locator("#plan-expense")).to_contain_text("333,34")
        page.click("#next")
        expect(page.locator("#rows")).to_contain_text("31.03.2028")
        expect(page.locator("#plan-expense")).to_contain_text("333,33")
        page.get_by_role("button",name="Düzenle: Deneme taksidi (3/3)").click()
        page.fill("#note","Düzeltilen taksit")
        page.click("#submit")
        expect(page.locator("#rows")).to_contain_text("Düzeltilen taksit")
        with page.expect_download() as dl:page.click("#csv")
        csv=Path(dl.value.path()).read_text(encoding="utf-8-sig")
        assert "Düzeltilen taksit" in csv and "333,33" in csv
        page.reload()
        expect(page.locator("#rows tr")).to_have_count(11)
        page.locator("#file").set_input_files({"name":"backup.json","mimeType":"application/json","buffer":backup})
        expect(page.locator("#message")).to_have_text("Yedek geri yüklendi.")
        with page.expect_download() as dl:page.click("#backup")
        assert json.loads(Path(dl.value.path()).read_bytes())==original
        page.locator("#file").set_input_files({"name":"invalid.json","mimeType":"application/json","buffer":b'{"schema":2}'})
        expect(page.locator("#message")).to_contain_text("Geçersiz")
        expect(page.locator("#rows tr")).to_have_count(11)
        page.set_viewport_size({"width":390,"height":844})
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        if capture:page.screenshot(path=str(ROOT/"docs/hane-mobile.png"),full_page=True)
        assert not errors,errors
        b.close()
        base=["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate","8","-i",str(frames/"%04d.png")]
        subprocess.run(base+["-vf","scale=1200:-2","-c:v","libx264","-crf","20","-pix_fmt","yuv420p","-movflags","+faststart",str(ROOT/"docs/cashflow-demo.mp4")],check=True)
        subprocess.run(base+["-filter_complex","scale=1000:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer","-loop","0",str(ROOT/"docs/cashflow-demo.gif")],check=True)
        print("Recorded",counter[0],"actual browser frames.")
    print("Real browser: demo, exact installments, status, calendar dates, edit, CSV, persistence, backup/restore and mobile layout passed.")
if __name__=="__main__":main()
