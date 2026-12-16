import json,os,glob,sys
import numpy as np
from rasterio.warp import transform
S=os.path.dirname(os.path.abspath(__file__)); fit=json.load(open(S+'/geo_fit.json')); reg=json.load(open(S+'/reg.json'))
KR='+proj=krovak +lat_0=49.5 +lon_0=24.8333333333333 +alpha=30.2881397527778 +k=0.9999 +x_0=0 +y_0=0 +ellps=bessel +towgs84=570.8,85.7,462.8,4.998,1.587,5.261,3.56 +units=m +no_defs'
H='H:/JonGaussianSplatts/'; SG='H:/JonGaussianSplatts-splats0*/'
# Rodinne domy (Karel, Klekle 2, Halouny) zamerne chybi: jejich poloha se nezverejnuje (prani uzivatele)
MAP=[('Cendis_Budova*','cendis'),('Domy_nad_Vltavskym_udolim_4,9*','domy'),('Domy_nad_Vltavskym_udolim_Low*','domy'),('Domy*6M_high*','domy'),('Domy*4-5M*','domy'),('Domy*2M_low*','domy'),('Domy*2026-07*','domy07'),('Hrbitov*','hrbitov'),('Hromady*','hromady'),('Kaple*','kaple'),('Klecany_Stozar*','klecstozar'),('Kostel*','kostel'),('Liblice*','liblice326'),('Rotunda*','budec'),('Stavba_Klecany11*','klecany11'),('Stavba_Klecany13*','klecany13'),('Stavba_Skola12*','skola12'),('Stavba_Skola05*','skola05'),('Stavba_Skola06*','skola06'),('Stavba_Skola04*','skola04'),('Stavba_Skola01*','skola01'),('Stavba_Skola03*','skola03'),('Stavba_Skola_*','skola'),('Stozar_BTS*','zlatniky'),('Vysilac_Klecany_Dolni*','klecvys'),('Vysilac*','vysilac')]
SHIFT={'skola01':(0.0,-1.5),'skola03':(-0.5,-8.0),'skola06':(-7.5,13.0),'skola':(-1.73,-1.10),'klecany11':(-0.64,-0.77),'domy07':(-0.92,-2.00)} # stejny let jako vrstva v maps.js: jeji posun na RTK
RTK={'klecvys','skola','klecany11','domy07','kaple','cendis','hrbitov','hromady','domy','liblice326'}
import fnmatch
regf={}
for p,r in reg.items():
    for f in glob.glob(SG+p): regf[os.path.basename(f)]=(p,r)
sites={};files={}
def make(k,r):
    f=fit[k]; R=np.array(f['R']);t=np.array(f['t']);c=f['scale'];o=f['o']
    rng=np.random.default_rng(0); v=rng.uniform(np.array([-250,-60,-250])/c,np.array([250,60,250])/c,(400,3)); d=v*[-1,-1,1]   # viewer -> SOG (entita otocena o 180° kolem Z)
    if r: d=(r['c']*(np.array(r['R'])@d.T)).T+r['t']
    P=(c*(R@d.T)).T+t; P[:,:2]+=SHIFT.get(k,(0,0)); a=6378137.0;e2=6.69437999014e-3;w=1-e2*np.sin(np.radians(o[0]))**2;M=a*(1-e2)/w**1.5;N=a/np.sqrt(w)
    lat=o[0]+np.degrees(P[:,1]/(M+o[2])); lon=o[1]+np.degrees(P[:,0]/((N+o[2])*np.cos(np.radians(lat))))
    X,Y=transform('EPSG:4326',KR,lon,lat); out=[]; A=np.c_[np.ones(len(v)),v]
    for val,dec in ((lat,10),(lon,10),(-np.array(X),6),(-np.array(Y),6)):
        s,*_=np.linalg.lstsq(A,val,rcond=None); e=np.abs(A@s-val).max(); out.append([round(float(s[0]),9 if dec==10 else 3)]+[float('%.6g'%x) for x in s[1:]]); 
        if dec==6: assert e<.3,(k,e)
    return out
for pat,k in MAP:
    for f in sorted(glob.glob(SG+pat)):
        b=os.path.basename(f)
        if b in files: continue
        p,r=regf.get(b,(None,None)); key=k
        if r:
            key={'Kaple_30k_1,9*':'kaple_old','Kaple_30k_0,36*':'kaple_old','Kaple_30k_1,2M*':'kaple_old','Kaple_Suchdol-2026*':'kaple_old','Domy*2M_low*':'domy_old','Domy*4-5M*':'domy_old','Domy*2026-07*':'domy07','Kostel_Levy_Hradec_4,7M*':'kostel_old'}[p]
        if key not in sites:
            g=make(k,r); s={'wgs':g[:2],'sjtsk':g[2:]}
            if k in RTK: s['rtk']=1
            if k=='klecstozar': s['scale']=round(fit[k]['scale'],3)
            sites[key]=s
        files[b]=key
all_=sorted(os.path.basename(x) for x in glob.glob(SG+'*.sog')); print('bez polohy:',[a for a in all_ if a not in files])
js='''// Poloha modelu v terenu: prevod souradnic vieweru [x, y, z] na WGS 84 a S-JTSK (EPSG:5514, kladne Y/X).
// Kazda hodnota = a + b*x + c*y + d*z. Spocteno z poloh kamer (COLMAP z RealityScanu) a GPS fotek: skript
// .claude/skills/splat-publish/scripts/georef/. rtk = fotky s RTK nebo srovnano na RTK mapu (presnost v cm az dm), jinak bezna GPS (cca 2-3 m).
// scale = meritko modelu, ktery neni v metrech (stozar Klecany byl srovnan bez GPS).
window.JGS_GEO = {
  sites: {
'''
for k,s in sites.items(): js+=f"    {k}: {json.dumps(s,separators=(',',':'))},\n"
# rodinne domy: jen smer k severu pro kompas (zadna poloha)
north={}
for pat,k in (('Karel*','karel'),('Klekle2*','klekle'),('Halouny*','halouny')):
    n=np.array(fit[k]['R'])[1]*[-1,-1,1]; n=n[[0,2]]/np.hypot(n[0],n[2])
    for f in sorted(glob.glob(SG+pat+'.sog')): north[os.path.basename(f)]=[round(float(x),4) for x in n]
js+='  },\n  // jen smer k severu [x, z] (kompas) u modelu, jejichz poloha se nezverejnuje\n  north: {\n'+''.join(f"    {json.dumps(f,ensure_ascii=False)}: {json.dumps(v)},\n" for f,v in north.items())
js+='  },\n  files: {\n'+''.join(f"    {json.dumps(f,ensure_ascii=False)}: '{k}',\n" for f,k in sorted(files.items()))+'  },\n};\n'
open(H+'geo.js','w',encoding='utf-8',newline='\n').write(js); print(len(js),len(files))
for k in sites: print(k,[x[0] for x in sites[k]['wgs']],[x[0] for x in sites[k]['sjtsk']])
