"""Turns the office renders into the app's pictures: art/of-<strip>-<office>-<day|eve>.webp and art/of-parts-<day|eve>.webp (the places on the sheet go to out/office_parts.json)
usage: python3 prep_office.py [out dir] [rooms] [parts]   (out dir: the art folder)"""
import sys, os, json
from tone import *
from PIL import Image
import cv2
H=os.path.dirname(os.path.abspath(__file__)); B=H+'/out/'; D=sys.argv[1] if len(sys.argv)>1 else os.path.dirname(H); what=sys.argv[2:] or ['rooms','parts']; os.makedirs(D,exist_ok=True)
EXP={'day':0.34,'eve':0.32}
def lin(h): h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in(0,2,4)],np.float32); return np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4)
W1,W2,AC,AC2='#F0E4E1','#F3E9E4','#D6CBCC','#EFE6E5'; SH0='#EFE5E3'
#            left wall  back wall   accent    light accent
OFFICE={'lomba':  ('#FAD6E1','#FCE2E8','#F6A5BF','#FDE3EB'),
        'karier': ('#CBE3F8','#D9EBFB','#9AC6EF','#E3F0FC'),
        'kuliah': ('#FCEDBF','#FDF3D0','#F6D276','#FFF5DA'),
        'ukm':    ('#DCD0F6','#E6DCF9','#BBA5EC','#EFE9FD'),
        'kandui': ('#C6EBEA','#D6F1F0','#8AD0D3','#E0F5F4'),
        'belajar':('#DBEBD2','#E5F1DE','#ADD0A1','#ECF5E7'),
        'cuan':   ('#FCDDC6','#FDE7D6','#F9B48B','#FEEFE4')}
def paint(a,m,cols,k=1.0):
    """repaint the neutral walls and accents. a: linear premultiplied, m: mask (R left wall, G back wall, B accent, B=.5 light accent)"""
    r=np.ones(a.shape[:2]+(3,),np.float32); b=m[...,2:3]; ac2=np.clip(1-np.abs(b-0.5)/0.5,0,1); ac=np.clip((b-0.5)/0.5,0,1)
    for w,src,dst in ((m[...,0:1],W1,cols[0]),(m[...,1:2],W2,cols[1]),(ac,AC,cols[2]),(ac2,AC2,cols[3])): r+=np.clip(w,0,1)*(lin(dst)/lin(src)-1)*k
    o=a.copy(); o[...,:3]*=r; return o
def feather(shape,box,f=16):
    h,w=shape; x0,x1,y0,y1=box; m=np.zeros((h,w),np.float32); m[y0:y1,x0:x1]=1
    e=np.zeros((h,w),np.float32); e[y0+f:y1-f,x0+f:x1-f]=1; return cv2.GaussianBlur(e,(0,0),f/2.4)[...,None]*m[...,None]
def save(a,name,q=84):
    im=Image.fromarray((a*255+0.5).astype(np.uint8),'RGBA'); p=f'{D}/{name}.webp'; im.save(p,'WEBP',quality=q,method=6,alpha_quality=90); return os.path.getsize(p)/1024
def shadow(comb,oa):
    free=oa<0.35; s=np.where(free,np.clip((comb-oa)/np.maximum(1-oa,0.05),0,1),0).astype(np.float32)
    k=np.ones((3,3),np.uint8)
    for _ in range(4): s=np.where(free,s,cv2.dilate(s,k))
    return cv2.GaussianBlur(s,(0,0),1.6)
tot=0
NAMES={'top':'top','lounge':'lounge','floor':'floor','team':'team'}
def strip(a,kind,k):
    """the extra board on top fades in, so the strips melt into each other"""
    if kind=='top': return a
    n=int(round(35*k)); r=np.linspace(0,1,n,dtype=np.float32); r=r*r*(3-2*r); a=a.copy(); a[:n,:,3]*=r[:,None]; return a
if 'rooms' in what:
    for t in('day','eve'):
        for kind in('top','lounge','floor','team'):
            if not os.path.exists(B+f'of_{kind}_{t}_mask.exr'): continue
            base=load(B+f'of_{kind}_{t}.exr'); mk=load(B+f'of_{kind}_{t}_mask.exr'); base[...,3]=1; K=base.shape[1]/1575
            for off,cols in (OFFICE.items() if kind in('top','lounge') else [('',OFFICE['lomba'])]):
                a=paint(base,mk,cols); p=B+f'of_top_{t}_{off}.exr'
                if kind=='top' and os.path.exists(p):
                    r=load(p); al=r[...,3]>0.001; ys,xs=np.where(al); x0,x1=int(xs.min()),int(xs.max()+1); r[...,3]=1; r=paint(r,load(p[:-4]+'_mask.exr'),cols); f=np.zeros(al.shape,np.float32); f[:,x0:x1]=1; n=int(46*K); g=np.linspace(0,1,n); f[:,x0:x0+n]=g*g*(3-2*g)
                    if x1<al.shape[1]-2: f[:,x1-n:x1]=(g*g*(3-2*g))[::-1]
                    a=a*(1-f[...,None])+r*f[...,None]
                n=f'of-{kind}'+(f'-{off}' if off else '')+f'-{t}'; k=save(strip(develop(a,EXP[t]),kind,K),n,80); tot+=k; print(f'{n} {a.shape[1]}x{a.shape[0]} {k:.0f} KB')
SHIRT=[('pink','#F79DBB'),('blue','#8FC3F2'),('yellow','#FFD778'),('mint','#8FD6B2'),('lilac','#BFA8F0'),('peach','#FBC2A0'),('cream','#FFF6EA')]
if 'parts' in what:
    items=[]; 
    for t in('day','eve'):
        fn=B+f'front/{t}.json'
        if not os.path.exists(fn): continue
        info=json.load(open(fn)); PU=info.pop('_ppu',150); S={}
        for n,i in info.items():
            a=load(B+f'front/{t}_{n}.exr'); m=load(B+f'front/{t}_{n}_mask.exr'); h,w=a.shape[:2]; oa=np.clip(m[...,3],0,1); sh=shadow(a[...,3],oa)
            # floor shadow: keep the contact, drop the wide haze, fade to nothing before the edge of the picture
            yy,xx=np.mgrid[0:h,0:w]; ed=np.minimum(np.minimum(xx,w-1-xx)/(0.13*w),np.minimum(yy,h-1-yy)/(0.13*h)); ed=np.clip(ed,0,1); ed=ed*ed*(3-2*ed)
            s2=np.clip((sh-0.10)/0.90,0,1)*0.80*ed; al=np.clip(oa+s2*(1-oa),0,1)
            c=a.copy(); vis=np.clip(oa/np.maximum(a[...,3],1e-4),0,1)
            for sn,sc_ in (SHIRT if i['shirt']==1 else [(o,c[2]) for o,c in OFFICE.items()] if i['shirt']==2 else [('',None)]):
                b=c.copy()
                if sc_: b[...,:3]*=1+np.clip(m[...,0:1],0,1)*(lin(sc_)/lin(SH0 if i['shirt']==1 else AC)-1)
                rgb=b[...,:3]/np.maximum(oa,1e-3)[...,None]*2**EXP[t]; rgb=srgb(neutral(np.where(oa[...,None]>0.004,rgb,0)))
                # shadow colour: a warm brown by day, a deep violet at night, instead of black
                sc=np.array([0.42,0.24,0.22] if t=='day' else [0.16,0.10,0.28],np.float32); k=(oa/np.maximum(al,1e-4))[...,None]; out=np.dstack([rgb*k+sc*(1-k),al])
                ys,xs=np.where(al>0.012); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1; S[n+(('-'+sn) if sn else '')]=(out[y0:y1,x0:x1],(i['a'][0]-x0,i['a'][1]-y0))
        # one sheet: simple shelf packing, the same places for day and evening
        if t=='day':
            size={n:v[0].shape[:2] for n,v in S.items()}; an={n:v[1] for n,v in S.items()}; names=sorted(S,key=lambda n:-size[n][0]); WW=int(1500*PU/150); x=y=2; rh=0; pos={}
            for n in names:
                hh,ww=size[n][0]+6,size[n][1]+6
                if x+ww>WW: x=2; y+=rh+2; rh=0
                pos[n]=(x,y); x+=ww+2; rh=max(rh,hh)
            HH=y+rh+2; MAP={'u':PU,'W':WW,'H':HH,'p':{n:[pos[n][0],pos[n][1],size[n][1],size[n][0],round(float(an[n][0]),1),round(float(an[n][1]),1)] for n in names}}; json.dump(MAP,open(B+'office_parts.json','w'))
        sheet=np.zeros((HH,WW,4),np.float32)
        for n in names:
            o,(ax,ay)=S[n]; X,Y=pos[n]; dx=round(an[n][0]-ax); dy=round(an[n][1]-ay); hh,ww=size[n]; h2,w2=o.shape[:2]
            # line both light versions up on the same anchor
            for_y0=max(0,dy); for_x0=max(0,dx); sy=max(0,-dy); sx=max(0,-dx); H2=min(hh+4-for_y0,h2-sy); W2_=min(ww+4-for_x0,w2-sx); sheet[Y+for_y0:Y+for_y0+H2,X+for_x0:X+for_x0+W2_]=o[sy:sy+H2,sx:sx+W2_]
        k=save(sheet,f'of-parts-{t}',88); tot+=k; print(f'of-parts-{t} {WW}x{HH} {k:.0f} KB')
print('total %.0f KB'%tot)
