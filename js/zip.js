// Minimaler ZIP-Leser/-Schreiber (Schreiben unkomprimiert, Lesen: store + deflate).
const CRC = new Uint32Array(256).map((_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
export function crc32(u8) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

/** entries: [{name, data: Blob|string}] -> Blob */
export async function writeZip(entries) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  for (const e of entries) {
    const blob = e.data instanceof Blob ? e.data : new Blob([e.data]);
    const crc = crc32(new Uint8Array(await blob.arrayBuffer()));
    const name = enc.encode(e.name);
    const head = (central) => {
      const v = new DataView(new ArrayBuffer(central ? 46 : 30));
      let p = 0;
      const u16 = x => { v.setUint16(p, x, true); p += 2; };
      const u32 = x => { v.setUint32(p, x, true); p += 4; };
      u32(central ? 0x02014b50 : 0x04034b50);
      if (central) u16(20);
      u16(20); u16(0x0800); u16(0); u16(0); u16(0x21);
      u32(crc); u32(blob.size); u32(blob.size); u16(name.length); u16(0);
      if (central) { u16(0); u16(0); u16(0); u32(0); u32(offset); }
      return v.buffer;
    };
    central.push(head(true), name);
    parts.push(head(false), name, blob);
    offset += 30 + name.length + blob.size;
    if (offset > 0xFFFFFFF0) throw new Error('Die Sicherung wäre größer als 4 GB.');
  }
  const size = central.reduce((s, b) => s + b.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
}

/** Blob -> { names, read(name) -> Uint8Array|null } */
export async function openZip(blob) {
  const tailStart = Math.max(0, blob.size - 65557);
  const tail = new DataView(await blob.slice(tailStart).arrayBuffer());
  let e = tail.byteLength - 22;
  while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Keine gültige ZIP-/Word-Datei.');
  const count = tail.getUint16(e + 10, true), cdSize = tail.getUint32(e + 12, true), cdOff = tail.getUint32(e + 16, true);
  const cd = new DataView(await blob.slice(cdOff, cdOff + cdSize).arrayBuffer());
  const files = new Map();
  const dec = new TextDecoder();
  for (let i = 0, p = 0; i < count; i++) {
    if (p + 46 > cd.byteLength || cd.getUint32(p, true) !== 0x02014b50) throw new Error('Beschädigtes Archiv.');
    const nl = cd.getUint16(p + 28, true);
    files.set(dec.decode(new Uint8Array(cd.buffer, p + 46, nl)), {
      method: cd.getUint16(p + 10, true), csize: cd.getUint32(p + 20, true), size: cd.getUint32(p + 24, true), off: cd.getUint32(p + 42, true),
    });
    p += 46 + nl + cd.getUint16(p + 30, true) + cd.getUint16(p + 32, true);
  }
  return {
    names: [...files.keys()],
    async read(name) {
      const f = files.get(name);
      if (!f) return null;
      if (f.size > 200e6) throw new Error('Datei im Archiv ist zu groß.');
      const lh = new DataView(await blob.slice(f.off, f.off + 30).arrayBuffer());
      const start = f.off + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
      const raw = blob.slice(start, start + f.csize);
      if (f.method === 0) return new Uint8Array(await raw.arrayBuffer());
      if (f.method !== 8) throw new Error('Nicht unterstützte Komprimierung.');
      return new Uint8Array(await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    },
  };
}
