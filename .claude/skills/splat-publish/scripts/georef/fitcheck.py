# Nová lokalita z hotového fitu (fit_new.json od chatu, který trénuje) + kontroly polohy a výšky.
# python fitcheck.py <site> <fit.json> <soubor.sog> <ortho dir|-> <počet kamer> [--ref <sog z webu> <site z geo.js>] [--no-dmr]
#  1) zapíše fit do geo_fit.json a spočte záznam lokality přes mkgeo.make (včetně SHIFT z mkgeo.py)
#  2) ortho: fázová korelace barevného pohledu shora proti ortofotu téhož dne (WebODM dlaždice z20)
#  3) --ref: hledání posunu podle výšek proti už publikovanému modelu stejného místa (nezávislá kontrola)
#  4) DMR 5G (ČÚZK identify) na rovných místech → posun výšky, přičte se do h[0]
# Výstup: <site>_site.json (záznam pro geo.js). Posun se NEZAPÍŠE sám: když vyjde ≠ 0, přidej do mkgeo.py
# SHIFT['<site>']=(E, N) (opačné znaménko než nalezená chyba) a spusť znovu – po opravě má ortho vyjít 0,0 m.
import json,os,sys,math,io,zipfile,subprocess,urllib.request,urllib.parse
import numpy as np
from PIL import Image
sys.stdout.reconfigure(encoding="utf-8")
G=os.path.dirname(os.path.abspath(__file__)); os.chdir(G); sys.path.insert(0,G)
from sogstat import sog_xyz
a=sys.argv[1:]; ref=None; dmr_on='--no-dmr' not in a; a=[x for x in a if x!='--no-dmr']
if '--ref' in a: i=a.index('--ref'); ref=a[i+1:i+3]; a=a[:i]+a[i+3:]
site_k,fitp,sogp,orth,ncam=a[:5]
fn=json.load(open(fitp))
gf=json.load(open('geo_fit.json')); gf[site_k]=dict(scale=fn['scale'],R=fn['R'],t=fn['t'],o=fn['o'],n=int(ncam),med=fn.get('med'),rtk=0.0,ds=fitp)
json.dump(gf,open('geo_fit.json','w'))
__file__=G+'/mkgeo.py'; exec(open('mkgeo.py',encoding='utf-8').read().split('for pat,k in MAP:')[0])
g=make(site_k,None)
f=fit[site_k]; R=np.array(f['R']); t=np.array(f['t']); c=f['scale']; o=f['o']
rng=np.random.default_rng(0); v=rng.uniform(np.array([-250,-60,-250])/c,np.array([250,60,250])/c,(400,3)); d=v*[-1,-1,1]
P=(c*(R@d.T)).T+t; h=P[:,2]+o[2]; A=np.c_[np.ones(len(v)),v]; s,*_=np.linalg.lstsq(A,h,rcond=None)
site={'wgs':g[:2],'sjtsk':g[2:],'h':[round(float(s[0]),3)]+[float('%.6g'%x) for x in s[1:]]}
lin=lambda q,p: q[0]+q[1]*p[:,0]+q[2]*p[:,1]+q[3]*p[:,2]
X,cnt,m=sog_xyz(sogp,10**7); V=X*np.array([-1,-1,1])
la=lin(site['wgs'][0],V); lo=lin(site['wgs'][1],V); hh=lin(site['h'],V)-44.97   # elipsoid → Bpv (ČR ~44,97 m)
lat0,lon0=float(np.median(la)),float(np.median(lo)); mlat=111250.0; mlon=111320*math.cos(math.radians(lat0))
def corr(a_,b_,res):
    both=(a_!=0)&(b_!=0); a_=np.where(both,a_-a_[both].mean(),0); b_=np.where(both,b_-b_[both].mean(),0); N=a_.shape[0]
    w=np.hanning(N)[:,None]*np.hanning(N)[None]; Rr=np.fft.fft2(a_*w)*np.conj(np.fft.fft2(b_*w)); Rr/=np.abs(Rr)+1e-9
    cc=np.real(np.fft.ifft2(Rr)); k=np.unravel_index(np.argmax(cc),cc.shape); dy,dx=[(q if q<N/2 else q-N) for q in k]
    return -dy*res, dx*res, cc.max(), np.sort(cc.ravel())[-5]   # chyba modelu: N, E (m)
if orth!='-':
    z=zipfile.ZipFile(sogp); rd=lambda q: np.asarray(Image.open(io.BytesIO(z.read(q))).convert('RGBA')).reshape(-1,4)
    sh=rd(m['sh0']['files'][0])[:cnt]
    if cnt>10**7: sh=sh[np.random.default_rng(0).choice(cnt,10**7,False)]
    cb=m['sh0'].get('codebook'); sh=sh.astype(int); col=np.clip(0.5+0.28209*np.array(cb)[sh[:,:3]],0,1) if cb else sh[:,:3]/255
    res=0.25; N=800; e=(lo-lon0)*mlon; n=(la-lat0)*mlat
    i=np.floor(-n/res+N/2).astype(int); j=np.floor(e/res+N/2).astype(int); ok=(i>=0)&(i<N)&(j>=0)&(j<N)
    I=np.where(ok)[0][np.argsort(hh[ok])]; Ai=np.zeros((N,N,3)); Ai[i[I],j[I]]=col[I]
    Z=20; B=np.zeros((N,N,3)); ii,jj=np.mgrid[0:N,0:N]; LA=lat0-(ii-N/2+0.5)*res/mlat; LO=lon0+(jj-N/2+0.5)*res/mlon
    x=(LO+180)/360*2**Z*256; y=(1-np.log(np.tan(np.radians(LA))+1/np.cos(np.radians(LA)))/np.pi)/2*2**Z*256
    tx=(x//256).astype(int); ty=(y//256).astype(int)
    for p_,q_ in set(zip(tx.ravel(),ty.ravel())):
        fp='%s/%d/%d/%d.webp'%(orth,Z,p_,q_)
        if os.path.exists(fp):
            im=np.asarray(Image.open(fp).convert('RGB'))/255; mk=(tx==p_)&(ty==q_); B[mk]=im[(y[mk]%256).astype(int),(x[mk]%256).astype(int)]
    dn,de,pk,p2=corr(Ai.mean(2),B.mean(2),res)
    print('ortho: chyba modelu N %+.2f m, E %+.2f m (peak %.3f, další %.3f; jistá, když peak ≥ 1,5× další)'%(dn,de,pk,p2))
    if abs(dn)+abs(de)>0.5: print('  → oprava do mkgeo.py: SHIFT[%r]=(%.1f, %.1f)'%(site_k,-de,-dn))
if ref:
    import glob
    GJ=json.loads(subprocess.run(['node','-e',"global.window={};require('H:/JonGaussianSplatts/geo.js');console.log(JSON.stringify(window.JGS_GEO))"],capture_output=True,text=True).stdout)
    Xr=sog_xyz(glob.glob('H:/JonGaussianSplatts-splats0*/'+ref[0])[0],10**7)[0]*np.array([-1,-1,1]); sr=GJ['sites'][ref[1]]
    res=0.5; N=400
    def hm(VV,st,dn=0,de=0):
        e=(lin(st['wgs'][1],VV)-lon0)*mlon+de; n=(lin(st['wgs'][0],VV)-lat0)*mlat+dn; hq=lin(st['h'],VV)
        i=np.floor(-n/res+N/2).astype(int); j=np.floor(e/res+N/2).astype(int); ok=(i>=0)&(i<N)&(j>=0)&(j<N)
        M=np.full(N*N,-1e9); np.maximum.at(M,i[ok]*N+j[ok],hq[ok]); M=M.reshape(N,N); M[M<-1e8]=np.nan; return M
    Ar=hm(Xr,sr)
    def mad(dn,de): Bm=hm(V,site,dn,de); k=~np.isnan(Ar)&~np.isnan(Bm); dd=Ar[k]-Bm[k]; return float(np.median(np.abs(dd-np.median(dd))))   # výškový posun se tu odečte (řeší DMR)
    best=min((mad(dn,de),dn,de) for dn in np.arange(-20,20.1,2) for de in np.arange(-20,20.1,2))
    best=min((mad(dn,de),dn,de) for dn in np.arange(best[1]-2,best[1]+2.01,0.5) for de in np.arange(best[2]-2,best[2]+2.01,0.5))
    print('výšky proti %s: bez posunu MAD %.2f m, nejlépe posunout N %+.1f m, E %+.1f m (MAD %.2f m; stavba se mezi lety mění, MAD ~0,5 m je normální)'%(ref[0],mad(0,0),best[1],best[2],best[0]))
if dmr_on:
    def dmr(lat,lng):
        gg=json.dumps({'x':lng,'y':lat,'spatialReference':{'wkid':4326}})
        u='https://ags.cuzk.gov.cz/arcgis2/rest/services/dmr5g/ImageServer/identify?'+urllib.parse.urlencode({'geometry':gg,'geometryType':'esriGeometryPoint','returnGeometry':'false','returnCatalogItems':'false','f':'json'})
        try: return float(json.load(urllib.request.urlopen(u,timeout=20)).get('value'))
        except Exception: return None
    rng=np.random.default_rng(1); out=[]
    for _ in range(80):
        cpt=(rng.uniform(la.min(),la.max()),rng.uniform(lo.min(),lo.max()))
        mm=(abs(la-cpt[0])<0.00002)&(abs(lo-cpt[1])<0.00003)
        if mm.sum()<30: continue
        hq=hh[mm]
        if np.ptp(np.percentile(hq,[10,50]))>0.5: continue   # jen rovná místa (ne střechy, stromy)
        dv=dmr(*cpt)
        if dv is None: continue
        out.append(dv-np.percentile(hq,10))
        if len(out)>=20: break
    if out:
        out=np.array(out); dh=float(np.median(out))
        print('DMR 5G − model: medián %+.2f m z %d bodů, kvartily %s'%(dh,len(out),np.percentile(out,[25,75]).round(2)))
        if abs(dh)>0.5: site['h'][0]=round(site['h'][0]+dh,3); print('  → výška dorovnána (h[0] += %.2f)'%dh)
json.dump(site,open(site_k+'_site.json','w')); print(site_k+':',json.dumps(site,separators=(',',':')))
