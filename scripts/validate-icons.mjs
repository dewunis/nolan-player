import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

const root = fileURLToPath(new URL("../", import.meta.url));
const signature = Buffer.from("89504e470d0a1a0a", "hex");
const crcTable = Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
    return n >>> 0;
});
function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}
function png(data, size, label) {
    assert(data.subarray(0, 8).equals(signature), `${label}: PNG signature`);
    let offset = 8, header, ended = false;
    const compressed = [];
    while (offset < data.length) {
        assert(offset + 12 <= data.length, `${label}: truncated chunk`);
        const length = data.readUInt32BE(offset);
        const type = data.toString("ascii", offset + 4, offset + 8);
        const end = offset + 8 + length;
        assert(end + 4 <= data.length, `${label}: chunk bounds`);
        assert.equal(crc32(data.subarray(offset + 4, end)), data.readUInt32BE(end), `${label}: ${type} CRC`);
        const payload = data.subarray(offset + 8, end);
        if (type === "IHDR") {
            assert.equal(offset, 8, `${label}: IHDR first`);
            assert.equal(length, 13);
            header = payload;
        }
        if (type === "IDAT") compressed.push(payload);
        offset = end + 4;
        if (type === "IEND") {
            assert.equal(length, 0);
            ended = true;
            break;
        }
    }
    assert(header && ended && compressed.length, `${label}: required chunks`);
    assert.equal(offset, data.length, `${label}: trailing bytes`);
    const width = header.readUInt32BE(0), height = header.readUInt32BE(4);
    assert.equal(width, size, `${label}: width`);
    assert.equal(height, size, `${label}: height`);
    assert.equal(header[8], 8, `${label}: 8-bit channels`);
    assert.equal(header[9], 6, `${label}: RGBA channels`);
    assert(header.subarray(10).every(byte => byte === 0), `${label}: standard noninterlaced encoding`);
    const decoded = inflateSync(Buffer.concat(compressed));
    const stride = width * 4;
    assert.equal(decoded.length, height * (stride + 1), `${label}: pixel stream length`);
    let previous = Buffer.alloc(stride), transparent = 0, opaque = 0;
    for (let y = 0; y < height; y++) {
        const filter = decoded[y * (stride + 1)];
        assert(filter <= 4, `${label}: filter type`);
        const row = Buffer.from(decoded.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
        for (let x = 0; x < stride; x++) {
            const a = x >= 4 ? row[x - 4] : 0, b = previous[x], c = x >= 4 ? previous[x - 4] : 0;
            const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
            const predictor = [0, a, b, Math.floor((a + b) / 2), pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
            row[x] = (row[x] + predictor) & 255;
        }
        for (let x = 3; x < stride; x += 4) {
            transparent += row[x] === 0 ? 1 : 0;
            opaque += row[x] === 255 ? 1 : 0;
        }
        previous = row;
    }
    assert(opaque > 0, `${label}: visible artwork`);
    return { transparent, opaque };
}
function expectedSize(path) {
    const name = basename(path);
    if (name === "app-icon.png") return 1024;
    if (name === "icon.png") return 512;
    if (name === "StoreLogo.png") return 50;
    const android = path.match(/mipmap-(mdpi|hdpi|xhdpi|xxhdpi|xxxhdpi)/);
    if (android) return (name.includes("foreground") ? 108 : 48) * { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }[android[1]];
    const size = name.match(/(?:Square|AppIcon-)?(\d+(?:\.\d+)?)(?:x\d+(?:\.\d+)?)?(?:@(\d+)x)?(?:Logo|-1)?\.png$/);
    assert(size, `No dimension expectation for ${path}`);
    return Number(size[1]) * Number(size[2] ?? 1);
}
function walk(directory) {
    return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
        const path = join(directory, entry.name);
        return entry.isDirectory() ? walk(path) : [path];
    });
}
const native = join(root, "src-tauri/icons");
const files = [join(root, "assets/branding/app-icon.png"), ...walk(native).filter(path => path.endsWith(".png"))];
for (const path of files) {
    const alpha = png(readFileSync(path), expectedSize(path), path);
    // The official mobile generator can flatten backgrounds; desktop/master retain alpha.
    const mobile = path.includes(join("icons", "android")) || path.includes(join("icons", "ios"));
    if (!mobile) assert(alpha.transparent > 0, `${path}: transparent outer area`);
}
const ico = readFileSync(join(native, "icon.ico"));
assert.equal(ico.readUInt16LE(0), 0);
assert.equal(ico.readUInt16LE(2), 1);
const count = ico.readUInt16LE(4), sizes = [];
let end = 6 + count * 16;
assert(end <= ico.length);
for (let i = 0; i < count; i++) {
    const entry = 6 + i * 16, size = ico[entry] || 256;
    assert.equal(ico[entry + 1] || 256, size);
    assert.equal(ico[entry + 3], 0);
    assert([0, 1].includes(ico.readUInt16LE(entry + 4)), "ICO planes (0 is permitted for PNG entries)");
    assert.equal(ico.readUInt16LE(entry + 6), 32);
    const length = ico.readUInt32LE(entry + 8), offset = ico.readUInt32LE(entry + 12);
    assert.equal(offset, end, "ICO contiguous nonoverlapping image bounds");
    end = offset + length;
    assert(end <= ico.length);
    png(ico.subarray(offset, end), size, `ICO ${size}`);
    sizes.push(size);
}
assert.equal(end, ico.length);
assert.deepEqual(sizes.sort((a, b) => a - b), [16, 24, 32, 48, 64, 256]);

const icns = readFileSync(join(native, "icon.icns"));
assert.equal(icns.toString("ascii", 0, 4), "icns");
assert.equal(icns.readUInt32BE(4), icns.length);
const representations = { is32: 16, s8mk: 16, il32: 32, l8mk: 32, ic07: 128, ic08: 256, ic09: 512, ic10: 1024, ic11: 32, ic12: 64, ic13: 256, ic14: 512 };
const seen = new Set();
for (let offset = 8; offset < icns.length;) {
    assert(offset + 8 <= icns.length);
    const type = icns.toString("ascii", offset, offset + 4), length = icns.readUInt32BE(offset + 4);
    assert(length >= 8 && offset + length <= icns.length, `ICNS ${type}: record bounds`);
    assert(!seen.has(type) && representations[type], `ICNS ${type}: known unique representation`);
    seen.add(type);
    const payload = icns.subarray(offset + 8, offset + length), size = representations[type];
    if (type.startsWith("ic")) png(payload, size, `ICNS ${type}`);
    else if (type.endsWith("mk")) assert.equal(payload.length, size * size, `ICNS ${type}: alpha mask`);
    else {
        // Legacy RGB records encode each of three channels with Apple's RLE.
        let cursor = 0;
        for (let channel = 0; channel < 3; channel++) {
            let pixels = 0;
            while (pixels < size * size) {
                assert(cursor < payload.length, `ICNS ${type}: truncated RLE`);
                const control = payload[cursor++], run = control < 128 ? control + 1 : control - 125;
                cursor += control < 128 ? run : 1;
                pixels += run;
                assert(cursor <= payload.length && pixels <= size * size, `ICNS ${type}: RLE bounds`);
            }
        }
        assert.equal(cursor, payload.length, `ICNS ${type}: RGB channels`);
    }
    offset += length;
}
assert.deepEqual([...seen].sort(), Object.keys(representations).sort());
const config = JSON.parse(readFileSync(join(root, "src-tauri/tauri.conf.json"), "utf8"));
for (const path of config.bundle.icon) assert(existsSync(resolve(root, "src-tauri", path)), `Missing configured icon: ${path}`);
console.log(`PASS: ${files.length} PNG files (dimensions, CRC, decompression, RGBA, alpha); ICO [${sizes.join(", ")}]; ICNS ${seen.size} representations; ${config.bundle.icon.length} configured paths.`);
