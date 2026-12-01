# VGC VR-N76 Bluetooth Adı ve Açılış Mesajı

VGC VR-N76 telsizinin **Bluetooth adını** (varsayılan `VR-N76`) ve **açılış mesajını** bilgisayardan veya **telefondan**, tarayıcı üzerinden değiştirmek; telsiz bilgisini okumak ve **salt okunur tam yedek** almak için araç.

**Sayfa:** https://mozbey.github.io/VGC-VR-N76-Bluetooth-Ad-Degistirme/

> **TA2BI** ve **TA4OHN**'nin ortak çalışmasıdır.

## Neler yapar

| Adım | Ne | Telsize |
|---|---|---|
| 1 Bağlan | Bluetooth COM portu (Web Serial, bilgisayar) veya **BLE (Web Bluetooth, telefon/tablet)** veya simülatör | - |
| 2 Telsiz bilgisi | Ürün, donanım, yazılım (firmware) numarası, Bluetooth adı, açılış mesajı | yalnız okur |
| 3 Yedek | Yazma öncesi zorunlu küçük yedek + isteğe bağlı **tam yedek** (JSON) | yalnız okur |
| 4 Bluetooth adı | Yeni ad yaz, geri oku, doğrula | yazar |
| 5 Açılış mesajı | Çok satırlı yeni mesaj yaz (en çok 5 satır, satır başına 150 px, toplam 50 bayt), ekran önizlemesi, geri oku, doğrula | yazar |
| 6 Geri alma | Oturumdaki ilk değere veya bir yedek dosyasına dön (ad ve mesaj ayrı) | yazar |

**Tam yedek arşiv içindir.** 46 salt okunur komutun yanıtını (cihaz bilgisi, ayarlar, gelişmiş ayarlar, frekans aralığı, DID, PF, açılış mesajı, APRS yolu, 32 kanal, ses seviyesi, durum, konum) onaltılık olarak bir JSON dosyasına indirir. **Kanal ve ayarların geri yüklenmesi uygulanmadı**; yalnız Bluetooth adı ve açılış mesajı geri alınabilir.

## Proje hakkında

Bu depo, VGC VR-N76 üzerinde yürütülen daha geniş bir inceleme çalışmasının **yalnız Bluetooth adı, açılış mesajı ve salt okunur yedek** kısmını içerir; başka bir şey paylaşılmamıştır.

Telsizin yayınladığı Bluetooth adı (Classic ve BLE) sabit bir metin değildir. Bluetooth çipindeki uygulama, her açılışta kalıcı belleğin `0xBD` kaydındaki ("DID") 16 baytlık **model** alanını okuyup yerel ad olarak uygular. Üreticinin kendi fabrika aracında "Device model" alanı da aynı kaydı yazar. Açılış mesajı da üreticinin kendi `SET_MSG` komutuyla yazılır. Bu yüzden:

- Firmware değiştirilmez, imzaya dokunulmaz.
- Yalnız model alanı (ve açılış mesajı) değişir; cihaz kimliği, satıcı alanı, BD_ADDR ve eşleşme anahtarları aynı kalır.
- Değişiklik kalıcıdır; yeni Bluetooth adı telsiz **kapatılıp açılınca** görünür.
- Her zaman geri alınabilir (yedek + "Geri alma").

Bilgisayarda sayfa telsizle, Windows'un Bluetooth **giden COM portu** üzerinden Web Serial ile konuşur; telefonda **BLE (Web Bluetooth)** ile. Teknik ayrıntı: [docs/PROTOKOL.md](docs/PROTOKOL.md).

## Kullanım

1. Telsizi bilgisayarla Bluetooth'tan eşleştirin. Telefondaki resmî uygulamayı ve benzeri programları kapatın (telsiz aynı anda tek seri bağlantı kabul eder).
2. Telsiz için bir **giden COM portu** olsun. Windows genellikle eşleştirmede kendisi oluşturur (Aygıt Yöneticisi → Bağlantı Noktaları: "Bluetooth bağlantısı üzerinden Standart Seri (COM…)"). Yoksa: *Ayarlar → Bluetooth ve cihazlar → Cihazlar → Diğer Bluetooth ayarları → COM Bağlantı Noktaları → Ekle → Giden*, telsizi seçin, hizmet olarak **SPP Dev**.
3. **Chrome** veya **Edge** ile sayfayı açın (Firefox/Safari Web Serial desteklemez).
4. **Bağlan** → telsizin COM portunu seçin → **Telsizden oku** → **yedeği indirin** → yeni adı ve/veya mesajı yazın.
5. Telsizi kapatıp açın. Windows ve telefonlar eski Bluetooth adını önbellekten gösterebilir; taramayı yenileyin, gerekirse eşleşmeyi silip yeniden ekleyin.

Sayfadaki **Simülatör** modu telsize hiçbir şey göndermeden tüm akışı (okuma, tam yedek, yazma, geri alma) denemenizi sağlar. Simülatörün cihaz bilgisi, DID ve açılış mesajı gerçek biçimdedir; diğer okuma yanıtları yapay baytlardır.

Ad kuralları: 1–16 karakter; `A-Z a-z 0-9`, boşluk, `-` ve `_`. Türkçe harf (ş, ı, ğ…) ikisinde de yok.

### Telefon / tablet (Android Chrome, BLE)

Telefonlarda Web Serial yalnız USB seri aygıtlarını destekler, Bluetooth COM portu yoktur; bu yüzden telefonda **BLE** taşıyıcısı kullanılır. Sayfa dokunmatik cihazda varsayılan olarak BLE'yi seçer.

1. **Android'de Chrome** ile sayfayı açın. Telefonda Bluetooth açık olsun (Chrome için konum izni ve konum hizmeti de gerekebilir).
2. **VERO HT** uygulamasını ve telsize bağlı diğer uygulamaları tamamen kapatın: telsiz aynı anda tek BLE istemcisi kabul eder. Telsizin Bluetooth'u açık olsun.
3. **Bağlantı türü: BLE (telefon/tablet)** → **Bağlan** → listeden telsizi seçin. Telsizin Bluetooth adı değiştirilmiş olabileceği için (ör. `MURATOZ_N76`) ada göre süzülmez; tüm Bluetooth cihazları listelenir.
4. Telsiz komutları eşleştirilmiş (bonded) bağlantı ister. İlk komutta Android bir **eşleştirme penceresi** açabilir; onaylayın. Olmazsa telefonun Bluetooth ayarlarından telsizin eski eşleşmesini "unut" deyip yeniden deneyin.
5. Sonrası bilgisayardakiyle aynıdır: **Telsizden oku** → yedek → yaz.

Kısıtlar: **iPhone/iPad'deki Safari Web Bluetooth'u (ve Web Serial'i) desteklemez**; Web Bluetooth destekli bir tarayıcı gerekir. Firefox da desteklemez. Sayfa tarayıcı desteklemediğinde ilgili seçeneği pasif yapar ve nedenini yazar; simülatör her tarayıcıda çalışır. Web Bluetooth yalnız HTTPS veya localhost üzerinde çalışır.

### Açılış mesajı kuralları

Telsiz açılış mesajını satır sonu (`0x0A`) ile satırlara böler, her satırı **orantılı yazı tipiyle ortalar** (satır aralığı 18 px). Satır genişliği ekrana sığmazsa (155 px üstü) satır ekran dışına taşar ve **hiçbir şey görünmez**; örneğin 28 karakterlik tek satırlık `MURAT OZ TA2BI dard81.org.tr` 202 px'tir. Bu yüzden sayfa yeni mesajı şu kurallarla denetler:

- Yalnız yazdırılabilir ASCII (`0x20–0x7E`) ve satır sonu; boş mesaj yazılmaz.
- Her satır en çok **150 px** (5 px güvenlik payı). Harf genişlikleri 4–10 px'tir (`i`=5, `W`=10, boşluk=4, çoğu harf/rakam 8); sayfa her satır için canlı px sayacı gösterir, aşan satır kırmızı olur ve yazma kapanır.
- En çok **5 satır**; toplam en çok **50 bayt** (satır sonları dahil, üreticinin sınırı).
- **Satırlara böl** düğmesi kelimeleri 150 px'e kadar sarar. 160×128 ekran önizlemesi satırları ortalanmış ve dikey ortalı çizer.
- Geri alma (oturum ilk değeri veya yedek dosyası) satır sonlu veya taşan bir mesajı da olduğu gibi geri yazar; yalnız bayt kuralı (ASCII + satır sonu, 1–50 bayt) aranır.

#### ASCII çerçeve/şekil şablonları

Mesaj kutusunun altındaki **Şablon** listesi ve **Şablonu uygula** düğmesi, kutudaki metnin satırlarını (en çok **3** satır, boş satırlar atılır) süsler. Şablon **yalnız metni düzenler, telsize hiçbir şey göndermez**; sonuç hemen önizlemede ve piksel sayaçlarında görünür, yazmak için yedek/risk kutuları yine gerekir. **Geri al** (tek adım) şablondan önceki metni geri getirir. Telsiz her satırı ortaladığı için dolgu boşluğu eklenmez; kenarlık satırlarının piksel genişliği, en geniş metin satırına ±8 px (pratikte ±4 px) yakın seçilir (`*`, `=`, `-` = 7 px, `~` = 8 px, boşluk = 4 px).

| Şablon | Biçim | Örnek (`TA2BI` / `MURAT OZ`) |
|---|---|---|
| Yıldız çerçeve | üst/alt `*` kenarlık, satırlar `* METIN *` | `************` / `* TA2BI *` / `* MURAT OZ *` / `************` |
| Çift çizgi | üst/alt `=` kenarlık, metin aynen | `=========` / `TA2BI` / `MURAT OZ` / `=========` |
| Köşeli | her satır `[ METIN ]` | `[ TA2BI ]` / `[ MURAT OZ ]` |
| Oklu | her satır `>>> METIN <<<` | `>>> TA2BI <<<` / `>>> MURAT OZ <<<` |
| Süslü | her satır `~ METIN ~`, kenarlıksız | `~ TA2BI ~` / `~ MURAT OZ ~` |
| Ayraçlı kart | ilk satır, `-` ayraç, sonraki satırlar (çağrı işareti / isim / adres) | `TA2BI` / `---------` / `MURAT OZ` |

Sonuç `validateBootMessage` ile denetlenir (150 px/satır, en çok 5 satır, en çok 50 bayt). **Sığmazsa metin değişmez** ve nedeni yazılır, örn. "Bu şablon 74 bayt gerektiriyor (en çok 50): metni en az 24 bayt kısaltın." (3 satırlık `TA2BI` / `MURAT OZ` / `dard81.org.tr` metni için yıldız çerçeve: 74 bayt; çift çizgi: 56 bayt; oklu: 52 bayt). Ayraçlı kart en az 2 satır ister. Şablonlar yalnız simülatör ve birim testleriyle doğrulandı; **gerçek telsizde ekran görünümü denenmedi** (kullanıcı deneyecek).

> **Gerçek VR-N76'da denendi:** web sayfasıyla yazılan **5 satırlık** açılış mesajının tamamı telsiz açılışında düzgün göründü (kullanıcı testi). Yine de ilk denemede kısa, 2 satırlık bir mesajla başlayın.

Ayrıntılı analiz, piksel tablosu ve çevrimdışı denetim aracı: [docs/ACILIS_MESAJI.md](docs/ACILIS_MESAJI.md), [data/font_genislik_v150.json](data/font_genislik_v150.json), [tools/acilis_mesaji_kontrol.py](tools/acilis_mesaji_kontrol.py).

### Geri alma

- Bluetooth adı ve açılış mesajı için ayrı ayrı: **İlk değere dön** (aynı oturumdaki ilk okuma) ya da önceki oturumdan indirdiğiniz yedek dosyasıyla **Yedek dosyasından dön…** Küçük yedek de tam yedek de kaynak olarak seçilebilir; dosyadaki ilgili alan yoksa işlem yapılmaz.
- Telsizdeki ilk açılış mesajı boşsa veya ASCII dışı bayt içeriyorsa "İlk değere dön" mesaj için kapalıdır. Satır sonlu mesajlar korunur.
- Ya da adı/mesajı elle yazın.

## Sorun giderme

**"Bağlanamadı: Failed to execute 'open' on 'SerialPort': Failed to open serial port."** Tarayıcı COM portunu açamadı. Sayfa bu durumda olası nedenleri listeler; sırasıyla:

1. **Port başka yerde açık.** Bu sayfanın başka bir sekmesi/penceresi, ya da başka bir program (terminal, HTCommander, resmî uygulama) portu tutuyor olabilir. Bu sayfada **Bağlantıyı kes**'e basın, bu sayfanın diğer sekmelerini kapatın; olmazsa Chrome'u tamamen kapatıp yeniden açın. (PowerShell'de port açılıyorsa port başka bir programda değil demektir; tarayıcıdaki eski bir sekme/oturum olasılığına bakın.)
2. **Yanlış COM portu.** Windows'ta iki Bluetooth COM portu olur: biri **giden** (outgoing), biri **gelen** (incoming). Yalnız giden olan telsize bağlanır. Listedeki diğer portu deneyin: **Başka port seç…**
3. **Telsiz başka bir istemciye bağlı.** Telefon/uygulama Bluetooth'unu veya uygulamasını kapatın, telsizi kapatıp açın (telsiz aynı anda tek seri istemci kabul eder).
4. **Bayat bağlantı.** Telsiz yeniden başladıysa Windows'ta eşleşmeyi ve giden COM portunu kontrol edin (*Ayarlar → Bluetooth ve cihazlar → Diğer Bluetooth ayarları → COM Bağlantı Noktaları*); gerekirse eşleşmeyi silip yeniden ekleyin.

Başarısız denemeden sonra sayfa port kilitlerini bırakıp portu kapatmayı dener ve düğmeleri yeniden açar; **Aynı portla tekrar dene** veya **Başka port seç…** ile aynı sayfada yeniden bağlanabilirsiniz.

**Port açıldı ama telsiz yanıt vermiyor.** COM port açıldıktan sonra sayfa **otomatik sınama** yapar: yalnız salt okunur `GET_DEV_INFO` gönderir ve en çok 8 sn bekler. Yanıt gelirse durum şeridi "Telsiz yanıt verdi ✓ (ürün, firmware)" der ve bilgi kartı dolar; gelmezse bağlantı bırakılmaz ama "Telsiz yanıt vermiyor ⚠" ile uyarılır. En olası neden **gelen (incoming) COM portunu seçmektir** (Windows'ta ör. COM5 gelen, COM6 giden olabilir: gelen porta açma başarılı olur ama telsiz yanıt vermez); ya da telsiz başka bir istemciye bağlıdır. **Başka port seç…** ile diğerini deneyin, **Aynı portu yeniden sına** ile aynı portu tekrar sınayın. Seçilen portun türü (`SerialPort.getInfo()`: Bluetooth seri / USB / bilinmiyor) durum şeridinde gösterilir; Windows'taki sanal Bluetooth COM portlarında tür bilgisi genellikle boştur.

**Port seçicide telsiz bulunmuyor.** Chrome Bluetooth seri hizmeti süzgecini destekliyorsa seçici önce bununla açılır; desteklenmiyorsa sessizce süzgeçsiz listeye döner. Süzgeç portunuzu gizliyorsa **Tüm portları göster…** düğmesini kullanın. Listede *Bluetooth bağlantısı üzerinden Standart Seri (COMn)* satırları görünür; telsiz için **giden (outgoing)** olan çalışır (Windows: Aygıt Yöneticisi → Bağlantı Noktaları (COM ve LPT)).

**Otomatik bul.** Bu siteye daha önce izin verilmiş portları (`navigator.serial.getPorts()`) sırayla açar (port başına en çok 25 sn), `GET_DEV_INFO` ile sınar, ilk yanıt verenle bağlanır ve yanıt vermeyenleri kapatır. Hiç izinli port yoksa sizi **Bağlan**'a yönlendirir. Başarılı port bu oturumda "son çalışan port" olarak (yalnız bellekte) hatırlanır; sonraki **Bağlan** önce onu dener, açılmazsa port seçici için **Başka port seç…** çıkar.

**Başka sekme / bağlantıyı yenile.** Aynı panelin başka bir sekmesi telsize bağlıysa (aynı tarayıcıda, `BroadcastChannel`) sayfanın üstünde sarı uyarı çıkar: telsiz tek bağlantı kabul eder. **Diğer sekmedeki bağlantıyı kapat** o sekmeden bağlantıyı temizce kapattırır; kapanınca uyarı kalkar ve **Bağlan** yeniden denenebilir. Port açma hatasında veya yanıtsızlıkta hata kutusunda ayrıca **Bağlantıyı yenile** vardır: bu sekmenin bağlantısını kapatır, bu sekmede açık kalmış izinli portları kapatmayı dener ve arayüzü sıfırlar (kilitli akışlı bir port kapatılamazsa sayfayı yeniden yüklemeniz önerilir). Bağlıyken bir okuma zaman aşımına uğrarsa aynı öneri gösterilir. Başka bir programın (ör. PowerShell) tuttuğu portu bu sayfa serbest bırakamaz; o programı kapatın.

- **Bağlanırken geçen süre gösterilir** ("Bluetooth bağlantısı kuruluyor… 12 sn"). Bluetooth bağlantısı birkaç saniye, bazen yarım dakikaya kadar sürebilir; bu normaldir. 60 sn içinde kurulamazsa sayfa zaman aşımı bildirir ve portu kapatmayı dener.
- **Port seçici iptal edilirse** sayfa yalnızca "Port seçilmedi." der.
- **Bağlantı koparsa** (telsiz kapandı, menzil dışı, port kayboldu) sayfa arayüzü sıfırlar ve bunu bildirir; yeniden **Bağlan**'a basın.

**BLE (telefon) bağlanamıyor veya komut hata veriyor.** Sayfa hatanın türüne göre (eşleştirme, servis bulunamadı, zaman aşımı, kopma, izin) olası nedenleri listeler. Genel liste:

1. **Eşleştirme gerekiyor** (GATT "Insufficient authentication/encryption" benzeri hata): ilk komutta çıkan Android eşleştirme penceresini onaylayın; olmazsa telefonun Bluetooth ayarlarından telsizi **unutup** yeniden eşleştirin. Eşleştirme hatasında kalan okumalar denenmez; yazma komutları hiçbir koşulda otomatik yeniden denenmez.
2. **VERO HT** uygulamasını ve telsize bağlı diğer uygulamaları kapatın (tek BLE istemcisi).
3. Telsizin Bluetooth'unu kapatıp açın (veya telsizi kapatıp açın).
4. Telefonda Bluetooth açık olsun; Android'de Chrome için konum izni ve konum hizmeti gerekebilir.
5. Listede doğru cihazı seçtiğinizden emin olun; "Seçilen cihazda GAIA servisi bulunamadı" yanlış cihazın göstergesidir.

60 sn içinde bağlanılamazsa sayfa zaman aşımı bildirir ve GATT bağlantısını keser; **Aynı cihazla tekrar dene** ve **Başka cihaz seç…** düğmeleri vardır. Bağlantı koparsa (`gattserverdisconnected`) arayüz sıfırlanır ve bildirilir.

## Güvenlik

- Yazma, yedek dosyası indirilmeden ve risk kutusu işaretlenmeden açılmaz.
- Sayfa yalnız **açık izin listesindeki** komutları gönderebilir: salt okunur komutlar (kesin yükleriyle) ve iki korumalı yazma, `SET_DID` ile `SET_MSG`. Listede olmayan hiçbir komut, grup veya yük gönderilemez; kütüphane düzeyinde reddedilir.
- `SET_DID` yalnız tam 34 baytlık ve kimlik ile satıcı alanları telsizden okunanla **aynı** olan yükleri kabul eder.
- `SET_MSG` yalnız `00000000` + ASCII/satır sonu (1–50 bayt) yükünü ve ancak mesaj o oturumda telsizden okunduktan sonra kabul eder. Piksel ve satır sınırı sayfa/kütüphane doğrulamasıdır (`validateBootMessage`); yazma korumasında yalnız bayt kuralı vardır, böylece taşan eski mesaj geri alınabilir.
- Her yazmadan sonra değer telsizden geri okunur ve karşılaştırılır. Yazma komutları hiçbir koşulda otomatik yeniden denenmez.
- Tam yedekte `READ_RF_CH` kanalları tek tek, art arda okunur; zaman aşımında yedek durur, devam etmez.
- Telsiz `SET_DID` için uzunluk denetimi yapmaz; bu yüzden yük uzunluğu kodda sabitlenmiştir.

## Denenenler

| Ne | Durum |
|---|---|
| `GET_DID` okuma, Windows Bluetooth COM portu üzerinden, gerçek VR-N76 | doğrulandı |
| `SET_DID` yazma + güç döngüsü (aynı çerçeveler, Python/WinRT aracıyla) | gerçek VR-N76'da doğrulandı: `TA2BI`, `TA2BI_N76` |
| Yeni ad: BLE reklamı, iOS ve Android | görüldü |
| Yeni adla resmî mobil uygulama bağlantısı, KISS/APRS (BLE TNC) | çalıştı |
| `SET_MSG` ile açılış mesajı yazma (aynı çerçeve biçimi, Python aracıyla) | gerçek VR-N76'da yazıldı ve doğrulandı |
| `GET_DEV_INFO`, `GET_MSG` ve tam yedekteki tüm salt okunur komutlar (kanal 0–31 dahil), Python sondasıyla | gerçek VR-N76'da yalnız okuma olarak doğrulandı |
| Bu web sayfasının yeni yolları (telsiz bilgisi, açılış mesajı yazma/geri alma, tam yedek) | **yalnız simülatör ve birim testleriyle** doğrulandı; gerçek telsize bu sayfadan yazılmadı/okunmadı |
| Bu web sayfasının Bluetooth adı yazma yolu | simülatör ve birim testleriyle doğrulandı; gerçek telsize bu sayfadan yazılmadı |
| **BLE (Web Bluetooth) taşıyıcısı**: GATT bağlanma, servis/karakteristik bulma, parçalı bildirimler, yanıtlı/parçalı yazma, hata açıklamaları | HTCommander "web" profili ve resmî uygulama analizinden uyarlandı; **yalnız sahte `navigator.bluetooth` nesneleri, simülatör ve birim testleriyle** doğrulandı. **Gerçek telsizde BLE komutu bu depodan henüz denenmedi** (telefonla denenecek; sonuç sonra eklenecek). Önceki kayıt: PC taramamızda eşleştirme yapılmadığı için BLE yazma ATT hatası 5 (yetersiz kimlik doğrulama) verdi |
| Mobil arayüz (≥44 px dokunma hedefleri, ≥16 px alan yazısı, 360/390/412 px) | masaüstü tarayıcıda dar pencere emülasyonuyla denendi; gerçek telefonda denenmedi |
| Windows Classic listesi | önbellek nedeniyle eski adı gösterebilir |
| 10 karakterden uzun ad; 50 baytlık açılış mesajı; boş açılış mesajı | gerçek telsizde denenmedi (boş mesaj bu araçta yazılmaz) |
| Açılış mesajı ekran düzeni (satır sonu ile çok satır, orantılı yazı tipi, 155 px taşma, 18 px aralık) | kural telsiz yazılımının kod analizinden. **Gerçek VR-N76'da doğrulandı:** 5 satırlık mesaj (web sayfasından yazıldı) tüm satırlarıyla düzgün göründü; `TA2BI_N76` (71 px) görünüyor, 28 karakterlik tek satır (202 px) görünmüyor. Piksel sayıları, ortalama ve dikey düzen ayrıntısı ayrıca ölçülmedi |
| Çok satırlı mesajın web sayfasından yazılması | gerçek VR-N76'da çalıştı (kullanıcı testi: 5 satır yazıldı ve görüntülendi); geri okuma/geri alma ve ekran önizlemesinin doğruluğu gerçek telsizde ayrıca denenmedi, simülatör ve birim testleriyle doğrulandı |
| COM portu: açılış sonrası otomatik sınama (`GET_DEV_INFO`), "Otomatik bul", son çalışan portu önce deneme, port türü gösterimi, başka sekme uyarısı ve kapatma isteği, "Bağlantıyı yenile" | **yalnız sahte `navigator.serial` nesneleri, simülatör ve birim testleriyle** doğrulandı; gerçek Chrome'da Bluetooth seri hizmeti süzgeci ve `BroadcastChannel` davranışı, gerçek COM portlarında bu akış denenmedi |

Yalnız **tek bir VR-N76** üzerinde denenmiştir. Başka modeller için kullanmayın.

## Testler

```
node --test test/
```

Protokol kütüphanesi ([n76bt.js](n76bt.js)) gerçek telsizden alınan yanıtları (`GET_DID`, `GET_DEV_INFO`, `GET_MSG`), `SET_DID`/`SET_MSG` çerçeve ve yük düzenini (50 bayt sınırı, satır sonu, ASCII dışı reddi), piksel genişliği hesabını, 5 satır / 150 px / 50 bayt doğrulamasını, kelime sarmayı, bölünmüş akışı, izin listesi ve yazma korumalarını, kanalların art arda okunduğu tam yedeği, yedek dosyası biçimlerini ve sahte telsizle yazma/geri alma akışını sınar.

## Yerel çalıştırma

Web Serial güvenli bağlam ister; `file://` yerine yerel sunucu kullanın:

```
python -m http.server 8000
```

ve `http://localhost:8000` adresini açın. Sayfa dış kaynak (CDN, yazı tipi, görsel) yüklemez.

## Lisans ve atıf

[MIT](LICENSE). Kullanmak, değiştirmek ve dağıtmak serbesttir; **TA2BI ve TA4OHN adları ile lisans metni korunmalıdır** (kopyalarda ve türev çalışmalarda "TA2BI ve TA4OHN çalışmasına dayanır" gibi bir atıf yeterlidir).

Lisans yalnızca bu depodaki dosyalar için geçerlidir. Sayfa tasarımı DARD81 (Düzce Amatör Radyo ve Telsizciler Derneği) sitesinin renk paletinden esinlenmiştir; yalnız renkler kullanılmıştır, logo veya görsel alınmamıştır. Bu çalışma VGC, DARD81 veya telsizin üreticisiyle bağlantılı değildir; marka ve ürün adları sahiplerine aittir. Yazılım **hiçbir garanti olmadan**, kendi sorumluluğunuzda sunulur.

---

## English summary

Browser tool (Web Serial, Chrome/Edge) for the **VGC VR-N76** radio, over the PC's Bluetooth outgoing COM port: change the Bluetooth name (16-byte *model* field of vendor PS key `0xBD`, GAIA `SET_DID`, group 2 cmd 45) and the boot message (`SET_MSG`, cmd 67: 4 zero bytes + up to 50 ASCII chars), show radio info (`GET_DEV_INFO`: product, hardware, firmware), and download a **read-only full backup** (46 allow-listed read commands incl. channels 0–31, read one at a time). The full backup is for archiving only; restoring channels/settings is **not** implemented, only the Bluetooth name and boot message have a restore. Only allow-listed commands can be sent; every write needs a downloaded backup and a risk confirmation, is read back and verified, and is never retried. Verification: `SET_MSG`/`SET_DID` and the read-only probes were run on a real VR-N76 with a Python tool; the new web paths are verified with the built-in simulator and unit tests only. Joint work of **TA2BI** and **TA4OHN**, MIT licensed (keep the attribution). Use at your own risk; tested on a single VR-N76.
