# Hane

Türkiye'deki günlük kullanım için tasarlanmış, açık kaynaklı ve çevrimdışı kişisel bütçe çalışma alanı. Gelir, fatura, kira, market harcaması ve taksitlerinizi tek yerde planlayın. Banka hesabı bağlamadan, üyelik oluşturmadan ve verilerinizi bir sunucuya göndermeden çalışır.

![Hane — kurgusal örnek verilerle çalışan uygulama](docs/hane-desktop.png)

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

## Veri güvenliği ve yedekler

Tarayıcı izin verirse yerel depolama kullanılır; aksi halde kayıtlar sadece oturumda kalır. Dosya URL'lerinde yerel depolama davranışı tarayıcıya göre değişebilir. Tarayıcı verisi silinebilir ve şifreli değildir. Tek sekmede kullanın; birden fazla sekme eşzamanlı düzenleme için tasarlanmamıştır. Düzenli JSON yedek alın. Yedek ve CSV kişisel mali veriler içerir. JSON geri yükleme mevcut kayıtları kullanıcı onayıyla değiştirir. Banka ekstresi içe aktarımı, senkronizasyon, döviz ve otomatik ödemeler desteklenmez.

## English

Hane is a Turkish-language, offline household budget and installment planner. It tracks planned and actual cash flow using exact integer kuruş amounts, supports monthly category summaries and installment schedules, and exports JSON backups and Turkish-format CSV. Open index.html in a modern browser. No runtime dependencies or bank connection. Data is stored locally when supported; keep regular backups. The application does not provide financial advice, bank balances, interest calculations or automatic payment processing.

## Development

Node.js is only required for automated unit tests.

~~~sh
node --test tests/ledger.test.cjs
~~~

Optional real browser integration tests (Python and Playwright):

~~~sh
python -m pip install playwright
python -m playwright install chromium
python tools/test_browser.py
~~~

All sample records are fabricated. The ledger is limited to 10,000 entries and 36 installments per plan. No independent security audit has been performed.

MIT License · [Security](SECURITY.md)
