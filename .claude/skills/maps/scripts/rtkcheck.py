import os, re, glob
P = 'D:/WebODM/resources/app/data/media/project'
for t in sorted(glob.glob(P + '/[45]/task/*/')):
    parts = os.path.normpath(t).split(os.sep)
    imgs = sorted(f for f in os.listdir(t) if f.lower().endswith('.jpg'))
    b = open(os.path.join(t, imgs[len(imgs) // 2]), 'rb').read(300000)
    rtk = re.search(rb'RtkFlag="(\d+)"', b)
    std = re.search(rb'RtkStdLat="([\d.]+)"', b)
    model = re.search(rb'Model="([^"]+)"', b) or re.search(rb'<tiff:Model>([^<]+)', b)
    print(parts[-3], parts[-1][:8], len(imgs), 'RtkFlag', rtk and rtk.group(1).decode(), 'std', std and std.group(1).decode(),
          'model', model and model.group(1).decode(errors='ignore'))
