# 生成扩展图标的简单脚本
import struct
import zlib
import os

def png_chunk(chunk_type, data):
    chunk = chunk_type + data
    return struct.pack(">I", len(data)) + chunk + struct.pack(">I", zlib.crc32(chunk) & 0xFFFFFFFF)

def make_png(size):
    sig = b'\x89PNG\r\n\x1a\n'
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    raw = b""
    for y in range(size):
        raw += b'\x00'
        for x in range(size):
            # 青蓝色
            raw += bytes([70, 130, 180])
    comp = zlib.compress(raw, 9)
    iend = png_chunk(b'IEND', b'')
    return sig + png_chunk(b'IHDR', ihdr) + png_chunk(b'IDAT', comp) + iend

os.makedirs("icons", exist_ok=True)
for s in [16, 32, 48]:
    open(f"icons/icon{s}.png", "wb").write(make_png(s))
print("Icons created.")
