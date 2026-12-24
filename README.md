# Hane

Türkiye'deki günlük kullanım için tasarlanmış, açık kaynaklı ve çevrimdışı kişisel bütçe çalışma alanı. Gelir, fatura, kira, market harcaması ve taksitlerinizi tek yerde planlayın. Banka hesabı bağlamadan, üyelik oluşturmadan ve verilerinizi bir sunucuya göndermeden çalışır.

![Hane — kurgusal örnek verilerle çalışan uygulama](docs/hane-dashboard.png)

## Product walkthrough

![Recorded application workflow with synthetic data](docs/cashflow-demo.gif)

Daily cash-flow exploration, hypothetical opening balance and dark mode. The animation is assembled from actual browser screenshots, using only synthetic example data.

[Watch the MP4 version](docs/cashflow-demo.mp4) ? [View the detail screenshot](docs/cashflow-scenario.png)

Reproduce the media locally with Playwright, Chromium and FFmpeg:

    python tools/record_demo.py


## 0.4 çalışma alanı

Yeni masaüstü ve mobil gezinme, açık/koyu görünüm ve günlük kümülatif nakit akışı grafiği. Grafikte bir gün seçerek gerçekleşen ve planları içeren gelir-gider farkını karşılaştırın. Ay başında sıfırdan başlar; banka bakiyesi veya gelecekteki ödeme garantisi değildir. Aynı gün içindeki işlemler gün sonu net farkına dahil edilir, gün içi işlem sırası modellenmez. Negatif gün uyarısı yalnızca kaydedilmiş hareketlere dayanır.

[Koyu görünüm](docs/hane-dark.png) · [Tüm masaüstü çalışma alanı](docs/hane-desktop.png) · [Mobil görünüm](docs/hane-mobile.png)

## Kullanım

Sürüm sayfasından kaynak ZIP dosyasını indirin, çıkartın ve `index.html` dosyasını güncel bir tarayıcıda açın. Ek kurulum yoktur.

- Gelir veya giderleri TL ve kuruş cinsinden kaydedin: örneğin `1.250,50`.
- Gerçekleşen işlemler ile planlanan işlemleri ayrı izleyin.
- Aylık taksit planı oluşturun; 1–36 eşit taksite bölünür, kuruş farkı ilk taksitlere dağıtılır.
- Ay sonuna denk gelen taksitler kısa aylarda son güne çekilir; sonraki aylarda ilk vade gününe dönülür.
- Kira, abonelik ve benzeri sabit giderleri her ay aynı tutarda tekrarlayın; yaklaşan ve geciken ödemeleri, 12 aylık gider görünümünü inceleyin.
- Kategorilere göre giderleri karşılaştırın, kayıtları düzenleyin ve durumlarını değiştirin.
- JSON yedek alın ve geri yükleyin; Excel uyumlu, Türkçe ondalık biçimli CSV dışa aktarın.

[Mobil görünüm](docs/hane-mobile.png)

**Önemli:** Ay sonu farkı, kayıtlı gelir ve giderlerin farkıdır; banka bakiyesi ya da mali durum garantisi değildir. Taksit planı verilen toplam borcu böler; faiz, banka ücreti veya yasal vergi hesabı yapmaz. Gerçekleşen işlem, kullanıcının işaretlediği işlemdir; banka doğrulaması yoktur. Örnek değerler tamamen kurgusaldır.

## Banka hareketlerini içe aktarma

CSV içe aktar düğmesinden yerel TL hareket dosyasını seçin. Başlık satırı olmalıdır. Noktalı virgül, virgül veya sekme ayırıcı; UTF-8 veya Windows-1254 kodlaması; Türkçe ve noktalı ondalık tutarlar desteklenir. Tarih, işaretli tutar ve isteğe bağlı açıklama sütunlarını eşleştirin. Tarih biçimleri YYYY-AA-GG, GG.AA.YYYY ve GG/AA/YYYY'dir. Önizleme tutarları, yönleri ve hatalı satırları gösterir; seçim onaylanmadan deftere hiçbir kayıt eklenmez.

Olası tekrar denetimi, gerçekleşen kayıtların tarih, yön, kuruş tutarı ve normalize edilmiş açıklamasının çokluğunu karşılaştırır. Aynı gün aynı tutarda gerçek birden fazla alışveriş olabilir; önerilen tekrar işaretleri kesin banka işlem kimliği değildir. Kullanıcı her satırı seçebilir veya kaldırabilir. Planlanan giderler otomatik olarak eşleştirilmez. Kendi hesaplarınız arasındaki transferler, iadeler ve kredi kartı ödemeleri manuel incelenmelidir; aksi halde gelir veya gider çift sayılabilir.

Örnek CSV: [examples/hareketler.csv](examples/hareketler.csv). En fazla 4 MiB, 5.000 hareket ve 80 sütun. PDF/XLSX ekstre, ayrı borç/alacak sütunları, birden çok para birimi ve doğrudan banka bağlantısı desteklenmez. Gerçek banka dosyalarıyla bağımsız uyumluluk doğrulaması yapılmamıştır.

![CSV önizleme ve tekrar kontrolü](docs/hane-import.png)

## Şifreli yedek

Şifreli yedek düğmesiyle parola korumalı .hane dosyası indirin. Şifreli yedek aç düğmesiyle dosyayı seçin, parolayı girin ve geri yüklemeyi onaylayın. Web Crypto API kullanılır: AES-256-GCM, 128 bit doğrulama etiketi, PBKDF2-HMAC-SHA256 (600.000 iterasyon), her dosya için rastgele 16 bayt salt ve 12 bayt nonce. Biçim sürümlüdür. Yanlış parola veya değiştirilmiş şifreli veri reddedilir. Parola en az 12 karakter olmalıdır; benzersiz, güçlü ve uzun bir parola kullanın. Unutulan parola kurtarılamaz.

Bu özellik yalnızca indirilen şifreli yedeği korur. Tarayıcıdaki çalışma verileri, açık JSON ve CSV dosyaları şifrelenmez. Güvenilmeyen cihaz veya tarayıcı uzantılarına karşı koruma sağlamaz. Web Crypto desteği olmayan ortamlarda şifreleme kullanılamaz. Bağımsız kriptografik güvenlik incelemesi yapılmamıştır.

## Veri güvenliği ve yedekler

Tarayıcı izin verirse yerel depolama kullanılır; aksi halde kayıtlar sadece oturumda kalır. Dosya URL'lerinde yerel depolama davranışı tarayıcıya göre değişebilir. Tarayıcı verisi silinebilir ve şifreli değildir. Tek sekmede kullanın; birden fazla sekme eşzamanlı düzenleme için tasarlanmamıştır. Düzenli JSON yedek alın. Yedek ve CSV kişisel mali veriler içerir. JSON geri yükleme mevcut kayıtları kullanıcı onayıyla değiştirir. Banka hesabına doğrudan bağlantı, senkronizasyon, döviz ve otomatik ödemeler desteklenmez.

## English

Hane is a Turkish-language, offline household budget and installment planner. It tracks planned and actual cash flow using exact integer kuruş amounts, supports monthly category summaries and installment schedules, and exports JSON backups and Turkish-format CSV. Open index.html in a modern browser. No runtime dependencies or bank connection. Data is stored locally when supported; keep regular backups. The application does not provide financial advice, bank balances, interest calculations or automatic payment processing.

## Development

Node.js is only required for automated unit tests.

~~~sh
node --test tests/ledger.test.cjs tests/import.test.cjs tests/vault.test.cjs tests/flow.test.cjs
~~~

Optional real browser integration tests (Python and Playwright):

~~~sh
python -m pip install playwright
python -m playwright install chromium
python tools/test_browser.py
python tools/test_import_browser.py
python tools/test_vault_browser.py
~~~

All sample records are fabricated. The ledger is limited to 10,000 entries and 36 installments per plan. No independent security audit has been performed.

MIT License · [Security](SECURITY.md)

### Başlangıç bakiyesi senaryosu

Nakit akışı grafiğine geçici, pozitif veya negatif bir başlangıç bakiyesi ekleyin. Hesaplama kuruş cinsinden yapılır. Senaryo yalnızca grafiği etkiler, kayıtları ve yedekleri değiştirmez; ay değiştirildiğinde sıfırlanır. Gerçek banka bakiyesi veya finansal öneri değildir.

### Category budget scenario

Compare a temporary monthly category target with recorded paid and planned expenses using exact integer kuruş arithmetic. The projected remaining amount includes commitments; negative values indicate an overrun. Scenarios reset on month/category changes and are not saved in the ledger or included in backups. No bank balance or financial recommendation is inferred.

### Forward cash-flow matrix

Compare recorded actual and planned net differences for 3, 6 or 12 months from the selected month. Signed bars share one scale; cumulative values start at zero, and months without entries are explicitly marked. Select a month to navigate to its ledger. No bank balance, extrapolation, or automatic transactions. [Actual browser screenshot](docs/runway.png).
