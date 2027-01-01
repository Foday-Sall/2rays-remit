// The start of a real photo file, with its width and height. The picture itself is left out.
const size = (w: number, h: number, bytes: 2 | 4) => {
  const b = Buffer.alloc(bytes * 2);
  b.writeUIntBE(w, 0, bytes);
  b.writeUIntBE(h, bytes, bytes);
  return b;
};
export const png = (w = 800, h = 600) => Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13]), Buffer.from("IHDR"), size(w, h, 4), Buffer.from([8, 2, 0, 0, 0])]).toString("base64");
export const jpeg = (w = 800, h = 600) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xc0, 0, 17, 8]), size(h, w, 2), Buffer.from([3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1])]).toString("base64");
