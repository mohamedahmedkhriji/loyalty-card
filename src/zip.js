// Small zip writer (no compression), enough for an Apple Wallet card.
import { crc32, inflateRawSync } from 'node:zlib';
// Reads the files whose name is wanted. Null when it is not a zip.
export function unzip(buf, wanted, max = 1_000_000) {
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])); if (end < 0) return null;
  const out = {}; let at = buf.readUInt32LE(end + 16);
  for (let i = 0, n = buf.readUInt16LE(end + 10); i < n; i++) {
    if (buf.readUInt32LE(at) !== 0x02014b50) break;
    const how = buf.readUInt16LE(at + 10), size = buf.readUInt32LE(at + 20), full = buf.readUInt32LE(at + 24), nl = buf.readUInt16LE(at + 28), name = buf.toString('utf8', at + 46, at + 46 + nl), head = buf.readUInt32LE(at + 42);
    at += 46 + nl + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
    if (!wanted(name) || full > max) continue;
    const start = head + 30 + buf.readUInt16LE(head + 26) + buf.readUInt16LE(head + 28), data = buf.subarray(start, start + size);
    out[name] = how === 8 ? inflateRawSync(data, { maxOutputLength: max }) : how === 0 ? data : null;
  }
  return out;
}
export function zip(files) {
  const parts = [], dir = []; let at = 0;
  for (const [name, data] of Object.entries(files)) {
    const n = Buffer.from(name), crc = crc32(data), h = Buffer.alloc(30), d = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0x21, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    d.writeUInt32LE(0x02014b50, 0); d.writeUInt16LE(20, 4); h.copy(d, 6, 4, 30); d.writeUInt32LE(at, 42);
    parts.push(h, n, data); dir.push(d, n); at += 30 + n.length + data.length;
  }
  const tail = Buffer.concat(dir), e = Buffer.alloc(22), k = Object.keys(files).length;
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(k, 8); e.writeUInt16LE(k, 10); e.writeUInt32LE(tail.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, tail, e]);
}
