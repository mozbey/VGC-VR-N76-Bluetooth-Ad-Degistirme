"""VR-N76 açılış mesajı denetleyicisi (çevrimdışı; telsize, Bluetooth'a veya COM portuna dokunmaz).

Telsiz mesajı satır sonu (0x0A) ile satırlara böler, her satırı orantılı yazı tipiyle ortalar. Satır genişliği
155 px'i aşarsa satır ekran dışına taşar ve görünmez. Bu araç mesajı web sayfasıyla aynı kurallarla denetler:
yalnız yazdırılabilir ASCII ve satır sonu, satır başına en çok 150 px, en çok 5 satır, toplam en çok 50 bayt.

  python tools/acilis_mesaji_kontrol.py "TA2BI_N76"
  python tools/acilis_mesaji_kontrol.py "MURAT OZ TA2BI dard81.org.tr" --sar     # kelimeleri satırlara sarar
  python tools/acilis_mesaji_kontrol.py "IKI\\nSATIR"                              # \\n = satır sonu

Telif (c) 2026 TA2BI ve TA4OHN, MIT.
"""
import argparse
import json
import pathlib
import sys

TABLO = json.loads((pathlib.Path(__file__).resolve().parent.parent / "data" / "font_genislik_v150.json").read_text(encoding="utf-8"))
MAX_PX, MAX_SATIR, MAX_BAYT, ORTA_GENISLIK = 150, 5, 50, 155


def piksel(satir):
    """Bir satırın piksel genişliği (0x20..0x7E dışı karakterlerde ValueError)."""
    toplam = 0
    for c in satir:
        if c not in TABLO:
            raise ValueError("desteklenmeyen karakter: %r" % c)
        toplam += TABLO[c]
    return toplam


def kontrol(metin):
    """-> (tamam, hatalar, [(satır, px), ...])"""
    hatalar = []
    if not metin.strip():
        return False, ["mesaj boş"], []
    for c in metin:
        if c != "\n" and c not in TABLO:
            hatalar.append("desteklenmeyen karakter: %r (yalnız yazdırılabilir ASCII ve satır sonu)" % c)
            return False, hatalar, []
    satirlar = [(s, piksel(s)) for s in metin.split("\n")]
    if len(metin.encode("ascii")) > MAX_BAYT:
        hatalar.append("%d bayt: en çok %d" % (len(metin), MAX_BAYT))
    if len(satirlar) > MAX_SATIR:
        hatalar.append("%d satır: en çok %d" % (len(satirlar), MAX_SATIR))
    for i, (s, px) in enumerate(satirlar, 1):
        if px > MAX_PX:
            hatalar.append("%d. satır %d px: en çok %d px sığar, ekran dışına taşar" % (i, px, MAX_PX))
    return not hatalar, hatalar, satirlar


def sar(metin):
    """Kelimeleri 150 px'e kadar satırlara sarar; 150 px'ten uzun tek kelimeyi karakter karakter böler."""
    satirlar = []
    for blok in metin.split("\n"):
        cur = ""
        for kelime in blok.split(" "):
            while piksel(kelime) > MAX_PX:
                k = 0
                while k < len(kelime) and piksel(kelime[:k + 1]) <= MAX_PX:
                    k += 1
                if cur:
                    satirlar.append(cur); cur = ""
                satirlar.append(kelime[:k]); kelime = kelime[k:]
            aday = kelime if not cur else cur + " " + kelime
            if piksel(aday) <= MAX_PX:
                cur = aday
            else:
                satirlar.append(cur); cur = kelime
        satirlar.append(cur)
    return "\n".join(satirlar)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("metin")
    ap.add_argument("--sar", action="store_true", help="kelimeleri satırlara sar")
    a = ap.parse_args()
    metin = a.metin.replace("\\n", "\n")
    if a.sar:
        metin = sar(metin)
        print("Sarılmış metin:\n" + metin.replace("\n", "\\n") + "\n")
    tamam, hatalar, satirlar = kontrol(metin)
    for i, (s, px) in enumerate(satirlar, 1):
        print("%d. satır %3d px  x=%5.1f  %r" % (i, px, (ORTA_GENISLIK - px) / 2, s))
    print("toplam %d bayt, %d satır" % (len(metin), len(satirlar)))
    if tamam:
        print("UYGUN: telsiz ekranına sığar.")
        return 0
    for h in hatalar:
        print("HATA:", h)
    return 1


if __name__ == "__main__":
    sys.exit(main())
