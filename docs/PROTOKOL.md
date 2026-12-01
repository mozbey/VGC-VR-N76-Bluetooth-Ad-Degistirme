# Protokol notları

Telif (c) 2026 TA2BI ve TA4OHN, MIT. Bluetooth adı, açılış mesajı ve salt okunur yedekle ilgili kısım.

## Ad nereden geliyor

Telsiz her açılışta kalıcı PS anahtarı `0xBD` ("DID" kaydı) içindeki 16 baytlık model alanını okur ve Bluetooth yerel adı olarak uygular. Classic (SDP/inquiry) ve BLE (GAP + reklam) aynı adı gösterir. `VR-N76` dizgisi firmware içinde sabit olarak bulunmaz; ad bu kayıttan gelir.

DID değeri, 34 bayt:

| Bayt | Alan | VR-N76'da gözlenen |
|---|---|---|
| 0–15 | id16, NUL dolgulu ASCII | `0001-0003-1` |
| 16–31 | **model** (ad), NUL dolgulu ASCII | `VR-N76` |
| 32–33 | satıcı, u16 big-endian | `0001` |

## Aktarım

Telsiz Bluetooth Classic üzerinde 3 RFCOMM servisi sunar; GAIA komut hattı SDP'de **"SPP Dev"** (UUID `0x1101`) olarak görünür. Windows bu servise bağlanan bir giden sanal COM portu oluşturur; sayfa bu porta Web Serial ile bağlanır. Baud hızı sanal portta anlamsızdır (sayfa 115200 kullanır).

## BLE (Web Bluetooth) taşıyıcısı

Telefonlarda (Android Chrome) Bluetooth COM portu yoktur; sayfa telsize **GATT** üzerinden bağlanır. Aynı GAIA çerçeveleri (`FF 01 ...`) doğrudan yazma karakteristiğine gider; yanıtlar bildirim/indication olarak ATT MTU parçalarıyla gelir (varsayılan yük 20 bayt), `FrameParser` ile birleştirilir (örn. `GET_DID` yanıtı 43 bayt = 20 + 20 + 3).

| Rol | UUID |
|---|---|
| GAIA kontrol servisi (önce denenir) | `00001100-d102-11e1-9b23-00025b00a5a5` |
| Komut yazma | `00001101-d102-11e1-9b23-00025b00a5a5` |
| Yedek yazma (1101 yoksa) | `00001103-d102-11e1-9b23-00025b00a5a5` |
| Yanıt bildirimi/indication | `00001102-d102-11e1-9b23-00025b00a5a5` |
| Alternatif Benshi servisi (1100 yoksa) | `00000001-ba2a-46c9-ae49-01b0961f68bb` |
| Benshi yazma / bildirim | `...0002...` / `...0003-ba2a-46c9-ae49-01b0961f68bb` |

- Cihaz seçici `acceptAllDevices: true` ile açılır (`optionalServices`: iki servis). Telsiz reklamındaki ad değiştirilebildiği için ada göre süzme yapılmaz.
- Sıra: GATT bağlan → servis → yazma ve bildirim karakteristikleri → **bildirimleri aç** → ilk komut. Komutlar eşleştirme (bonding) ister; eşleşmemiş telefonda yazma "Insufficient Authentication" (ATT hata 5) ile reddedilebilir ve Android eşleştirme penceresi çıkabilir.
- Yazma: karakteristik yanıtlı yazmayı (`write`) destekliyorsa çerçeve tek `writeValueWithResponse` ile (uzun yazma; 62 baytlık `SET_MSG` çerçevesi için gerekir) gönderilir. Yalnız `writeWithoutResponse` varsa çerçeve 20 baytlık parçalara bölünüp sırayla yazılır. Hiçbir yazma otomatik yeniden denenmez.
- İzin listesi ve yazma korumaları taşıyıcıdan bağımsızdır (`Radio`); BLE katmanı yalnız bayt taşır.
- `gattserverdisconnected` olayı arayüzü sıfırlar. Bağlanma 60 sn ile sınırlıdır; süre dolarsa GATT bağlantısı kesilir.
- Kısıtlar: iOS Safari Web Bluetooth'u desteklemez; Web Bluetooth yalnız HTTPS/localhost'ta çalışır; telsiz aynı anda tek BLE istemcisi kabul eder (VERO HT kapalı olmalı). Gerçek telsizde `indicate`-yalnız bildirim kurulumunun zaman aşımına uğradığı durumlarda HTCommander okuma yoklamasına (poll) düşer; bu sayfada **yoklama yoktur**, bildirim açılamazsa bağlanma hata verir.

## GAIA çerçevesi

```
FF 01 <bayrak> <uzunluk> <grup:2 BE> <komut:2 BE> <yük...>
```

`uzunluk` yük uzunluğudur (başlık hariç). Yanıt: komut alanı `komut | 0x8000`, yükün ilk baytı durum (0 = başarılı), sonrası veridir. Aşağıda "yanıt verisi", durum baytı atılmış kısımdır.

## Komutlar (hepsi grup 2)

Sayfanın gönderebildiği **tüm** komutlar bunlardır. Başka grup, komut veya yük kütüphanede reddedilir (`isReadAllowed`, `Radio._guard`).

### Yazma (korumalı)

| İşlem | Komut | İstek yükü | Koruma |
|---|---|---|---|
| `SET_DID` | 45 | 34 bayt DID değeri | önce `GET_DID` okunmuş olmalı; id16 (0–15) ve satıcı (32–33) okunanla bayt bayt aynı; yük tam 34 bayt |
| `SET_MSG` | 67 | `00 00 00 00` + ASCII metin (satır sonu `0x0A`) | önce `GET_MSG` okunmuş olmalı; ilk 4 bayt sıfır; metin 1–50 bayt, yalnız `0x20–0x7E` ve `0x0A` (piksel/satır sınırı sayfada denetlenir, burada değil) |

İkisi de yazıldıktan sonra karşılık gelen `GET_*` ile geri okunur ve karşılaştırılır; asla otomatik yeniden denenmez.

### Okuma (salt okunur)

| İşlem | Komut | İstek yükü |
|---|---|---|
| `GET_DEV_ID` | 1 | boş |
| `GET_REG_TIMES` | 3 | boş |
| `GET_DEV_INFO` | 4 | `03` |
| `READ_SETTINGS` | 10 | boş |
| `READ_RF_CH` | 13 | 1 bayt kanal indeksi, 0–31; **tek tek** gönderilir |
| `GET_HT_STATUS` | 20 | boş |
| `GET_VOLUME` | 22 | boş |
| `READ_ADVANCED_SETTINGS` | 29 | boş |
| `READ_FREQ_RANGE` | 39 | boş |
| `GET_DID` | 54 | boş |
| `GET_PF` | 55 | boş |
| `READ_ADVANCED_SETTINGS2` | 63 | boş |
| `GET_MSG` | 68 | boş |
| `GET_APRS_PATH` | 72 | boş |
| `GET_POSITION` | 76 | boş |

`READ_RF_STATUS` (52, RSSI örneklemesini başlatır), bildirim kaydı (6/7), OTA ve diğer tüm komutlar listede **yok**.

## Telsiz bilgisi (`GET_DEV_INFO`)

İstek yükü `03`. Yanıt verisi:

| Bayt | Alan |
|---|---|
| 0 | satıcı |
| 1–2 | ürün, u16 BE |
| 3 | donanım |
| 4–5 | yazılım (firmware) numarası, u16 BE |
| 6… | devamı (sayfa yorumlamaz, ham gösterir) |

Gerçek VR-N76 yanıt verisi: `010103010096d06020540000` → satıcı 1, ürün `0x0103` (259), donanım 1, yazılım `0x0096` (150), devamı `d06020540000`.

## Açılış mesajı (`SET_MSG` / `GET_MSG`)

- `SET_MSG` yükü: 4 sıfır bayt + ASCII metin; **satır sonları `0x0A` olarak metne dahildir**. Toplam metin en çok 50 bayttır (satır sonları dahil; üreticinin fabrika uygulamasının sınırı). Sonuna NUL eklenmez.
- `GET_MSG` yanıt verisi: 4 sıfır bayt + metin, sonda NUL olabilir. Metin, 4. bayttan sonraki ilk NUL'a kadardır; satır sonları korunur. Başlık sıfır değilse sayfa değeri yorumlamaz ve mesaj bölümünü kapatır.

Gerçek VR-N76 yanıt verisi `0000000054413242495f4e373600` → metin `TA2BI_N76`.

Örnek yazma (`HI`):

```
>> ff01000600020043 00000000 4849
```

Boş mesaj bu araçla yazılmaz (gerçek telsizde denenmedi).

### Açılış ekranı düzeni (kod analizinden; 5 satırlık mesaj gerçek telsizde doğrulandı)

Kaynak: telsizin Bluetooth çipi uygulamasının (`vm.app`) açılış ekranı çizim işlevinin disassembly'si.

- Başlık (4 bayt) ≤ 2 sözcükse (boş mesaj) varsayılan açılış ekranı çizilir.
- Metin `0x0A` ile satırlara bölünür; her satır ayrı çizilir ve **ortalanır**: `x = (155 − genişlik) / 2`. Genişlik 155 px'i aşarsa `x` negatif olur ve satır ekran dışına taşar (hiçbir şey görünmez).
- Satır aralığı **18 px**; yığın dikey ortalanır (kullanılabilir yükseklik 124 px → en çok 6 satır; araç 5 ile sınırlar).
- Yazı tipi **orantılıdır**; `n76bt.js` içindeki tablo ASCII `0x20–0x7E` için piksel genişliklerini verir (örn. `i`=5, `W`=`M`=10, `m`=9, boşluk=4, `.`=5, `_`=8, çoğu harf ve rakam 8). Tablo dışı karakterler 8 px sayılır.
- Araç satır başına **150 px** sınırı kullanır (155 px'in 5 px altı), en çok 5 satır ve 50 bayt. Örnekler: `TA2BI_N76` = 71 px, `TA2BI dard81.org.tr` = 135 px, `MURAT OZ TA2BI dard81.org.tr` = 202 px (taşar), `i`×30 = 150 px.
- Örnek yük (`A` satır sonu `B`): `ff01000700020043 00000000 410a42`.

Kullanıcının gerçek telsizde gözlemi bu kurallarla uyumludur (`TA2BI_N76` görünür, 202 px'lik tek satır görünmez), ancak kural cihazda sistematik olarak sınanmadı.

## Bluetooth adı örnekleri

Gerçek telsizden okuma (model `TA2BI_N76`):

```
>> ff01000000020036
<< ff01002300028036 00 303030312d303030332d310000000000 54413242495f4e373600000000000000 0001
```

Yanıt: 8 bayt başlık, durum `00`, sonra id16 (`0001-0003-1`), model (`TA2BI_N76`) ve satıcı (`0001`).

Örnek yazma (model `TA2BI`):

```
>> ff0100220002002d 303030312d303030332d310000000000 54413242490000000000000000000000 0001
```

## Tam yedek

Sayfa yukarıdaki okuma tablosundaki komutları şu sırayla, **tek tek** (bir yanıt gelmeden sonrakini göndermeden) çalıştırır: `GET_DEV_INFO`, `GET_DEV_ID`, `GET_REG_TIMES`, `READ_SETTINGS`, `READ_ADVANCED_SETTINGS`, `READ_ADVANCED_SETTINGS2`, `READ_FREQ_RANGE`, `GET_DID`, `GET_PF`, `GET_MSG`, `GET_APRS_PATH`, `READ_RF_CH` 0…31, `GET_VOLUME`, `GET_HT_STATUS`, `GET_POSITION` (toplam 46). Bir komut zaman aşımına uğrarsa yedek durur; geç gelen bir yanıtın sonraki kanalın yanıtıyla karışmaması için devam edilmez.

JSON biçimi (`vr-n76-tam-yedek-1`): `komutlar` dizisinde her komut için `ad`, `grup`, `komut`, `istek` (onaltılık) ve `yanit` (durum baytı dahil, onaltılık); ayrıca geri alma için `get_did_payload` ve `get_msg_payload`. Yanıtlar yorumlanmaz, ham saklanır. **Kanal ve ayar geri yükleme uygulanmadı**; dosya arşiv içindir.

Yazma öncesi zorunlu yedek (`vr-n76-geri-alma-1`) yalnız `get_did_payload`, `get_msg_payload` ve okunaklı `id`, `model`, `vendor`, `acilis_mesaji` alanlarını içerir. Eski, yalnız `get_did_payload` içeren yedekler de okunur.

## Sahte telsiz (simülatör)

`createSimulator`, sayfadaki Simülatör modu ve testler içindir. `GET_DID`, `GET_DEV_INFO` ve `GET_MSG` gerçek biçimdedir; diğer okuma yanıtları yapay, sabit baytlardır (gerçek telsiz değerleri **değildir**). `READ_RF_CH` yanıtının başına kanal indeksini koyar; bu, gerçek telsizin yanıt düzeni hakkında bir iddia değildir.

## Doğrulama durumu

| Ne | Nasıl doğrulandı |
|---|---|
| `GET_DID`, `SET_DID`, güç döngüsüyle yeni ad | gerçek VR-N76, Python/WinRT aracı |
| `SET_MSG` ile açılış mesajı yazma | gerçek VR-N76, Python aracı, yazıldı ve geri okundu |
| `GET_DEV_INFO`, `GET_MSG` ve tüm salt okunur komutlar, kanal 0–31 dahil | gerçek VR-N76, Python sondası, yalnız okuma |
| Web sayfasından (Bluetooth COM portu, Web Serial) bağlanma, Bluetooth adı ve açılış mesajı yazma | gerçek VR-N76'da çalıştı (kullanıcı testi: adı ve açılış mesajını bu sayfayla yazdı, telsizden okuyarak doğrulandı) |
| Web sayfasındaki tam yedek ve yedek dosyasıyla geri alma | yalnız simülatör ve birim testleri; gerçek telsizde bu yollar sayfadan denenmedi |
| 50 baytlık veya boş açılış mesajı, ASCII dışı bayt içeren mesajın telsizdeki davranışı | denenmedi |
| Açılış ekranı düzeni: çok satır, orantılı genişlik, 155 px taşma, 18 px aralık | telsiz yazılımının kod analizi; **5 satırlık mesaj gerçek VR-N76'da düzgün göründü** (kullanıcı testi); tek tek piksel ölçümü ve ortalama ayrıca ölçülmedi |
| Çok satırlı mesajın web sayfasından yazılması | gerçek VR-N76'da çalıştı (kullanıcı testi: 5 satır yazıldı ve görüntülendi); geri okuma/geri alma ve ekran önizlemesinin doğruluğu gerçek telsizde ayrıca denenmedi, simülatör ve birim testleriyle doğrulandı |
| BLE taşıyıcısı (telefon): GATT, servis bulma, parçalı bildirim, yazma, eşleştirme hatası, kopma | HTCommander web profili ve resmî uygulama analizi; yalnız sahte `navigator.bluetooth` nesneleri, simülatör ve birim testleri. **Gerçek telsizde bu depodan BLE komutu henüz denenmedi.** Önceki PC taramasında eşleştirme olmadığı için BLE yazma ATT hata 5 verdi |
| COM portu: açılış sonrası `GET_DEV_INFO` sınaması (8 sn), "Otomatik bul", son çalışan port, port türü gösterimi, `BroadcastChannel('n76-panel')` ile sekme uyarısı/kapatma, "Bağlantıyı yenile" | yalnız sahte `navigator.serial` nesneleri (gerçek akışlarla), simülatör ve birim testleri. Gerçek Chrome'da Bluetooth service class süzgeci (`bluetoothServiceClassId`) ve `BroadcastChannel` davranışı, gerçek COM portlarında yanıtsızlık sınaması denenmedi |

## Davranış ve sınırlar

- Yeni ad **bir sonraki güç döngüsünde** uygulanır; `SET_DID` hemen yeniden başlatmaz.
- `SET_DID` PS `0xBD` ve onun EEPROM aynasını yazar; kalıcıdır.
- Telsiz `SET_DID` yük uzunluğunu denetlemez. 34 bayttan kısa yük kaydı bozar; bu yüzden araç yalnız tam 34 bayt gönderir ve kimlik (0–15) ile satıcı (32–33) alanlarını telsizden okunan değerle bayt bayt aynı tutar.
- Model alanı 16 baytlık kayda sığmak zorundadır; en çok 16 karakter. Üreticinin fabrika aracı `[0-9A-Za-z-]` ve boşluğa izin verir; firmware karakter denetimi yapmaz. `_` gerçek telsizde denendi (`TA2BI_N76`).
- Telsiz aynı anda tek SPP istemcisi kabul eder.
- Windows eşleşmiş cihaz adını önbelleğe alır; BLE için telefonlar GATT önbelleği tutabilir.
- Fiziksel kimlik (BD_ADDR, sınıf kodu) ve eşleşme anahtarları değişmez.
