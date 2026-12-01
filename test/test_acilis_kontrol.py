import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "tools"))
import acilis_mesaji_kontrol as K


class AcilisMesaji(unittest.TestCase):
    def test_gercek_cihaz_gozlemleri(self):
        # Gerçek VR-N76'da: TA2BI_N76 görünüyor, 28 karakterlik tek satır görünmüyor.
        self.assertEqual(K.piksel("TA2BI_N76"), 71)
        self.assertEqual(K.piksel("MURAT OZ TA2BI dard81.org.tr"), 202)
        self.assertTrue(K.kontrol("TA2BI_N76")[0])
        self.assertFalse(K.kontrol("MURAT OZ TA2BI dard81.org.tr")[0])

    def test_iki_satir_sigar(self):
        ok, hatalar, satirlar = K.kontrol("MURAT OZ TA2BI\ndard81.org.tr")
        self.assertTrue(ok, hatalar)
        self.assertEqual([px for _, px in satirlar], [K.piksel("MURAT OZ TA2BI"), K.piksel("dard81.org.tr")])

    def test_sinirlar(self):
        self.assertEqual(K.piksel("i" * 30), 150)
        self.assertTrue(K.kontrol("i" * 30)[0])
        self.assertFalse(K.kontrol("i" * 31)[0])
        self.assertTrue(K.kontrol("\n".join(["A"] * 5))[0])
        self.assertFalse(K.kontrol("\n".join(["A"] * 6))[0])
        self.assertFalse(K.kontrol("A" * 51)[0])          # bayt sınırı da satır sınırından önce işler
        self.assertFalse(K.kontrol("")[0])
        self.assertFalse(K.kontrol("Türkçe")[0])

    def test_sarma_sigar_ve_bilgiyi_korur(self):
        s = K.sar("MURAT OZ TA2BI dard81.org.tr")
        self.assertTrue(K.kontrol(s)[0], K.kontrol(s))
        self.assertEqual(s.replace("\n", " "), "MURAT OZ TA2BI dard81.org.tr")
        uzun = K.sar("W" * 40)
        self.assertTrue(all(K.piksel(x) <= 150 for x in uzun.split("\n")))
        self.assertEqual(uzun.replace("\n", ""), "W" * 40)


if __name__ == "__main__":
    unittest.main()
