import sys,zipfile,json,io,glob,os
import numpy as np
from PIL import Image
def sog_xyz(p,n=200000):
    z=zipfile.ZipFile(p); m=json.loads(z.read('meta.json'))
    rd=lambda f: np.asarray(Image.open(io.BytesIO(z.read(f))).convert('RGBA'))
    l=rd(m['means']['files'][0]).reshape(-1,4)[:,:3].astype(np.float64); u=rd(m['means']['files'][1]).reshape(-1,4)[:,:3].astype(np.float64)
    c=m.get('count') or m['means'].get('shape',[len(l)])[0]
    l=l[:c];u=u[:c]
    if c>n:
        i=np.random.default_rng(0).choice(c,n,False); l=l[i];u=u[i]
    t=(l+u*256)/65535; mn=np.array(m['means']['mins']);mx=np.array(m['means']['maxs'])
    v=mn+t*(mx-mn); return np.sign(v)*(np.exp(np.abs(v))-1),c,m
if __name__=='__main__':
    for p in sorted(glob.glob('H:/JonGaussianSplatts-splats0*/*.sog')):
        try:
            x,c,m=sog_xyz(p); q=np.percentile(x,[2,50,98],axis=0).round(2)
            print(os.path.basename(p)[:58].ljust(58),c,q.tolist())
        except Exception as e: print(os.path.basename(p),'ERR',repr(e)[:120])
