/*
 * VGC VR-N76 Bluetooth adı değiştirme — protokol kütüphanesi
 * Telif (c) 2026 TA2BI ve TA4OHN — MIT lisansı (bkz. LICENSE).
 *
 * Telsizin Bluetooth adı, kalıcı PS anahtarı 0xBD'nin ("DID" kaydı) 34 baytlık değerindeki
 * 16 baytlık "model" alanından her açılışta üretilir. Bu alan GAIA grup 2, komut 45 (SET_DID)
 * ile yazılır; GET_DID (komut 54) ile okunur. Yeni ad bir sonraki güç döngüsünde uygulanır.
 *
 * DID değeri (34 bayt):  [0..15] id16 · [16..31] model (ad, NUL dolgulu) · [32..33] satıcı (u16, BE)
 * GAIA çerçevesi:        FF 01 <bayrak> <uzunluk> <grup:2 BE> <komut:2 BE> <yük>
 * Yanıt:                 komut | 0x8000, yük = <durum:1> <veri>
 *
 * Hem tarayıcıda (window.N76BT) hem Node'da (require / import) çalışır.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.N76BT = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const GROUP_BASIC = 0x0002;
  const CMD_SET_DID = 45;
  const CMD_GET_DID = 54;
  const DID_LEN = 34;
  const ID_END = 16;       // id16: [0, 16)
  const MODEL_END = 32;    // model: [16, 32), satıcı: [32, 34)
  const NAME_MAX = 16;
  const NAME_RE = /^[0-9A-Za-z_ -]+$/;
  const KNOWN_ID16 = '0001-0003-1';   // incelenen VR-N76'daki id16 (NUL'a kadar ASCII)

  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  function fromHex(s) {
    if (typeof s !== 'string' || s.length % 2 || /[^0-9a-f]/i.test(s)) throw new Error('Geçersiz onaltılık metin');
    const out = new Uint8Array(s.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(s.substr(i * 2, 2), 16);
    return out;
  }
  const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const asciiUntilNul = u8 => {
    let s = '';
    for (const b of u8) { if (b === 0) break; s += String.fromCharCode(b); }
    return s;
  };

  function buildFrame(group, cmd, payload) {
    payload = payload || new Uint8Array(0);
    if (payload.length > 255) throw new Error('Yük çok uzun');
    const f = new Uint8Array(8 + payload.length);
    f.set([0xFF, 0x01, 0x00, payload.length, group >> 8, group & 0xFF, cmd >> 8, cmd & 0xFF]);
    f.set(payload, 8);
    return f;
  }

  /** Akıştan GAIA çerçevelerini ayıklar. push(u8) → çerçeve dizisi. */
  class FrameParser {
    constructor() { this.buf = new Uint8Array(0); }
    push(chunk) {
      const merged = new Uint8Array(this.buf.length + chunk.length);
      merged.set(this.buf); merged.set(chunk, this.buf.length);
      this.buf = merged;
      const frames = [];
      for (;;) {
        let i = 0;
        while (i + 1 < this.buf.length && !(this.buf[i] === 0xFF && this.buf[i + 1] === 0x01)) i++;
        if (i + 1 >= this.buf.length) { this.buf = this.buf.slice(this.buf[this.buf.length - 1] === 0xFF ? this.buf.length - 1 : this.buf.length); break; }
        if (i > 0) this.buf = this.buf.slice(i);
        if (this.buf.length < 8) break;
        const total = 8 + this.buf[3];
        if (this.buf.length < total) break;
        const b = this.buf;
        frames.push({
          flags: b[2],
          group: (b[4] << 8) | b[5],
          cmd: (b[6] << 8) | b[7],
          payload: b.slice(8, total),
        });
        this.buf = b.slice(total);
      }
      return frames;
    }
  }

  function validateName(name) {
    if (typeof name !== 'string' || name.length < 1) return 'Ad boş olamaz.';
    if (name.length > NAME_MAX) return 'Ad en çok ' + NAME_MAX + ' karakter olabilir.';
    if (!NAME_RE.test(name)) return 'Yalnız harf (A-Z, a-z), rakam, boşluk, "-" ve "_" kullanılabilir.';
    return null;
  }

  function parseDid(blob) {
    if (!(blob instanceof Uint8Array) || blob.length !== DID_LEN) throw new Error('DID değeri ' + DID_LEN + ' bayt olmalı');
    return {
      id: asciiUntilNul(blob.subarray(0, ID_END)),
      model: asciiUntilNul(blob.subarray(ID_END, MODEL_END)),
      vendor: (blob[32] << 8) | blob[33],
    };
  }

  /** Mevcut DID değerinde yalnız model alanını değiştirir; id16 ve satıcı bayt bayt korunur. */
  function withModel(blob, name) {
    const err = validateName(name);
    if (err) throw new Error(err);
    parseDid(blob);
    const out = blob.slice();
    out.fill(0, ID_END, MODEL_END);
    for (let i = 0; i < name.length; i++) out[ID_END + i] = name.charCodeAt(i);
    return out;
  }

  /**
   * Telsiz oturumu. io = { write(u8) → Promise }. Gelen baytları feed(u8) ile besleyin.
   * Yalnız GET_DID ve SET_DID gönderilebilir. SET_DID yalnız bu oturumda okunan değerle
   * id16 + satıcı alanları aynı olan, tam 34 baytlık yüklere izin verir.
   * SET_DID asla otomatik yeniden denenmez.
   */
  class Radio {
    constructor(io, timeoutMs) {
      this.io = io;
      this.timeoutMs = timeoutMs || 6000;
      this.parser = new FrameParser();
      this.pending = null;
      this.baseline = null;
    }
    feed(chunk) {
      for (const f of this.parser.push(chunk)) {
        const p = this.pending;
        if (p && f.group === p.group && f.cmd === (p.cmd | 0x8000)) { this.pending = null; clearTimeout(p.timer); p.resolve(f); }
      }
    }
    _request(cmd, payload) {
      if (this.pending) return Promise.reject(new Error('Önceki istek sürüyor'));
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => { this.pending = null; reject(new Error('Telsiz yanıt vermedi (zaman aşımı)')); }, this.timeoutMs);
        this.pending = { group: GROUP_BASIC, cmd, resolve, timer };
        this.io.write(buildFrame(GROUP_BASIC, cmd, payload)).catch(e => { this.pending = null; clearTimeout(timer); reject(e); });
      });
    }
    async getDid() {
      const f = await this._request(CMD_GET_DID);
      if (f.payload[0] !== 0) throw new Error('GET_DID hata durumu: ' + f.payload[0]);
      const blob = f.payload.slice(1);
      if (blob.length !== DID_LEN) throw new Error('Beklenmeyen DID uzunluğu: ' + blob.length + ' (34 bekleniyordu)');
      if (!this.baseline) this.baseline = blob.slice();
      return blob;
    }
    async setDid(blob) {
      if (!this.baseline) throw new Error('Önce telsizden okuyun');
      if (!(blob instanceof Uint8Array) || blob.length !== DID_LEN) throw new Error('Yük tam ' + DID_LEN + ' bayt olmalı');
      if (!eq(blob.subarray(0, ID_END), this.baseline.subarray(0, ID_END)) || !eq(blob.subarray(MODEL_END), this.baseline.subarray(MODEL_END)))
        throw new Error('Yük, telsizin kimlik veya satıcı alanını değiştiriyor; reddedildi');
      const f = await this._request(CMD_SET_DID, blob);
      if (f.payload[0] !== 0) throw new Error('SET_DID hata durumu: ' + f.payload[0]);
      const back = await this.getDid();
      if (!eq(back, blob)) throw new Error('Geri okuma yazılan değerle uyuşmuyor');
      return back;
    }
  }

  /** Deneme için sahte telsiz: Radio.io olarak kullanılır, yanıtları radio.feed'e parçalı verir. */
  function createSimulator(initialBlob) {
    let blob = initialBlob.slice();
    const parser = new FrameParser();
    const sim = {
      radio: null,
      writes: [],
      get blob() { return blob.slice(); },
      io: {
        write(u8) {
          sim.writes.push(u8.slice());
          for (const f of parser.push(u8)) {
            let status = 0, data = new Uint8Array(0);
            if (f.group !== GROUP_BASIC) status = 1;
            else if (f.cmd === CMD_GET_DID) data = blob;
            else if (f.cmd === CMD_SET_DID) { if (f.payload.length === DID_LEN) blob = f.payload.slice(); else status = 1; }
            else status = 1;
            const reply = buildFrame(f.group, f.cmd | 0x8000, Uint8Array.of(status, ...data));
            // gerçek RFCOMM akışı gibi parçalı gelsin
            setTimeout(() => { sim.radio.feed(reply.slice(0, 5)); sim.radio.feed(reply.slice(5)); }, 5);
          }
          return Promise.resolve();
        },
      },
    };
    return sim;
  }

  function defaultBlob(model) {
    const b = new Uint8Array(DID_LEN);
    for (let i = 0; i < KNOWN_ID16.length; i++) b[i] = KNOWN_ID16.charCodeAt(i);
    for (let i = 0; i < model.length; i++) b[ID_END + i] = model.charCodeAt(i);
    b[33] = 1;
    return b;
  }

  return {
    GROUP_BASIC, CMD_SET_DID, CMD_GET_DID, DID_LEN, NAME_MAX, KNOWN_ID16,
    toHex, fromHex, buildFrame, FrameParser, validateName, parseDid, withModel, Radio, createSimulator, defaultBlob,
  };
});
