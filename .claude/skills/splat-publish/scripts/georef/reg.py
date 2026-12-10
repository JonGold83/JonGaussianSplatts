import sys,os,glob,json,struct
import numpy as np, cv2
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from sogstat import sog_xyz
from georef import SITES,B,umey
exec(open(os.path.dirname(os.path.abspath(__file__))+'/frames.py').read().split('def nn')[0].split('from georef')[1].split('\n',1)[1])
pc={}
def P(k):
    if k not in pc: pc[k]=pts(glob.glob(B+SITES[k][1])[0]).astype(np.float32)
    return pc[k]
def tree(X): return cv2.flann_Index(np.ascontiguousarray(X.astype(np.float32)),dict(algorithm=1,trees=4))
def q(t,A):
    i,d=t.knnSearch(np.ascontiguousarray(A.astype(np.float32)),1,params=dict(checks=64)); return i[:,0],np.sqrt(d[:,0])
H='H:/JonGaussianSplatts-splats0*/'
def S(p,n=200000): return sog_xyz(glob.glob(H+p)[0],n)[0]
print('--- zpetna kontrola: vzdalenost bodu modelu od podkladu')
for p,ks in [('Vysilac_BTS_3*',['vysilac']),('Klecany_Stozar_BTS_4*',['klecstozar']),('Stavba_Klecany11_4*',['klecany11']),('Liblice_3*',['liblice4','liblice3','liblice326']),('Liblice_Low*',['liblice4','liblice3','liblice326']),('Kostel_Levy_Hradec_319*',['kostel']),('Domy_nad_Vltavskym_udolim_4,9*',['domy'])]:
    x=S(p,20000)
    for k in ks:
        _,d=q(tree(P(k)),x); print(p,k,'med %.2f  <0.5m %.2f <1m %.2f'%(np.median(d),(d<.5).mean(),(d<1).mean()))
print('--- registrace starsich modelu')
def dens(X,c,b):
    h,_,_=np.histogram2d(X[:,0],X[:,2],bins=[np.arange(-128,128.1,c)]*2); g=np.log1p(h).astype(np.float32); return cv2.GaussianBlur(g,(0,0),1.0)
out={}
for p,k,ref in [('Kaple_30k_1,9*','kaple','Kaple_Suchdol_3,9*'),('Kaple_30k_0,36*','kaple','Kaple_Suchdol_3,9*'),('Kaple_30k_1,2M*','kaple','Kaple_Suchdol_3,9*'),('Kaple_Suchdol-2026*','kaple','Kaple_Suchdol_3,9*'),('Domy*2M_low*','domy','Domy_nad_Vltavskym_udolim_4,9*'),('Domy*4-5M*','domy','Domy_nad_Vltavskym_udolim_4,9*'),('Domy*2026-07*','domy07',None),('Kostel_Levy_Hradec_4,7M*','kostel','Kostel_Levy_Hradec_319*')]:
    A=S(p,150000); Bt=S(ref,250000) if ref else P(k).astype(float); tr=tree(Bt)
    best=None; sub=A[np.random.default_rng(0).choice(len(A),6000,False)]
    for yaw in (np.radians([0]) if 'Kostel' not in p else np.radians(np.arange(-180,180,5))):
        R0=np.array([[np.cos(yaw),0,np.sin(yaw)],[0,1,0],[-np.sin(yaw),0,np.cos(yaw)]])
        A0=A@R0.T
        (dx,dz),resp=cv2.phaseCorrelate(dens(A0,.25,0).T,dens(Bt,.25,0).T,cv2.createHanningWindow((1024,1024),cv2.CV_32F))
        t0=np.array([dx*.25,0,dz*.25])
        for dy in [np.percentile(Bt[:,1],k2)-np.percentile(A0[:,1],k2) for k2 in (50,90)]:
            T=(1.0,R0,t0+[0,dy,0])
            for it in range(40):
                Y=T[0]*(T[1]@sub.T).T+T[2]; i,d=q(tr,Y); lim=max(.3,np.percentile(d,60)); m=d<lim
                c,R,t=umey(sub[m],Bt[i[m]]); 
                if not .9<c<1.1: c=1.0
                T=(c,R,t)
            d=q(tr,T[0]*(T[1]@sub.T).T+T[2])[1]; s=(d<.3).mean()
            if best is None or s>best[0]: best=(s,np.median(d),T,yaw)
    s,md,(c,R,t),yaw=best; print(p,'<30cm %.2f med %.3f scale %.4f t %s R %s'%(s,md,c,t.round(2),R.round(3).tolist()),flush=True)
    out[p]=dict(site=k,c=float(c),R=R.tolist(),t=t.tolist(),s=float(s))
json.dump(out,open(os.path.dirname(os.path.abspath(__file__))+'/reg.json','w'))
