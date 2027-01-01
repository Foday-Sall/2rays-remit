const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const MOST_PIXELS = 100_000_000; // a small file can open into a picture big enough to freeze the browser of whoever looks at it

// Only real JPEG or PNG bytes are kept, whatever the sender calls them.
export function imageType(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  return b.subarray(0, 8).equals(PNG) ? "image/png" : null;
}

// A JPEG is a list of blocks that each say how long they are. The one with the size comes before the picture.
function jpegPixels(b: Buffer) {
  let at = 2;
  while (at + 9 <= b.length && b[at] === 0xff) {
    const kind = b[at + 1];
    if (kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind)) return b.readUInt16BE(at + 5) * b.readUInt16BE(at + 7);
    if (kind === 0xda) return 0;
    at += kind === 0xff ? 1 : 2 + b.readUInt16BE(at + 2);
  }
  return 0;
}

const pngPixels = (b: Buffer) => (b.length >= 24 && b.toString("latin1", 12, 16) === "IHDR" ? b.readUInt32BE(16) * b.readUInt32BE(20) : 0);

export function isPhoto(b: Buffer) {
  const type = imageType(b);
  const pixels = type === "image/png" ? pngPixels(b) : type ? jpegPixels(b) : 0;
  return pixels > 0 && pixels <= MOST_PIXELS;
}
