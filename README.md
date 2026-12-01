# VGC VR-N76 Bluetooth Adı Değiştirme

VGC VR-N76 telsizinin Bluetooth adını (varsayılan `VR-N76`) bilgisayardan, tarayıcı üzerinden değiştirmek için araç.

**Sayfa:** https://mozbey.github.io/VGC-VR-N76-Bluetooth-Ad-Degistirme/

> **TA2BI** ve **TA4OHN**'nin ortak çalışmasıdır.

## Proje hakkında

Bu depo, VGC VR-N76 üzerinde yürütülen daha geniş bir inceleme çalışmasının **yalnız Bluetooth adı kısmını** içerir; başka bir şey paylaşılmamıştır.

Telsizin yayınladığı Bluetooth adı (Classic ve BLE) sabit bir metin değildir. Bluetooth çipindeki uygulama, her açılışta kalıcı belleğin `0xBD` kaydındaki ("DID") 16 baytlık **model** alanını okuyup yerel ad olarak uygular. Üreticinin kendi fabrika aracında "Device model" alanı da aynı kaydı yazar. Bu yüzden:

- Firmware değiştirilmez, imzaya dokunulmaz.
- Yalnız model alanı değişir; cihaz kimliği, satıcı alanı, BD_ADDR ve eşleşme anahtarları aynı kalır.
- Değişiklik kalıcıdır ve yeni ad telsiz **kapatılıp açılınca** görünür.
- Her zaman geri alınabilir (yedek + "Geri alma").

Sayfa telsizle, Windows'un Bluetooth **giden COM portu** üzerinden Web Serial ile konuşur. Teknik ayrıntı: [docs/PROTOKOL.md](docs/PROTOKOL.md).

## Kullanım

1. Telsizi bilgisayarla Bluetooth'tan eşleştirin. Telefondaki resmî uygulamayı ve benzeri programları kapatın (telsiz aynı anda tek seri bağlantı kabul eder).
2. Telsiz için bir **giden COM portu** olsun. Windows genellikle eşleştirmede kendisi oluşturur (Aygıt Yöneticisi → Bağlantı Noktaları: "Bluetooth bağlantısı üzerinden Standart Seri (COM…)"). Yoksa: *Ayarlar → Bluetooth ve cihazlar → Cihazlar → Diğer Bluetooth ayarları → COM Bağlantı Noktaları → Ekle → Giden*, telsizi seçin, hizmet olarak **SPP Dev**.
3. **Chrome** veya **Edge** ile sayfayı açın (Firefox/Safari Web Serial desteklemez).
4. **Bağlan** → telsizin COM portunu seçin → **Telsizden oku** → **yedeği indirin** → yeni adı yazın → **Adı yaz**.
5. Telsizi kapatıp açın. Windows ve telefonlar eski adı önbellekten gösterebilir; taramayı yenileyin, gerekirse eşleşmeyi silip yeniden ekleyin.

Sayfadaki **Simülatör** modu telsize hiçbir şey göndermeden akışı denemenizi sağlar.

Ad kuralları: 1–16 karakter; `A-Z a-z 0-9`, boşluk, `-` ve `_`. Türkçe harf yok.

### Geri alma

- Sayfada **İlk değere dön** (aynı oturumdaki ilk okuma), ya da önceki oturumdan indirdiğiniz yedek dosyasıyla **Yedek dosyasından dön…**
- Ya da adı elle `VR-N76` yazın.

## Güvenlik

- Yazma, yedek dosyası indirilmeden ve risk kutusu işaretlenmeden açılmaz.
- Sayfa yalnız iki komut gönderebilir: `GET_DID` (okuma) ve `SET_DID` (yazma). `SET_DID` yalnız tam 34 baytlık ve kimlik ile satıcı alanları telsizden okunanla **aynı** olan yükleri kabul eder; aksi halde hiçbir şey göndermeden reddeder.
- Yazma sonrası değer telsizden geri okunur ve karşılaştırılır. `SET_DID` hiçbir koşulda otomatik yeniden denenmez.
- Telsiz uzunluk denetimi yapmaz; bu yüzden yük uzunluğu kodda sabitlenmiştir.

## Denenenler

| Ne | Durum |
|---|---|
| `GET_DID` okuma, Windows Bluetooth COM portu üzerinden, gerçek VR-N76 | doğrulandı |
| `SET_DID` yazma + güç döngüsü (aynı çerçeveler, Python/WinRT aracıyla) | gerçek VR-N76'da doğrulandı: `TA2BI`, `TA2BI_N76` |
| Yeni ad: BLE reklamı, iOS ve Android | görüldü |
| Yeni adla resmî mobil uygulama bağlantısı, KISS/APRS (BLE TNC) | çalıştı |
| Windows Classic listesi | önbellek nedeniyle eski adı gösterebilir |
| Bu web sayfasının yazma yolu | simülatör ve birim testleriyle doğrulandı; gerçek telsize bu sayfadan yazılmadı |
| 10 karakterden uzun ad | gerçek telsizde denenmedi (üreticinin aracı 16 karaktere izin verir) |

Yalnız **tek bir VR-N76** üzerinde denenmiştir. Başka modeller için kullanmayın.

## Testler

```
node --test test/
```

Protokol kütüphanesi ([n76bt.js](n76bt.js)) gerçek telsizden alınan bir yanıtı, `SET_DID` çerçevesinin bayt düzenini, bölünmüş akışı, ad doğrulamayı, koruma kurallarını ve sahte telsizle yazma/geri alma akışını sınar.

## Yerel çalıştırma

Web Serial güvenli bağlam ister; `file://` yerine yerel sunucu kullanın:

```
python -m http.server 8000
```

ve `http://localhost:8000` adresini açın.

## Lisans ve atıf

[MIT](LICENSE). Kullanmak, değiştirmek ve dağıtmak serbesttir; **TA2BI ve TA4OHN adları ile lisans metni korunmalıdır** (kopyalarda ve türev çalışmalarda "TA2BI ve TA4OHN çalışmasına dayanır" gibi bir atıf yeterlidir).

Lisans yalnızca bu depodaki dosyalar için geçerlidir. Bu çalışma VGC veya telsizin üreticisiyle bağlantılı değildir; marka ve ürün adları sahiplerine aittir. Yazılım **hiçbir garanti olmadan**, kendi sorumluluğunuzda sunulur.

---

## English summary

Browser tool (Web Serial, Chrome/Edge) to change the Bluetooth name of the **VGC VR-N76** radio through the PC's Bluetooth outgoing COM port. It rewrites the 16-byte *model* field of the radio's vendor PS key `0xBD` using the vendor's own GAIA `SET_DID` command (group 2, cmd 45); the radio applies it as its Bluetooth local name at the next power-up. No firmware modification. A backup is mandatory before writing, the written value is read back and verified, and the tool can restore the original name. Joint work of **TA2BI** and **TA4OHN**, MIT licensed (keep the attribution). Use at your own risk; tested on a single VR-N76.
