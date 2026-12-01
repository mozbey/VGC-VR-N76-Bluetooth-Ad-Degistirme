# Protokol notları

Telif (c) 2026 TA2BI ve TA4OHN, MIT. Yalnız Bluetooth adı ile ilgili kısım.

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

## GAIA çerçevesi

```
FF 01 <bayrak> <uzunluk> <grup:2 BE> <komut:2 BE> <yük...>
```

`uzunluk` yük uzunluğudur (başlık hariç). Yanıt: komut alanı `komut | 0x8000`, yükün ilk baytı durum (0 = başarılı), sonrası veridir.

| İşlem | Grup | Komut | Yük |
|---|---|---|---|
| `GET_DID` | 2 | 54 | boş |
| `SET_DID` | 2 | 45 | 34 bayt DID değeri |

Örnek, gerçek telsizden okuma (model `TA2BI_N76`):

```
>> ff01000000020036
<< ff01002300028036 00 303030312d303030332d310000000000 54413242495f4e373600000000000000 0001
```

Yanıt: 8 bayt başlık, durum `00`, sonra id16 (`0001-0003-1`), model (`TA2BI_N76`) ve satıcı (`0001`).

Örnek yazma (model `TA2BI`):

```
>> ff0100220002002d 303030312d303030332d310000000000 54413242490000000000000000000000 0001
```

## Davranış ve sınırlar

- Yeni ad **bir sonraki güç döngüsünde** uygulanır; `SET_DID` hemen yeniden başlatmaz.
- `SET_DID` PS `0xBD` ve onun EEPROM aynasını yazar; kalıcıdır.
- Telsiz `SET_DID` yük uzunluğunu denetlemez. 34 bayttan kısa yük kaydı bozar; bu yüzden araç yalnız tam 34 bayt gönderir ve kimlik (0–15) ile satıcı (32–33) alanlarını telsizden okunan değerle bayt bayt aynı tutar.
- Model alanı 16 baytlık kayda sığmak zorundadır; en çok 16 karakter. Üreticinin fabrika aracı `[0-9A-Za-z-]` ve boşluğa izin verir; firmware karakter denetimi yapmaz. `_` gerçek telsizde denendi (`TA2BI_N76`).
- Telsiz aynı anda tek SPP istemcisi kabul eder.
- Windows eşleşmiş cihaz adını önbelleğe alır; BLE için telefonlar GATT önbelleği tutabilir.
- Fiziksel kimlik (BD_ADDR, sınıf kodu) ve eşleşme anahtarları değişmez.
