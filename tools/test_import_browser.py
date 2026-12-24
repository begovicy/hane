from pathlib import Path
import json
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
def main():
    with sync_playwright() as p:
        chrome=Path("C:/Program Files/Google/Chrome/Application/chrome.exe")
        b=p.chromium.launch(executable_path=str(chrome) if chrome.exists() else None,headless=True)
        page=b.new_page(viewport={"width":1440,"height":1050},accept_downloads=True)
        errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("dialog",lambda d:d.accept())
        page.goto((ROOT/"index.html").as_uri())
        page.click("#statement")
        payload=(ROOT/"examples/hareketler.csv").read_bytes()
        def load():
            page.locator("#statement-file").set_input_files({"name":"hareketler.csv","mimeType":"text/csv","buffer":payload})
            expect(page.locator("#import-preview")).to_be_enabled()
            page.click("#import-preview")
        load()
        expect(page.locator("#import-rows tr")).to_have_count(5)
        expect(page.locator("#import-totals")).to_contain_text("4 seçili")
        expect(page.locator("#import-totals")).to_contain_text("1 hatalı")
        page.screenshot(path=str(ROOT/"docs/hane-import.png"))
        page.click("#import-confirm")
        expect(page.locator("#message")).to_contain_text("4 hareket CSV dosyasından aktarıldı.")
        expect(page.locator("#rows tr")).to_have_count(4)
        page.click("#statement");load()
        expect(page.locator("#import-totals")).to_contain_text("4 olası tekrar")
        expect(page.locator("#import-confirm")).to_be_disabled()
        page.locator("#import-rows input").first.check()
        expect(page.locator("#import-confirm")).to_be_enabled()
        page.click("#import-close")
        with page.expect_download() as d:page.click("#backup")
        result=json.loads(Path(d.value.path()).read_bytes())
        assert len(result["entries"])==4
        assert sum(x["amount"] for x in result["entries"] if x["kind"]=="expense")==308600
        assert not errors,errors
        b.close()
    print("CSV import preview, invalid rows, selected append, duplicate review and cancel passed.")
if __name__=="__main__":main()
