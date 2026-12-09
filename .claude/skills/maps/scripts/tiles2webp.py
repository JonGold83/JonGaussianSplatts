"""PNG dlaždice (z/x/y.png, XYZ) -> WebP s průhledností.
python tiles2webp.py <src_dir> <dst_dir> <max_zoom> <quality>"""
import os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

src, dst, maxz, q = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])


def conv(job):
    s, d = job
    if os.path.exists(d):
        return 0
    os.makedirs(os.path.dirname(d), exist_ok=True)
    im = Image.open(s)
    im = im.convert('RGBA') if im.mode != 'RGBA' else im
    if im.getextrema()[3][1] == 0:  # úplně průhledná dlaždice
        return 0
    im.save(d, 'WEBP', quality=q, method=5, alpha_quality=80)
    return 1


if __name__ == '__main__':
    jobs = []
    for z in sorted(os.listdir(src), key=lambda v: int(v) if v.isdigit() else -1):
        if not z.isdigit() or int(z) > maxz:
            continue
        for x in os.listdir(os.path.join(src, z)):
            for f in os.listdir(os.path.join(src, z, x)):
                if f.endswith('.png'):
                    jobs.append((os.path.join(src, z, x, f), os.path.join(dst, z, x, f[:-4] + '.webp')))
    with ProcessPoolExecutor() as ex:
        n = sum(ex.map(conv, jobs, chunksize=32))
    print(f'{len(jobs)} dlaždic, zapsáno {n}')
