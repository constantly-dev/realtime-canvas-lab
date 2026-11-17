// 가짜 이미지 생성기: 랜덤 지연 + 일부 실패 + 노이즈 PNG(data URL)
// PNG를 직접 인코딩(무압축 deflate)해서 브라우저/Node 어디서나 동작하고, 크기는 size로만 결정된다.

export const settings = { size: 128 }; // DebugPanel의 select가 바꾸고, 생성 버튼이 읽는다

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (b: Uint8Array) => {
  let c = 0xffffffff;
  for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

export function makePng(size: number): Uint8Array {
  // RGB 8bit 노이즈, 각 행 앞에 filter byte 0
  const raw = new Uint8Array(size * (size * 3 + 1));
  for (let o = 0; o < raw.length; o += 65536) crypto.getRandomValues(raw.subarray(o, Math.min(o + 65536, raw.length)));
  for (let y = 0; y < size; y++) raw[y * (size * 3 + 1)] = 0;

  // zlib: 헤더 + stored 블록(최대 65535바이트씩) + adler32
  const blocks = Math.ceil(raw.length / 65535);
  const z = new Uint8Array(2 + raw.length + blocks * 5 + 4);
  z.set([0x78, 0x01]);
  let p = 2;
  for (let i = 0; i < blocks; i++) {
    const part = raw.subarray(i * 65535, (i + 1) * 65535);
    z[p++] = i === blocks - 1 ? 1 : 0;
    z[p++] = part.length & 255; z[p++] = part.length >> 8;
    z[p++] = ~part.length & 255; z[p++] = (~part.length >> 8) & 255;
    z.set(part, p); p += part.length;
  }
  let a = 1, b = 0;
  for (const v of raw) { a = (a + v) % 65521; b = (b + a) % 65521; }
  new DataView(z.buffer).setUint32(p, ((b << 16) | a) >>> 0);

  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, size); dv.setUint32(4, size);
  ihdr.set([8, 2, 0, 0, 0], 8);
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", z), chunk("IEND", new Uint8Array())];
  const png = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
  let q = 0;
  for (const x of parts) { png.set(x, q); q += x.length; }
  return png;
}

function toDataUrl(png: Uint8Array) {
  let s = "";
  for (let i = 0; i < png.length; i += 8192) s += String.fromCharCode(...png.subarray(i, i + 8192));
  return "data:image/png;base64," + btoa(s);
}

export function generate({ size = 128, delayMs = 1000 + Math.random() * 7000, failRate = 0.2 } = {}): Promise<string> {
  return new Promise((resolve, reject) =>
    setTimeout(() => (Math.random() < failRate ? reject(new Error("fake generation failed")) : resolve(toDataUrl(makePng(size)))), delayMs),
  );
}
