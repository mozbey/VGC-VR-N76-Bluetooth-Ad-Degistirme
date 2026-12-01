import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const N = createRequire(import.meta.url)('../n76bt.js');

// Gerçek VR-N76'dan okunan yanıt (COM üzerinden GET_DID): model "TA2BI_N76"
const REAL_REPLY = 'ff0100230002803600303030312d303030332d31000000000054413242495f4e3736000000000000000001';
const ORIGINAL = N.fromHex('303030312d303030332d31000000000056522d4e3736000000000000000000000001'); // model "VR-N76"

test('GET_DID isteği ve gerçek yanıt çözümleme', () => {
  assert.equal(N.toHex(N.buildFrame(2, 54)), 'ff01000000020036');
  const [f] = new N.FrameParser().push(N.fromHex(REAL_REPLY));
  assert.equal(f.cmd, 0x8036);
  assert.equal(f.payload[0], 0);
  const d = N.parseDid(f.payload.slice(1));
  assert.deepEqual(d, { id: '0001-0003-1', model: 'TA2BI_N76', vendor: 1 });
});

test('SET_DID çerçevesi: yalnız model alanı değişir, orijinal belgelenmiş çerçeveyle aynı', () => {
  const blob = N.withModel(ORIGINAL, 'TA2BI');
  assert.equal(N.toHex(blob), '303030312d303030332d31000000000054413242490000000000000000000000' + '0001');
  assert.equal(N.toHex(N.buildFrame(2, 45, blob)), 'ff0100220002002d' + N.toHex(blob));
  for (let i = 0; i < 34; i++) if (i < 16 || i >= 32) assert.equal(blob[i], ORIGINAL[i]);
});

test('ayrıştırıcı bölünmüş ve art arda gelen çerçeveleri ve çöp baytları işler', () => {
  const p = new N.FrameParser();
  const raw = N.fromHex(REAL_REPLY);
  const stream = Uint8Array.of(0x00, 0xFF, 0x12, ...raw, ...raw);
  const got = [];
  for (let i = 0; i < stream.length; i += 7) got.push(...p.push(stream.subarray(i, i + 7)));
  assert.equal(got.length, 2);
  assert.ok(got.every(f => f.payload.length === 35));
});

test('ad doğrulama', () => {
  for (const ok of ['TA2BI', 'TA2BI_N76', 'A', 'a-b c', 'X'.repeat(16)]) assert.equal(N.validateName(ok), null, ok);
  for (const bad of ['', 'X'.repeat(17), 'Türkçe', 'a.b', 'a/b', 'ş']) assert.notEqual(N.validateName(bad), null, bad);
  assert.throws(() => N.withModel(ORIGINAL, 'ş'));
});

test('oturum: yaz, geri oku, doğrula (sahte telsiz)', async () => {
  const sim = N.createSimulator(ORIGINAL);
  const radio = new N.Radio(sim.io, 500); sim.radio = radio;
  const cur = await radio.getDid();
  assert.equal(N.parseDid(cur).model, 'VR-N76');
  const back = await radio.setDid(N.withModel(cur, 'TA2BI_N76'));
  assert.equal(N.parseDid(back).model, 'TA2BI_N76');
  assert.equal(N.parseDid(sim.blob).model, 'TA2BI_N76');
  // geri alma: yedek değeri aynı yolla
  await radio.setDid(ORIGINAL);
  assert.equal(N.toHex(sim.blob), N.toHex(ORIGINAL));
});

test('koruma: okumadan yazma, kimlik/satıcı değişimi ve yanlış uzunluk reddedilir; telsize hiçbir şey gitmez', async () => {
  const sim = N.createSimulator(ORIGINAL);
  const radio = new N.Radio(sim.io, 500); sim.radio = radio;
  await assert.rejects(radio.setDid(ORIGINAL), /Önce telsizden okuyun/);
  await radio.getDid();
  const writesAfterRead = sim.writes.length;
  const badId = ORIGINAL.slice(); badId[0] ^= 1;
  const badVendor = ORIGINAL.slice(); badVendor[33] = 2;
  await assert.rejects(radio.setDid(badId), /reddedildi/);
  await assert.rejects(radio.setDid(badVendor), /reddedildi/);
  await assert.rejects(radio.setDid(ORIGINAL.slice(0, 33)), /34 bayt/);
  assert.equal(sim.writes.length, writesAfterRead);
});

test('beklenmeyen uzunlukta GET_DID yanıtı reddedilir', async () => {
  const io = { write: () => Promise.resolve() };
  const radio = new N.Radio(io, 500);
  const p = radio.getDid();
  radio.feed(N.buildFrame(2, 54 | 0x8000, Uint8Array.of(0, 1, 2, 3)));
  await assert.rejects(p, /Beklenmeyen DID uzunluğu/);
});

test('zaman aşımı', async () => {
  const radio = new N.Radio({ write: () => Promise.resolve() }, 50);
  await assert.rejects(radio.getDid(), /zaman aşımı/);
});
