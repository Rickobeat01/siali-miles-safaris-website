// One-off utility: generates simple solid-color placeholder PNGs
// for every image path referenced by database/seed.js, since the
// original project has no real photo assets included.
// Run with: node database/generate_placeholders.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const outDir = path.join(__dirname, '..', 'public', 'images');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

function crc32(buf) {
    let c;
    const table = crc32.table || (crc32.table = (() => {
        const t = [];
        for (let n = 0; n < 256; n++) {
            c = n;
            for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            t[n] = c;
        }
        return t;
    })());
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

function chunk(type, data) {
    const typeBuf = Buffer.from(type, 'ascii');
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length, 0);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function solidPng(width, height, [r, g, b]) {
    const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(width, 0);
    ihdrData.writeUInt32BE(height, 4);
    ihdrData[8] = 8;  // bit depth
    ihdrData[9] = 2;  // color type: RGB
    ihdrData[10] = 0; // compression
    ihdrData[11] = 0; // filter
    ihdrData[12] = 0; // interlace
    const ihdr = chunk('IHDR', ihdrData);

    const rowBytes = width * 3 + 1;
    const raw = Buffer.alloc(rowBytes * height);
    for (let y = 0; y < height; y++) {
        const rowStart = y * rowBytes;
        raw[rowStart] = 0; // filter type: none
        for (let x = 0; x < width; x++) {
            const px = rowStart + 1 + x * 3;
            raw[px] = r;
            raw[px + 1] = g;
            raw[px + 2] = b;
        }
    }
    const idat = chunk('IDAT', zlib.deflateSync(raw));
    const iend = chunk('IEND', Buffer.alloc(0));

    return Buffer.concat([sig, ihdr, idat, iend]);
}

// Muted safari-brand tones (deep green / gold / warm brown variants)
const images = {
    'safari.jpg': [90, 110, 78],
    'maasai-mara.jpg': [163, 120, 65],
    'amboseli.jpg': [120, 140, 110],
    'tsavo.jpg': [150, 100, 60],
    'nakuru.jpg': [95, 130, 120],
    'mount-kenya.jpg': [110, 120, 130],
    'diani.jpg': [90, 160, 170],
    'lake-nakuru.jpg': [95, 130, 120],
    'custom-safari.jpg': [180, 150, 90],
    'wildlife.jpg': [130, 110, 70],
    'safari-vehicle.jpg': [100, 90, 80],
    'mara-gallery.jpg': [163, 120, 65],
    'amboseli-gallery.jpg': [120, 140, 110],
    'tsavo-gallery.jpg': [150, 100, 60],
    'nakuru-gallery.jpg': [95, 130, 120]
};

for (const [filename, color] of Object.entries(images)) {
    const buf = solidPng(800, 500, color);
    // Files are named .jpg for compatibility with the seed data paths,
    // but contain valid PNG bytes -- browsers sniff content and still
    // display them, though replacing with real photos is recommended.
    fs.writeFileSync(path.join(outDir, filename), buf);
}

// Small favicon
fs.writeFileSync(path.join(outDir, 'favicon.png'), solidPng(64, 64, [31, 61, 43]));

console.log(`Generated ${Object.keys(images).length + 1} placeholder images in public/images/`);
