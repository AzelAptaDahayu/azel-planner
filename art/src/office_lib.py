"""Clay people, desks and props for Pita's Lomba office. Local frame of a worker: faces -Y, desk in front."""
import sys, random; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from lib import *
import lib
def M(c,r=0.6,**k): return mat(c,r,k.pop('sss',0.0),k.pop('coat',0.0),k.pop('sheen',0.0),**k)
# straight from the front, a little from above. One floor board (0.44 deep) is exactly 35 px at 150 px per unit, so the floor can be stacked without a seam
PPU=150; SS=35/(0.44*PPU); CC=math.sqrt(1-SS*SS); CAM=Vector((0,-CC,SS))
def scr(x,y,z=0): return x, y*SS+z*CC
def daylight(t,k=1.0):
    """the same light for the rooms, the people and the small things, everywhere in the room the same"""
    if t=='day': world('#FFF3EE',0.66*k); sun((0.42,0.60,-1.0),1.95*k,'#FFF6EE',48); sun((-0.70,0.55,-0.60),0.55*k,'#FFE1EA',70)
    else: world('#A99AD8',0.40*k); sun((0.42,0.60,-1.0),0.86*k,'#F6CBD0',55); sun((-0.70,0.55,-0.60),0.34*k,'#CDB0F4',70)
WHITE='#FFF9F3'; WOODL='#F8DDBD'; WOOD='#F0C79C'; PINK='#F7A9C2'; PINKD='#EE7FA5'; BLUE='#A9D2F5'; YEL='#FFDD85'; LIL='#CDBBF2'; MINT='#AEE0C6'
SKIN=['#FDDCC6','#F6CBAB','#E5AE88','#C98E67']
SHIRT={'pink':'#F79DBB','blue':'#8FC3F2','yellow':'#FFD369','mint':'#8FD6B2','lilac':'#BFA8F0','peach':'#FBB58A','cream':'#FFF6EA'}

def soft(P,n=6):
    """the same outline with rounded corners (open curve), for lathes with a visible silhouette"""
    Q=[P[0]]+list(P)+[P[-1]]; out=[]
    for i in range(1,len(Q)-2):
        p0,p1,p2,p3=Q[i-1],Q[i],Q[i+1],Q[i+2]
        for k in range(n):
            t=k/n; t2=t*t; t3=t2*t; r,z=(0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3) for a,b,c,d in zip(p0,p1,p2,p3)); out.append((max(0,r),z))
    return out+[P[-1]]
# ---------- heads (centre at the origin, the face looks at the viewer) ----------
R0=0.36
def shell(R,fn,m,nth=208,nph=132,parent=None,sc=(1,1,1),smooth=True):
    vs=[];fs=[]
    for i in range(nph+1):
        ph=math.pi*min(max(i/nph,0.0015),0.9985)
        for k in range(nth):
            a=2*math.pi*k/nth; aa=a if a<=math.pi else a-2*math.pi
            r=R*fn(math.degrees(aa),90-math.degrees(ph)); vs.append((r*math.sin(ph)*math.sin(a)*sc[0],-r*math.sin(ph)*math.cos(a)*sc[1],r*math.cos(ph)*sc[2]))
    for i in range(nph):
        for k in range(nth): a=i*nth+k; b=i*nth+(k+1)%nth; fs.append((a,a+nth,b+nth,b))
    fs.append(tuple(range(nth))); fs.append(tuple(reversed(range(nph*nth,(nph+1)*nth))))
    return mesh(vs,fs,m,'shell',smooth,parent)
def lerp_tab(T,x):
    if x<=T[0][0]: return T[0][1]
    for (a,b),(c,d) in zip(T,T[1:]):
        if x<=c: return b+(d-b)*(x-a)/(c-a)
    return T[-1][1]
def hair_fn(top,vol,groove=(11,0.010),w=3.4,low=None):
    """hair wherever the elevation is above top(azimuth) and above low(azimuth); under the skin elsewhere, so the hairline is soft"""
    def f(a,e):
        d=(top(a+1)-top(a-1))/2; s=smoothstep(-w,w,(e-top(a))/math.sqrt(1+d*d))
        if low: s*=smoothstep(-w*1.3,w*1.3,e-low(a))
        g=groove[1]*(0.5+0.5*math.cos(math.radians(a)*groove[0]))*min(1,math.cos(math.radians(e))*1.4)
        return 0.90+(vol(a,e)-g-0.90)*s
    return f
BOB=lambda a:lerp_tab([(-180,-58),(-95,-46),(-60,-35),(-40,-30),(40,-30),(60,-35),(95,-46),(180,-58)],a)
def scal(a,n,h): return h*abs(math.sin(math.radians(a)*n))
STY={
 'bangs':  (lambda a:lerp_tab([(-180,-90),(-66,-90),(-53,9),(0,14),(53,9),(66,-90),(180,-90)],a)-scal(a+4,5.2,5), lambda a,e:1.115+0.085*smoothstep(38,72,abs(a))*smoothstep(20,-32,e)),
 'part':   (lambda a:lerp_tab([(-180,-90),(-70,-90),(-56,-8),(-12,33),(9,38),(30,22),(56,-2),(70,-90),(180,-90)],a), lambda a,e:1.11+0.06*smoothstep(38,72,abs(a))*smoothstep(20,-32,e)),
 'pulled': (lambda a:lerp_tab([(-180,-60),(-105,-30),(-82,6),(-50,24),(0,36),(50,24),(82,6),(105,-30),(180,-60)],a), lambda a,e:1.075),
 'side':   (lambda a:lerp_tab([(-180,-90),(-66,-90),(-54,2),(-34,12),(-6,20),(24,34),(40,20),(54,-4),(66,-90),(180,-90)],a)-scal(a,3.1,3), lambda a,e:1.115+0.075*smoothstep(38,72,abs(a))*smoothstep(20,-32,e)),
 'messy':  (lambda a:lerp_tab([(-180,-46),(-112,-30),(-84,4),(-58,8),(-30,20),(0,15),(30,22),(58,8),(84,4),(112,-30),(180,-46)],a)-scal(a+6,3.2,11), lambda a,e:1.09+0.045*smoothstep(10,70,e)),
 'boy':    (lambda a:lerp_tab([(-180,-48),(-112,-32),(-84,2),(-58,5),(-20,17),(10,24),(40,14),(58,5),(84,2),(112,-32),(180,-48)],a)-scal(a+10,4.3,6.5), lambda a,e:1.10+0.05*smoothstep(20,80,e)),
}
def head(style,hair,skin,extra=None):
    """style: bangs/part/pulled/boy/messy/curly. Returns the parent empty."""
    root=empty(); tilt=empty((0,0,0),(-21,0,0),1.0,root)          # look up a little, to the viewer
    sk=mat(skin,0.46,0.32,0.10,0.15,sssr=(1,0.42,0.30))
    sphere(R0,sk,(0,0,0),(1.0,0.97,0.94),parent=tilt,seg=64)
    hm=mat(hair,0.52,0.05,0.10,0.0,spec=0.26)
    if style=='curly':
        base=hair_fn(lambda a:lerp_tab([(-180,-60),(-96,-34),(-74,4),(-52,14),(0,22),(52,14),(74,4),(96,-34),(180,-60)],a),lambda a,e:1.07,(0,0),4)
        shell(R0,base,hm,parent=tilt); rn=random.Random(5); N=150
        for i in range(N):
            z=1-2*(i+0.5)/N; ph=math.acos(z); a=(i*137.508)%360; a=a-360 if a>180 else a; e=90-math.degrees(ph)
            t=lerp_tab([(-180,-50),(-96,-28),(-72,8),(-50,20),(0,29),(50,20),(72,8),(96,-28),(180,-50)],a)
            if e<t: continue
            r=R0*1.09; ar=math.radians(a); sphere(R0*rn.uniform(0.20,0.27),hm,(r*math.sin(ph)*math.sin(ar),-r*math.sin(ph)*math.cos(ar),r*math.cos(ph)),parent=tilt,seg=22)
    else:
        top,vol=STY[style]; shell(R0,hair_fn(top,vol,(17,0.014) if style!='pulled' else (0,0),low=BOB if style in('bangs','part','side') else None),hm,parent=tilt)
    if style in('pulled','boy','messy','curly'):
        for s in(-1,1): sphere(0.068,sk,(s*0.352,0.01,-0.035),(0.55,0.85,1.1),parent=tilt,seg=28)
    x=extra or ''
    if 'bun' in x: sphere(0.165,hm,(0,0.05,0.44),(1,0.95,0.90),parent=tilt); tube([(0.115*math.cos(t),0.045+0.10*math.sin(t),0.335) for t in [2*math.pi*k/12 for k in range(12)]],0.026,mat('#F79DBB',0.5,sheen=0.3),cyclic=True,parent=tilt)
    if 'twins' in x:
        for s in(-1,1): sphere(0.145,hm,(s*0.285,0.03,0.285),(1,0.95,0.95),parent=tilt); sphere(0.045,mat('#FFD369',0.4),(s*0.225,-0.11,0.275),parent=tilt,seg=20)
    if 'long' in x:
        for sg in(-1,1): tube([(sg*0.335,0.03,-0.02),(sg*0.385,0.00,-0.18),(sg*0.375,-0.02,-0.33),(sg*0.330,-0.04,-0.45)],0.088,hm,parent=tilt,radii=[0.95,1.05,0.95,0.45])
    if 'wavy' in x:
        for sg in(-1,1): tube([(sg*0.33,0.03,-0.02),(sg*0.41,0.00,-0.13),(sg*0.35,-0.02,-0.23),(sg*0.41,-0.03,-0.33),(sg*0.35,-0.05,-0.43)],0.090,hm,parent=tilt,radii=[0.95,1.1,1.05,0.95,0.40])
    if 'braids' in x:
        for sg in(-1,1):
            for k in range(5): sphere(0.078-0.007*k,hm,(sg*(0.355+0.012*k),-0.02-0.012*k,-0.13-0.088*k),(1.0,0.9,0.86),parent=tilt,seg=28)
            sphere(0.050,mat('#F79DBB',0.45),(sg*0.405,-0.075,-0.555),(1,1,0.55),parent=tilt,seg=20); sphere(0.040,hm,(sg*0.408,-0.08,-0.600),(0.9,0.9,1.3),parent=tilt,seg=20)
    if 'clip' in x: puff([((0.075 if k%2==0 else 0.036)*math.cos(math.pi/2+k*math.pi/5),(0.075 if k%2==0 else 0.036)*math.sin(math.pi/2+k*math.pi/5)) for k in range(10)],0.028,mat('#FFD369',0.4,0,0.2),nth=90,nph=16,smooth_n=0,parent=tilt,loc=(-0.235,-0.315,0.165),rot=(-20,10,-34))
    if 'spikes' in x:
        for ax,az,ln in((-46,0,0.12),(-22,14,0.15),(4,-10,0.16),(28,12,0.15),(50,0,0.11)): e=empty((0.30*math.sin(math.radians(ax)),-0.03+az*0.004,0.335*math.cos(math.radians(ax))),(0,ax*0.9,0),parent=tilt); puff([(-0.075,0),(0.075,0),(0.02,ln),(-0.02,ln)],0.060,hm,nth=60,nph=18,parent=e)
    if 'bow' in x:
        bw=mat('#F28FB0',0.5,0,0.1,0.3)
        for sg in(-1,1): sphere(0.080,bw,(0.205+sg*0.080,-0.135,0.345),(1.05,0.55,0.80),(0,sg*-24+28,0),parent=tilt,seg=28)
        sphere(0.036,mat('#D96A92',0.5),(0.205,-0.165,0.345),parent=tilt,seg=18)
    if 'tail' in x:
        tube([(0.06,0.32,0.18),(0.30,0.34,0.20),(0.44,0.26,0.02),(0.45,0.20,-0.22)],0.095,hm,parent=tilt,radii=[0.7,1.0,1.05,0.35]); sphere(0.062,mat('#8FC3F2',0.45),(0.27,0.31,0.215),parent=tilt,seg=20)
    if 'band' in x: tube([(0.405*math.cos(t),-0.085,0.395*math.sin(t)) for t in [math.radians(d) for d in range(8,173,11)]],0.030,mat('#F7A9C2',0.45,coat=0.2),parent=tilt)
    if 'tuft' in x:
        for dx,ln,an in((-0.03,0.13,-24),(0.05,0.16,10)): e=empty((dx,-0.02,0.375),(0,an,0),parent=tilt); puff([(-0.055,0),(0.055,0),(0.012,ln),(-0.012,ln)],0.045,hm,nth=60,nph=18,parent=e)
    return root
HEADS=[('bangs','#5A3A2E',0,'band'),('part','#33262B',1,'long'),('boy','#33262B',2,'tuft'),('bangs','#8A5236',0,'twins'),('pulled','#2F2429',1,'tail'),('messy','#5B3B2E',0,'spikes'),('curly','#7A452F',2,''),
       ('side','#8C5A3C',1,'wavy'),('bangs','#2E2328',2,'braids'),('boy','#7B4B34',1,''),('pulled','#A35F3C',0,'bun'),('side','#3A2A30',0,'clip'),('part','#6A4232',2,'bow'),('messy','#2B2126',3,'spikes')]

# ---------- body, chair, desk ----------
def torso(m,parent,z0=0.42,sit=False):
    lathe([(0.0,z0),(0.20,z0),(0.262,z0+0.05),(0.272,z0+0.16),(0.250,z0+0.31),(0.205,z0+0.44),(0.145,z0+0.53),(0.07,z0+0.575),(0.0,z0+0.58)],m,parent=parent,scale=(1,0.82,1),seg=64)
def chair(parent,col='#F2A4BE',leg=WHITE):
    c=mat(col,0.72,sheen=0.4); w=M(leg,0.5)
    rcyl(0.29,0.10,c,(0,0.02,0.36),bev=0.045,parent=parent); rcyl(0.04,0.33,w,(0,0.02,0.05),bev=0.01,parent=parent)
    for k in range(5):
        a=math.radians(72*k+18); tube([(0,0.02,0.10),(0.25*math.cos(a),0.02+0.25*math.sin(a),0.045)],0.026,w,parent=parent,smooth=False); sphere(0.036,M('#D9B9C9',0.5),(0.25*math.cos(a),0.02+0.25*math.sin(a),0.036),parent=parent,seg=18)
    SQ=[(math.copysign(abs(math.cos(a))**0.55,math.cos(a))*0.30,math.copysign(abs(math.sin(a))**0.55,math.sin(a))*0.27) for a in [2*math.pi*k/64 for k in range(64)]]
    puff(SQ,0.060,c,nth=96,nph=30,plump=2.0,parent=parent,loc=(0,0.375,0.735),rot=(-8,0,0)); rbox((0.07,0.05,0.26),w,(0,0.375,0.47),(-6,0,0),r=0.02,parent=parent)
DH=0.70
def desk(parent,w=1.34,d=0.62,cy=-0.38,panel='#F9C3D3',top='#FFFAF5',leg='#FFFAF5'):       # white with a pink front, so it stands out from the wooden floor
    rbox((w,d,0.065),M(top,0.45,coat=0.1),(0,cy,DH-0.0325),r=0.028,parent=parent)
    for s in(-1,1): rbox((0.055,d-0.09,DH-0.06),M(leg,0.55),(s*(w/2-0.06),cy,(DH-0.06)/2),r=0.02,parent=parent)
    rbox((w-0.16,0.035,0.44),M(panel,0.6),(0,cy-d/2+0.075,0.44),r=0.014,parent=parent)
def heart(s=1.0):
    P=[]
    for k in range(64):
        t=2*math.pi*k/64; P.append((s*0.016*16*math.sin(t)**3/16*1.0*10/10, s*0.016*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/16))
    return [(x*3.4,z*3.4) for x,z in P]
def laptop(parent,loc=(0,-0.23,DH),rot=0,sticker='#F58FB0',lit=False,lid='#F4EAF5'):
    e=empty(loc,(0,0,rot),parent=parent); m=M(lid,0.36,coat=0.25)
    rbox((0.47,0.31,0.024),m,(0,0,0.013),r=0.010,parent=e); rbox((0.39,0.14,0.006),M('#D5C3DD',0.5),(0,0.035,0.027),r=0.003,parent=e)
    l=empty((0,-0.150,0.024),(17,0,0),parent=e); rbox((0.47,0.022,0.31),m,(0,0,0.155),r=0.010,parent=l)
    rbox((0.42,0.004,0.26),mat('#EAF3FF',0.6,emit=2.6 if lit else 0.7),(0,0.0125,0.158),r=0.002,parent=l)
    puff(heart(1.0),0.012,M(sticker,0.4,coat=0.2),nth=72,nph=14,smooth_n=0,parent=l,loc=(0,-0.012,0.150)); return e
def lamp(parent,loc,lit=False,col='#FFD369',power=6):
    e=empty(loc,(0,0,40),parent=parent); m=M(col,0.45,coat=0.3)
    rcyl(0.085,0.026,m,bev=0.010,parent=e); tube([(0,0,0.02),(0.02,0,0.16),(-0.01,0,0.30),(-0.085,0,0.37)],0.0135,m,parent=e)
    lathe([(0.030,0.13),(0.046,0.127),(0.118,0.0),(0.112,0.0),(0.040,0.118),(0.0,0.118)],mat(col,0.45,coat=0.3,emit=0.85) if lit else m,(-0.135,0,0.265),(0,24,0),parent=e)
    sphere(0.043,mat('#FFE9B0',0.6,emit=11 if lit else 0.9),(-0.118,0,0.300),parent=e,seg=24)
    if lit: p=point((0,0,0),power,'#FFC777',0.05); p.parent=e; p.location=(-0.13,0,0.235)
    return e
def mug(parent,loc,c='#A9D2F5',s=1.0):
    e=empty(loc,(0,0,-30),s,parent); m=M(c,0.4,coat=0.35); rcyl(0.052,0.098,m,bev=0.014,parent=e); rcyl(0.043,0.008,M('#B07A58',0.35),(0,0,0.093),bev=0.002,parent=e)
    tube([(0.042,0,0.024),(0.088,0,0.030),(0.090,0,0.070),(0.042,0,0.076)],0.0105,m,parent=e); return e
def papers(parent,loc,n=2,rot=12):
    e=empty(loc,(0,0,rot),parent=parent); rn=random.Random(n)
    for k in range(n): rbox((0.25,0.18,0.012),M('#FFFDF8' if k%2 else '#FCEBF1',0.7),(rn.uniform(-0.012,0.012),rn.uniform(-0.010,0.010),0.007+k*0.013),(0,0,rn.uniform(-7,7)),r=0.004,seg=2,parent=e)
    z=0.007+n*0.013
    for q in range(3): rbox((0.15 if q else 0.10,0.012,0.002),M('#E7C6D3' if q else '#F58FB0',0.7),(-0.02 if q else -0.045,0.045-q*0.042,z),r=0.0008,seg=1,parent=e)
    return e
def arms_desk(m,parent,y=0.16,left=(-0.115,-0.175),right=(0.125,-0.175)):
    for s,(hx,hy) in((-1,left),(1,right)):
        tube([(s*0.195,y+0.0,0.835),(s*0.315,y-0.11,0.765),(s*0.27,y-0.24,0.755),(hx,hy,0.775)],0.066,m,parent=parent,radii=[1.05,1.0,0.95,0.85])
