"""Real browser workflow against temporary, fabricated budget data."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
def main():
    with sync_playwright() as p:
        chrome=Path("C:/Program Files/Google/Chrome/Application/chrome.exe")
        b=p.chromium.launch(executable_path=str(chrome) if chrome.exists() else None,headless=True)
        page=b.new_page(viewport={"width":1440,"height":1050},accept_downloads=True)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("dialog",lambda d:d.accept())
        page.goto((ROOT/"index.html").as_uri())
        expect(page.locator("#rows tr")).to_have_count(0)
        page.click("#demo")
        expect(page.locator("#rows tr")).to_have_count(11)
        expect(page.locator("#income")).to_contain_text("42.000,00")
        expect(page.locator("#chart svg")).to_have_count(7)
        expect(page.locator("#outlook svg")).to_have_count(12)
        assert page.locator("#due-list .due-row").count() > 0
        page.screenshot(path=str(ROOT/"docs/hane-desktop.png"),full_page=True)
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
        page.screenshot(path=str(ROOT/"docs/hane-mobile.png"),full_page=True)
        assert not errors,errors
        b.close()
    print("Real browser: demo, exact installments, status, calendar dates, edit, CSV, persistence, backup/restore and mobile layout passed.")
if __name__=="__main__":main()
