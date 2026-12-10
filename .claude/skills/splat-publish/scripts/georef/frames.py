import sys,os,struct,json,glob
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from sogstat import sog_xyz
from georef import SITES,B
def pts(ds):
    d=open(ds+'/sparse/0/points3D.bin','rb').read(); n,=struct.unpack_from('<Q',d,0); o=8; out=np.empty((n,3))
    for i in range(n):
        out[i]=struct.unpack_from('<3d',d,o+8); t,=struct.unpack_from('<Q',d,o+43); o+=51+8*t
    return out
def nn(A,Bp,cell=1.0):  # median vzdal. A k nejbl. B pres voxelovou mrizku (sousedni bunky)
    from collections import defaultdict
    g=defaultdict(list)
    for i,k in enumerate(map(tuple,np.floor(Bp/cell).astype(int))): g[k].append(i)
    ds=[];off=[]
    for a in A:
        k=np.floor(a/cell).astype(int); c=[j for x in(-1,0,1) for y in(-1,0,1) for z in(-1,0,1) for j in g.get((k[0]+x,k[1]+y,k[2]+z),())]
        if c: v=Bp[c]-a; d=np.linalg.norm(v,axis=1); m=d.argmin(); ds.append(d[m]); off.append(v[m])
        else: ds.append(9.)
    return np.median(ds),np.mean(np.array(ds)<.3),np.median(off,0).round(3) if off else None
M=[('Cendis_Budova','cendis'),('Domy_nad_Vltavskym_udolim_2026-07','domy07'),('Domy_nad_Vltavskym_udolim_2026-11','domy'),('Domy_nad_Vltavskym_udolim_4','domy'),('Domy_nad_Vltavskym_udolim_Low','domy'),('Halouny','halouny'),('Hrbitov','hrbitov'),('Hromady','hromady'),('Kaple','kaple'),('Karel','karel'),('Karel','karel2'),('Karel','karel125'),('Klecany_Stozar','klecstozar'),('Klekle2','klekle'),('Kostel','kostel'),('Kostel','kostel311'),('Liblice','liblice4'),('Liblice','liblice3'),('Liblice','liblice326'),('Rotunda','budec'),('Stavba_Klecany11','klecany11'),('Stavba_Skola','skola'),('Stozar_BTS','zlatniky'),('Vysilac','vysilac')]
cache={}
for pre,k in M:
    ds=glob.glob(B+SITES[k][1])[0]
    if k not in cache: cache[k]=pts(ds)
    P=cache[k]; rng=np.random.default_rng(0)
    for s in sorted(glob.glob('H:/JonGaussianSplatts-splats0*/'+pre+'*.sog')):
        x,_,_=sog_xyz(s,250000)
        A=P[rng.choice(len(P),min(1500,len(P)),False)]
        m,f,o=nn(A,x); sp=np.percentile(x,[5,50,95],0).round(1).tolist(); pp=np.percentile(P,[5,50,95],0).round(1).tolist()
        print(f"{os.path.basename(s)[:54]:55}{k:11} med {m:.3f} <30cm {f:.2f} {'OK' if f>.6 else '??  sog %s  pts %s'%(sp,pp)}",flush=True)
