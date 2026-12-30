"""Regenerate the PNG app icons (same 3x3 mark as public/icon.svg)."""
import struct, zlib, pathlib

def png(size, path):
    def pixel(x, y):
        u, v = x * 90 / size, y * 90 / size
        for r, top in enumerate((18, 37, 56)):
            for c, left in enumerate((18, 37, 56)):
                if left <= u < left + 16 and top <= v < top + 16:
                    return (209, 166, 69) if r == 1 and c == 1 else (250, 247, 240)
        return (36, 83, 61)
    raw = b"".join(b"\0" + bytes(n for x in range(size) for n in pixel(x, y)) for y in range(size))
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    pathlib.Path(path).write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))

for size, name in ((192, "icon-192.png"), (512, "icon-512.png"), (180, "apple-touch-icon.png")):
    png(size, pathlib.Path(__file__).parent.parent / "public" / name)
