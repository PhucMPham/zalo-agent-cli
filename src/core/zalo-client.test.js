import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import os from "os";
import { join } from "path";
import { readImageMetadata } from "./zalo-client.js";

/** A WebP header: RIFF, WEBP, the chunk name, then the chunk's first bytes from offset 20. */
function webp(kind, from20) {
    const b = Buffer.alloc(40);
    b.write("RIFF", 0, "latin1");
    b.write("WEBP", 8, "latin1");
    b.write(kind, 12, "latin1");
    Buffer.from(from20).copy(b, 20);
    const file = join(fs.mkdtempSync(join(os.tmpdir(), "zca-")), "a.webp");
    fs.writeFileSync(file, b);
    return file;
}

test("readImageMetadata reads the size of the three kinds of WebP", async () => {
    // 600 x 400: VP8X keeps size-1 in 3 bytes each from offset 24
    const x = await readImageMetadata(webp("VP8X", [0, 0, 0, 0, 0x57, 0x02, 0, 0x8f, 0x01, 0]));
    assert.deepEqual([x.width, x.height, x.size], [600, 400, 40]);
    // lossy: start code 9d 01 2a at 23, then width and height as 16-bit
    const lossy = await readImageMetadata(webp("VP8 ", [0, 0, 0, 0x9d, 0x01, 0x2a, 0x58, 0x02, 0x90, 0x01]));
    assert.deepEqual([lossy.width, lossy.height], [600, 400]);
    // lossless: 0x2f, then 14 bits of width-1 and 14 bits of height-1
    const bits = Buffer.alloc(4);
    bits.writeUInt32LE(599 | (399 << 14));
    const lossless = await readImageMetadata(webp("VP8L", [0x2f, ...bits]));
    assert.deepEqual([lossless.width, lossless.height], [600, 400]);
    assert.equal(await readImageMetadata(webp("XXXX", [])), null);
});
