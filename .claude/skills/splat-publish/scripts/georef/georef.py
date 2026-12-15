import sys,os,re,glob,json,struct,subprocess
import numpy as np
sys.path.insert(0,os.path.dirname(__file__)); from sogstat import sog_xyz
B='H:/RealityScanProjects/'; S=os.path.dirname(os.path.abspath(__file__))
SITES={ # nazev: (rsproj glob, dataset glob)
'budec':('2026_12_04*/Rotunda_Budec.rsproj','2026_12_04*/colmap_415cams'),
'kostel':('2026_11_22*/Kostel levy hradec_align.rsproj','2026_11_22*/colmap_319cams'),
'kostel311':('2026_11_22*/Kostel levy hradec.rsproj','2026_11_22*/colmap_311cams'),
'kaple':('DJI_202611071547*/*.rsproj','DJI_202611071547*/Colmap output'),
'vysilac':('DJI_202608221932*/*.rsproj','DJI_202608221932*/COLMAP'),
'cendis':('DJI_202611061613*/*.rsproj','DJI_202611061613*/Colmap_export01'),
'klecstozar':('DJI_202610171449*/*.rsproj','DJI_202610171449*/colmap_172cams_nogeo'),
'hrbitov':('DJI_202611071518*/*.rsproj','DJI_202611071518*/Colmap export'),
'hromady':('DJI_202611221216*/*.rsproj','DJI_202611221216*/colmap_half_res'),
'skola':('DJI_202608291110_030*/Stavba_Skola.rsproj','DJI_202608291110_030*/colmap_163cams_full'),
'klecany11':('DJI_202608291110_029*/*.rsproj','DJI_202608291110_029*/colmap_226cams_full'),
'karel':('2026_11_14*/karel_dum.rsproj','2026_11_14*/colmap_karel_121cam_full'),
'karel2':('2026_11_14*/karel_dum.rsproj','2026_11_14*/colmap_karel_121cam_lepsiAlign'),
'karel125':('2026_11_14*/karel_dum.rsproj','2026_11_14*/colmap_karel_125cam'),
'klekle':('2026_11_14*/klekle.rsproj','2026_11_14*/Colmap Klekle2_170cam'),
'halouny':('2026_11_15*/halouny.rsproj','2026_11_15*/colmap_fullres'),
'domy':('DJI_202611071351_049*/*.rsproj','DJI_202611071351_049*/Colmap export2'),
'domy07':('DJI_202607211929_007*/*.rsproj','DJI_202607211929_007*/Colmap export'),
'zlatniky':('DJI_202608281823*/*.rsproj','DJI_202608281823*/colmap_772cams_full'),
'liblice4':('DJI_202610071754*/Liblice_realign3.rsproj','DJI_202610071754*/colmap_realign4'),
'liblice3':('DJI_202610071754*/Liblice_realign3.rsproj','DJI_202610071754*/colmap_realign3'),
'klecany13':('DJI_202612121353_061*/StavbaKlecany_12_3D.rsproj','DJI_202612121353_061*/colmap_409cams'),
'skola12':('DJI_202612121420_063*/Skola_3D.rsproj','DJI_202612121420_063*/colmap_382cams'),
'klecany13rtk':('DJI_202612121353_061*/StavbaKlecany13_3D_RTK.rsproj','DJI_202612121353_061*/colmap_rtk_409cams'),
'skola12rtk':('DJI_202612121420_063*/Skola12_3D_RTK.rsproj','DJI_202612121420_063*/colmap_rtk_382cams'),
'klecvys':('DJI_202612121420_064/Vysilac_Klecany_RTK.rsproj','DJI_202612121420_064/colmap_rtk_88cams'),
'liblice326':('DJI_202610071754*/Liblice.rsproj','DJI_202610071754*/colmap_326cams_full'),
}
def cams(ds):
    out=[]
    with open(ds+'/sparse/0/images.bin','rb') as f:
        n,=struct.unpack('<Q',f.read(8))
        for _ in range(n):
            d=struct.unpack('<I7dI',f.read(64)); w,x,y,z=d[1:5]; t=np.array(d[5:8]); nm=b''
            while (c:=f.read(1))!=b'\0': nm+=c
            k,=struct.unpack('<Q',f.read(8)); f.seek(24*k,1)
            R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
            out.append((nm.decode(),-R.T@t))
    out.sort(key=lambda a:a[0]); return [a[0] for a in out],np.array([a[1] for a in out])
def gps(rs):
    s=open(rs,encoding='utf-8',errors='replace').read()
    fl=[os.path.normpath(os.path.join(os.path.dirname(rs),x)) for x in re.findall(r'<input fileName="([^"]+)"',s)]
    if 'klekle' in rs: fl=[f for f in fl if 'DroneTemp' in f]
    cache=S+'/exif_'+re.sub(r'\W','_',os.path.basename(rs))+'.json'
    if not os.path.exists(cache):
        a=S+'/args.txt'; open(a,'w',encoding='utf-8').write('\n'.join(fl))
        r=subprocess.run(['exiftool','-j','-n','-charset','filename=utf8','-GPSLatitude','-GPSLongitude','-GPSAltitude','-RtkFlag','-RelativeAltitude','-Model','-RtkStdLat','-@',a],capture_output=True)
        j=json.loads(r.stdout); open(cache,'w').write(json.dumps(j))
    j={os.path.normpath(e['SourceFile']).lower():e for e in json.load(open(cache))}
    return [j.get(f.lower(),{}) for f in fl]
def umey(X,Y):
    mx,my=X.mean(0),Y.mean(0); A,Bm=X-mx,Y-my
    U,D,Vt=np.linalg.svd(Bm.T@A/len(X)); s=np.eye(3)
    if np.linalg.det(U@Vt)<0: s[2,2]=-1
    R=U@s@Vt; c=np.trace(np.diag(D)@s)/(A**2).sum()*len(X); return c,R,my-c*R@mx
def enu(lat,lon,h,o):
    a=6378137.0;e2=6.69437999014e-3;l0=np.radians(o[0]);w=1-e2*np.sin(l0)**2
    M=a*(1-e2)/w**1.5;N=a/np.sqrt(w)
    dl=np.radians(lat-o[0]);E=np.radians(lon-o[1])*(N+o[2])*np.cos(np.radians(lat)); Nn=dl*(M+o[2])
    return np.stack([E,Nn,h-o[2]],1)
def fit(C,G):
    n,m=len(C),len(G); D=m-n; best=None
    rng=np.random.default_rng(1)
    def score(T):
        c,R,t=T; P=(c*(R@C.T)).T+t
        d=np.linalg.norm(P[:,None,:]-G[None],axis=2)
        idx=np.arange(m)[None]-np.arange(n)[:,None]
        ok=(idx>=0)&(idx<=D) if D>=0 else np.ones_like(d,bool)
        d=np.where(ok,d,1e9); j=d.argmin(1); e=d[np.arange(n),j]
        return (e<5).sum(),j,e
    Cs=[]
    if D==0: Cs.append(umey(C,G))
    ks=min(16,n)
    for _ in range(1500 if D else 0):
        i=rng.integers(0,n-ks+1); d=rng.integers(0,D+1); X=C[i:i+ks];Y=G[i+d:i+d+ks]
        if np.ptp(X,axis=0).max()<8: continue
        T=umey(X,Y); r=np.linalg.norm((T[0]*(T[1]@X.T)).T+T[2]-Y,axis=1)
        if not .7<T[0]<1.4 or np.median(r)>2.5: continue
        Cs.append(T)
    for T in Cs:
        for it in range(8):
            sc,j,e=score(T); k=e<max(4,np.median(e)*2.5)
            if k.sum()<6: break
            T=umey(C[k],G[j[k]])
        sc,j,e=score(T)
        if best is None or sc>best[0]: best=(sc,T,j,e)
    return best
if __name__=='__main__':
    res=json.load(open(S+'/geo_fit.json')) if os.path.exists(S+'/geo_fit.json') else {}
    for k in (sys.argv[1:] or SITES):
        try:
            rs=glob.glob(B+SITES[k][0])[0]; ds=glob.glob(B+SITES[k][1])[0]
            nm,C=cams(ds); e=gps(rs); idx=[i for i,x in enumerate(e) if x.get('GPSLatitude')]
            if len(idx)<len(e): print('  bez GPS:',len(e)-len(idx))
            g=np.array([[e[i]['GPSLatitude'],e[i]['GPSLongitude'],e[i].get('GPSAltitude') or 0] for i in idx],float)
            o=np.median(g,0); G=enu(g[:,0],g[:,1],g[:,2],o)
            b=fit(C,G)
            if b is None: print(k,len(C),len(e),'NEJDE'); continue
            sc,(c,R,t),j,er=b; P=(c*(R@C.T)).T+t; d=P-G[j]; kk=er<5
            rtk=[x.get('RtkFlag') for x in e]; from collections import Counter
            print(f"{k:10} cam {len(C)}/{len(e)} ok {sc} scale {c:.4f} med3D {np.median(er):.2f} p90 {np.percentile(er,90):.2f} | vodor med {np.median(np.hypot(d[kk,0],d[kk,1])):.2f} vys {np.median(abs(d[kk,2])):.2f} | up={R[2].round(3)} north={R[1].round(3)} t={t.round(1)} rtk {dict(Counter(rtk))} {e[0].get('Model')}")
            res[k]=dict(scale=float(c),R=R.tolist(),t=t.tolist(),o=o.tolist(),n=len(C),ok=int(sc),med=float(np.median(er)),rtk=rtk.count(50)/max(1,len(rtk)),ds=ds)
        except Exception as ex:
            import traceback; print(k,'ERR',repr(ex)); traceback.print_exc()
    json.dump(res,open(S+'/geo_fit.json','w'))
