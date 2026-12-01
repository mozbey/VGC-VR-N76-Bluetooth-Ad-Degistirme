# Açılış mesajı: nasıl çalışıyor, neden bazen görünmüyor

Telif (c) 2026 TA2BI ve TA4OHN, MIT. Yalnız açılış mesajıyla ilgili kısım.

## Sorun
VGC VR-N76'da açılış mesajı olarak kısa bir metin (`TA2BI_N76`, 71 px) açılış ekranında görünür, ama 28 karakterlik tek satırlık bir metin (`MURAT OZ TA2BI dard81.org.tr`, 202 px) **ekranda hiçbir şey göstermez**. Üreticinin fabrika uygulaması 50 karakterlik bir sınır koyar, ama ekrana sığma sınırı bundan çok daha dardır.

## Bulgular (telsiz yazılımındaki açılış ekranı çizimi, kod okuma)
- Mesaj kalıcı bellek kaydında tutulur: **4 bayt başlık (sıfır) + ASCII metin**. `SET_MSG` (grup 2, komut 67) ile yazılır, `GET_MSG` (komut 68) ile okunur. Başlık dışında içerik yoksa (boş mesaj) varsayılan açılış ekranı çizilir.
- **Çok satır desteği vardır.** Metin `\n` (0x0A) karakterinden bölünür: yazılımda bir işlev satırları sayar (1 + `\n` sayısı), başka bir işlev sonraki satırın başını bulur.
- Her satır **ayrı ayrı yatayda ortalanır**: `x = (155 - satır_genişliği) / 2`. Satır genişliği 155 px'ten büyükse `x` negatif olur ve satır ekranın solundan taşar, yani görünmez.
- Satırlar **18 piksel aralıkla** alt alta çizilir ve blok dikeyde de ortalanır (kullanılabilir yükseklik 124 px, en çok 6 satır sığar; araç güvenli tarafta kalıp 5 satırı sınır alır).
- **Yazı tipi orantılıdır.** Satır genişliği, her karakter için bir tablodan okunan piksel genişliklerinin toplamıdır. ASCII 0x20..0x7E tablosu `data/font_genislik_v150.json` dosyasında (örnekler: `i`=5, `.`=5, boşluk=4, çoğu harf ve rakam=8, `m`=9, `W` ve `M`=10). Diğer karakterler 8 veya 14 px sayılır. Tablo yazılım 0.9.3'te de 0.9.6-2'de de aynıdır.

## Kurallar (web sayfası ve `tools/acilis_mesaji_kontrol.py`)
| Kural | Değer | Neden |
|---|---|---|
| Karakterler | yazdırılabilir ASCII (0x20–0x7E) ve satır sonu | Ekran yazı tipinde Türkçe harf yok |
| Satır başına | en çok **150 px** | 155 px'te taşar, 5 px güvenlik payı |
| Satır sayısı | en çok **5** | 18 px aralık, 124 px yükseklik |
| Toplam | en çok **50 bayt** (satır sonları dahil) | Üretici sınırı |
| Boş mesaj | yazılmaz | Boş mesaj varsayılan ekranı çizer |


## ASCII çerçeve/şekil şablonları
Web sayfası, mesaj kutusundaki metnin satırlarını (en çok 3 satır, boş satırlar atılır) süsleyen şablonlar sunar (`applyBootTemplate`, `BOOT_TEMPLATES`; `n76bt.js`). Şablon yalnız metni düzenler; telsize hiçbir şey göndermez. Her şablon yalnız `0x20–0x7E` kullanır; sonuç `validateBootMessage` ile denetlenir (150 px/satır, 5 satır, 50 bayt) ve sığmazsa **metin değişmez**, gereken bayt/piksel Türkçe yazılır. **Geri al** tek adımdır (`createTemplateSession`).

Kenarlık satırı, en geniş (süslenmiş) metin satırının genişliğine en yakın tekrar sayısıyla kurulur: karakter genişliği `*`=7, `=`=7, `-`=7 px olduğundan fark en çok 3,5 px'tir (gereksinim ±8 px). Telsiz satırları ortaladığı için dolgu boşluğu eklenmez.

| Şablon | Biçim |
|---|---|
| Yıldız çerçeve | üst/alt `*` kenarlık; satırlar `* METIN *` |
| Çift çizgi | üst/alt `=` kenarlık; metin aynen |
| Köşeli | `[ METIN ]` (her satır) |
| Oklu | `>>> METIN <<<` (her satır) |
| Süslü | `~ METIN ~` (her satır, kenarlık yok) |
| Ayraçlı kart | ilk satır, `-` ayraç, sonraki satırlar (en az 2 satır) |

Örnek sığma sonuçları (`TA2BI` / `MURAT OZ` / `dard81.org.tr`, 3 satır): köşeli 40 bayt ve süslü 40 bayt, ayraçlı kart 42 bayt sığar; yıldız çerçeve 74 bayt, çift çizgi 56 bayt, oklu 52 bayt 50 baytı aşar ve reddedilir.

**Doğrulama:** yalnız simülatör ve birim testleri. Şablonların gerçek telsizde ekran görünümü (özellikle `*`, `=`, `~` kenarlıklarının görünümü ve ortalama) denenmedi; kullanıcı deneyecek. Önce kısa (2 satırlık) bir mesajla deneyin.

## Doğrulama durumu
| Ne | Durum |
|---|---|
| 9 karakterlik mesaj (`TA2BI_N76`, 71 px) | gerçek VR-N76'da görünüyor |
| 28 karakterlik tek satır (202 px) | gerçek VR-N76'da görünmüyor (kural ile uyumlu) |
| Piksel tablosu | telsiz yazılımından okundu; JS ve Python uygulamaları aynı tabloyu kullanır (testle karşılaştırıldı) |
| Çok satırlı mesajın gerçek telsizde görünmesi, 5 satır | **gerçek VR-N76'da doğrulandı** (kullanıcı testi): web sayfasıyla yazılan 5 satırın hepsi düzgün göründü. Dikey ortalama ve 18 px aralık ayrıca ölçülmedi |

## Kullanım
Web sayfasındaki **Açılış mesajı** kartı bu kuralları canlı gösterir (satır başına piksel sayacı, "Satırlara böl" düğmesi, 160×128 ekran önizlemesi). Komut satırında çevrimdışı denetim:

```
python tools/acilis_mesaji_kontrol.py "MURAT OZ TA2BI dard81.org.tr"          # 202 px: taşar
python tools/acilis_mesaji_kontrol.py "MURAT OZ TA2BI dard81.org.tr" --sar    # satırlara sarar ve denetler
python tools/acilis_mesaji_kontrol.py "MURAT OZ TA2BI\ndard81.org.tr"         # \n = satır sonu
python test/test_acilis_kontrol.py                                              # Python testleri
```

Kaynak kodlar: `n76bt.js` (`textWidthPx`, `validateBootMessage`, `wrapBootMessage`, `bootLayout`, `SET_MSG`/`GET_MSG`), `index.html` (arayüz ve önizleme), `tools/acilis_mesaji_kontrol.py` (çevrimdışı denetim), `test/` (Node ve Python testleri).
