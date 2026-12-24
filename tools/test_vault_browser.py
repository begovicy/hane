from pathlib import Path
import json
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
def main():
    with sync_playwright() as p:
        chrome=Path("C:/Program Files/Google/Chrome/Application/chrome.exe")
        browser=p.chromium.launch(executable_path=str(chrome) if chrome.exists() else None,headless=True)
        page=browser.new_page(viewport={"width":1440,"height":1000},accept_downloads=True)
        errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("dialog",lambda d:d.accept())
        page.goto((ROOT/"index.html").as_uri())
        page.click("#demo")
        expect(page.locator("#rows tr")).to_have_count(11)
        page.click("#secure-backup")
        password="generated-test-password-42"
        page.fill("#vault-pass",password)
        page.fill("#vault-repeat",password)
        with page.expect_download() as d:page.click("#vault-submit")
        blob=Path(d.value.path()).read_bytes()
        obj=json.loads(blob)
        assert obj["format"]=="hane-encrypted" and obj["cipher"]=="AES-256-GCM"
        assert b"entries" not in blob
        page.click("#secure-restore")
        page.locator("#vault-file").set_input_files({"name":"test.hane","mimeType":"application/json","buffer":blob})
        page.fill("#vault-pass","incorrect-password")
        page.click("#vault-submit")
        expect(page.locator("#vault-message")).to_contain_text("Parola yanlış")
        expect(page.locator("#vault-pass")).to_have_value("")
        page.screenshot(path=str(ROOT/"docs/hane-vault.png"))
        page.fill("#vault-pass",password)
        page.click("#vault-submit")
        expect(page.locator("#message")).to_have_text("Şifreli yedek geri yüklendi.")
        expect(page.locator("#rows tr")).to_have_count(11)
        assert not errors,errors
        browser.close()
    print("Encrypted backup download, wrong password rejection, authenticated restore passed.")
if __name__=="__main__":main()
