"""Pita's garden: the same camera and size as room.py, so it drops into the same place in the app at walk time."""
import sys, random; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from lib import *
import lib, icons
args=dict(a.split('=') for a in sys.argv[1:] if '=' in a)
T=args.get('t','day'); late=T=='late'; RES=int(args.get('res',420)); SPP=int(args.get('spp',24)); OUT=args.get('out','out/garden.png')
sc=reset(RES,RES,SPP,view='Khronos PBR Neutral'); icons.FONT.clear()
sc.cycles.max_bounces=7; sc.cycles.diffuse_bounces=4; sc.view_settings.exposure=float(args.get('exp',0.44 if late else 0.26))
rnd=random.Random(11)
def M(c,r=0.62,**k): return mat(c,r,k.pop('sss',0.0),k.pop('coat',0.0),k.pop('sheen',0.0),**k)
E=lambda c,s: mat(c,0.6,emit=s)
W=4.0; TH=0.16; WHITE='#FFF9F3'; WOOD='#F0C79C'; WOODL='#F8DDBD'; PINK='#F7A9C2'; PINKD='#EE7FA5'; BLUE='#A9D2F5'; YEL='#FFDD85'; LIL='#CDBBF2'
GR='#A6DBAA'; GR2='#93CF9C'; GR3='#7FC492'
# ---------- ground ----------
rbox((W+TH,W+TH,0.24),M('#EFC49C',0.7),(-TH/2,TH/2,-0.17),r=0.09,seg=6)
rbox((W+TH+0.03,W+TH+0.03,0.15),M(GR,0.85,sheen=0.4),(-TH/2,TH/2,-0.035),r=0.07,seg=6)
hill=lathe([(1.28,0.0),(1.16,0.035),(0.98,0.12),(0.74,0.235),(0.46,0.315),(0.20,0.345),(0.0,0.35)],M(GR2,0.85,sheen=0.4),(-0.72,0.96,0.03),seg=96)
def Z(x,y):
    r=math.hypot(x+0.72,y-0.96); P=[(0.0,0.35),(0.20,0.345),(0.46,0.315),(0.74,0.235),(0.98,0.12),(1.16,0.035),(1.28,0.0)]
    for (r0,z0),(r1,z1) in zip(P,P[1:]):
        if r0<=r<=r1: return 0.035+z0+(z1-z0)*(r-r0)/(r1-r0)
    return 0.04
# ---------- path: from the door, past Pita, to the front ----------
P=[(-0.93,0.42),(-0.86,0.12),(-0.55,-0.16),(-0.05,-0.36),(0.42,-0.58),(0.86,-0.98),(1.14,-1.40),(1.60,-1.72)]
pts=[];Q=[P[0]]+P+[P[-1]]
for i in range(1,len(Q)-2):
    p0,p1,p2,p3=Q[i-1],Q[i],Q[i+1],Q[i+2]
    for k in range(10):
        t=k/10; pts.append(tuple(0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3) for a,b,c,d in zip(p0,p1,p2,p3)))
def ribbon(w0,w1,h,m,wob=0.0):
    vs=[];fs=[];n=len(pts);nu=10
    for i,(x,y) in enumerate(pts):
        a=pts[max(0,i-1)]; b=pts[min(n-1,i+1)]; dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy) or 1; nx,ny=-dy/L,dx/L
        w=(w0+(w1-w0)*i/(n-1))*(1+wob*math.sin(i*0.9))
        end=min(1,math.sqrt(max(0,1-(1-min(i,n-1-i)/4)**2)) if min(i,n-1-i)<4 else 1); w*=max(0.35,end)
        for k in range(nu+1):
            u=k/nu*2-1; px,py=x+nx*w*u,y+ny*w*u; vs.append((px,py,Z(px,py)+h*(1-abs(u)**6)-0.012))
    for i in range(n-1):
        for k in range(nu): a=i*(nu+1)+k; fs.append((a,a+1,a+nu+2,a+nu+1))
    o=mesh(vs,fs,m,'path'); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
ribbon(0.235,0.36,0.030,M('#FFF3E0',0.85),0.05)
# round place where Pita waits
rx,ry=0.42,-0.56
o=puff([((0.80+0.03*math.cos(9*a))*math.cos(a),(0.80+0.03*math.cos(9*a))*math.sin(a)) for a in [2*math.pi*k/120 for k in range(120)]],0.036,M('#FFF3E0',0.85),nth=140,nph=18,plump=6,smooth_n=0,loc=(rx,ry,0.032),rot=(90,0,0))
for k in range(15):
    a=2*math.pi*k/15+0.1; r=0.80; x,y=rx+r*math.cos(a),ry+r*math.sin(a)
    if any(math.hypot(x-px,y-py)<0.34 for px,py in pts): continue
    sphere(0.085+0.02*rnd.random(),M(rnd.choice(['#FFF6EC','#F9DCE4','#E9E2F6','#FFF0D8']),0.6),(x,y,0.045),(1,1,0.55),(0,0,rnd.uniform(0,90)),seg=28)
# ---------- Pita's house ----------
before=set(bpy.data.objects); icons.home(); new=[o for o in bpy.data.objects if o not in before]
h=empty((-0.74,1.04,0.355+0.58*1.16),(0,0,0),1.16)
for o in new:
    if o.parent is None: o.parent=h
rbox((0.17,0.17,0.46),M('#FFF1EC',0.6),(0.36,0.17,0.66),r=0.035,parent=h); rbox((0.225,0.225,0.075),M(PINKD,0.5),(0.36,0.17,0.885),r=0.03,parent=h)
for dx,dz,r in ((0.0,0.16,0.062),(0.05,0.30,0.082),(-0.01,0.47,0.105)): o=sphere(r,M('#FFFFFF',0.9),(0.36+dx,0.17,0.885+dz),parent=h,seg=32); o.visible_shadow=False
rcyl(0.21,0.05,M('#FFF6EC',0.6),(-0.95,0.56,Z(-0.95,0.56)-0.005),bev=0.02)
# ---------- fence ----------
fw=M(WHITE,0.55)
def picket(x,y,rz):
    T=[(-0.075,0.0),(0.075,0.0),(0.075,0.36),(0.0,0.46),(-0.075,0.36)]
    e=icons.plate(0,0,0.055,fw,bev=0.018,pts=catmull(T,1),loc=(x,y,0.03+max(0,Z(x,y)-0.05)),rot=(0,0,rz)); return e
for k in range(15):
    t=-1.86+k*0.268
    picket(-2.02,t,90)
    picket(t,2.02,0)
for z in (0.17,0.31):
    n=20
    tube([(-1.985,-1.95+3.93*i/n,z+0.03+max(0,Z(-1.985,-1.95+3.93*i/n)-0.05)) for i in range(n+1)],0.022,fw,smooth=False); tube([(-1.98+3.93*i/n,1.985,z+0.03+max(0,Z(-1.98+3.93*i/n,1.985)-0.05)) for i in range(n+1)],0.022,fw,smooth=False)
# ---------- trees ----------
def tree(x,y,s,c=GR3,c2='#A8DDB2'):
    z=Z(x,y); tube([(x,y,z-0.05),(x+0.02*s,y,z+0.40*s),(x,y,z+0.72*s)],0.075*s,M('#DDAE86',0.7),radii=[1.25,0.95,0.85])
    for dx,dy,dz,r,cc in ((0,0,1.02,0.40,c),(0.27,-0.10,0.86,0.28,c),(-0.25,-0.08,0.88,0.29,c),(0.03,-0.24,0.80,0.26,c2),(0.06,0.06,1.32,0.27,c),(0.20,-0.22,1.12,0.19,c2)): sphere(r*s,M(cc,0.75,sheen=0.4),(x+dx*s,y+dy*s,z+dz*s),(1,1,0.94),seg=56)
    for k in range(6):
        a=rnd.uniform(-2.3,0.7); q=rnd.uniform(0.75,1.15); sphere(0.038*s,M(rnd.choice([PINK,'#FFE7A8',WHITE]),0.5),(x+0.40*s*math.cos(a),y+0.40*s*math.sin(a),z+q*s),seg=20)
tree(-1.52,-0.62,0.98)
def palm(x,y,hh=1.75):
    T=[(x,y,0.0),(x+0.05,y-0.02,0.5),(x+0.16,y-0.04,1.05),(x+0.36,y-0.08,hh)]
    tube(T,0.085,M('#E3BA92',0.7),radii=[1.35,1.0,0.85,0.72])
    for k in range(1,9):
        t=k/9; i=min(2,int(t*3)); u=t*3-i; p=[a+(b-a)*u for a,b in zip(T[i],T[i+1])]; o=tube([(0.090*(1.16-0.5*t)*math.cos(a),0.090*(1.16-0.5*t)*math.sin(a),0) for a in [2*math.pi*q/24 for q in range(24)]],0.014,M('#CF9F76',0.7),cyclic=True,loc=p)
    tx,ty,tz=T[-1]
    for k in range(9):
        a=k*40+rnd.uniform(-6,6); L=rnd.uniform(0.74,0.90); droop=rnd.uniform(0.30,0.46); e=empty((tx,ty,tz+0.02),(0,0,a)); n=16; vs=[];fs=[]
        for i in range(n+1):
            q=i/n; X=L*q; zc=0.30*math.sin(q*math.pi*0.55)-droop*2.0*q**2.4*0.9; w=0.155*math.sin(math.pi*min(1,0.06+q*0.94))**0.7*(1-0.10*(i%2))
            for u in(-1,-0.5,0,0.5,1): vs.append((X,w*u,zc-0.055*abs(u)**1.5))
        for i in range(n):
            for j in range(4): a0=i*5+j; fs.append((a0,a0+1,a0+6,a0+5))
        o=mesh(vs,fs,M(rnd.choice([GR3,'#8CCF9E','#76BD8B']),0.6),'leaf',True,e); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=0.035; md.offset=0
    for dx,dy in((0.07,-0.09),(-0.06,-0.10),(0.02,-0.15)): sphere(0.082,M('#C98A5E',0.5),(tx+dx,ty+dy,tz-0.075),seg=32)
palm(1.18,1.42)
def bush(x,y,s,c=GR3):
    for dx,dy,r in((0,0,0.22),(0.19,-0.05,0.16),(-0.18,-0.03,0.17),(0.04,-0.13,0.14)): sphere(r*s,M(c,0.8,sheen=0.4),(x+dx*s,y+dy*s,Z(x,y)+r*s*0.55),(1,1,0.9),seg=44)
bush(0.52,1.72,0.95,'#8FD0A0'); bush(1.78,1.52,0.78); bush(-1.72,1.02,0.85,'#8FD0A0'); bush(-1.70,-1.62,0.80)
# ---------- mailbox ----------
mx,my=-0.26,-1.44; rcyl(0.040,0.60,M(WOOD,0.6),(mx,my,0.02),bev=0.012,seg=24); mb=empty((mx,my,0.74),(0,0,20))
place(rcyl(0.150,0.44,M(PINK,0.45,coat=0.3),bev=0.03,parent=mb),(0,0.22,0.0),(90,0,0)); rbox((0.30,0.44,0.16),M(PINK,0.45,coat=0.3),(0,0,-0.07),r=0.03,parent=mb); place(rcyl(0.118,0.02,M('#FFF3F0',0.5),bev=0.008,parent=mb),(0,-0.222,0.0),(90,0,0)); rbox((0.236,0.02,0.10),M('#FFF3F0',0.5),(0,-0.232,-0.05),r=0.008,parent=mb)
puff(icons.heart(0.060),0.022,M(PINKD,0.45),nth=80,nph=18,smooth_n=0,centre=(0,0),parent=mb,loc=(0,-0.252,-0.01))
rbox((0.02,0.03,0.22),M(YEL,0.5),(0.168,-0.02,0.10),r=0.008,parent=mb); rbox((0.02,0.13,0.09),M(YEL,0.5),(0.168,-0.07,0.18),r=0.008,parent=mb)
# ---------- bench with a water bottle ----------
b=empty((1.50,0.30,0.03),(0,0,-6)); wd=M(WOODL,0.5); 
for k in(-0.10,0.03,0.16): rbox((0.86,0.105,0.045),wd,(0,k,0.33),r=0.02,parent=b)
for z in(0.50,0.63): rbox((0.86,0.04,0.095),wd,(0,0.245,z),(-8,0,0),r=0.018,parent=b)
for s in(-1,1): rbox((0.055,0.34,0.045),fw,(s*0.33,0.03,0.29),r=0.015,parent=b); rbox((0.055,0.05,0.31),fw,(s*0.33,-0.10,0.15),r=0.015,parent=b); rbox((0.055,0.05,0.68),fw,(s*0.33,0.215,0.34),(-6,0,0),r=0.015,parent=b)
rcyl(0.058,0.17,M(BLUE,0.25,coat=0.5),(0.26,0.0,0.352),bev=0.02,parent=b); rcyl(0.036,0.05,M(WHITE,0.4),(0.26,0.0,0.52),bev=0.012,parent=b); sphere(0.062,M('#F58CA8',0.35,coat=0.4),(0.08,0.02,0.405),(1,1,0.94),parent=b); tube([(0.08,0.02,0.45),(0.092,0.02,0.50)],0.008,M('#A9774F',0.6),parent=b,smooth=False)
# ---------- flowers and grass ----------
def flower(x,y,c,s=1.0):
    z=Z(x,y); tube([(x,y,z-0.02),(x,y,z+0.10*s)],0.010,M(GR3,0.7),smooth=False); e=empty((x,y,z+0.115*s),(38,0,45),s)
    for k in range(5): a=2*math.pi*k/5+0.3; sphere(0.034,M(c,0.6),(0.042*math.cos(a),0.042*math.sin(a),0),(1,1,0.45),parent=e,seg=20)
    sphere(0.027,M(YEL if c!='#FFE08A' else WHITE,0.5),(0,0,0.012),(1,1,0.7),parent=e,seg=20)
def far(x,y,d): return all(math.hypot(x-px,y-py)>d for px,py in pts) and math.hypot(x-rx,y-ry)>0.80+d*0.35
N=0; tries=0; spots=[]
while N<26 and tries<900:
    tries+=1; x,y=rnd.uniform(-1.82,1.86),rnd.uniform(-1.86,1.82)
    if not far(x,y,0.42) or any(math.hypot(x-a,y-b_)<r for a,b_,r in((-0.74,1.04,0.92),(-1.52,-0.62,0.30),(1.18,1.42,0.25),(1.52,0.28,0.56),(mx,my,0.22),(0.52,1.72,0.32),(1.78,1.52,0.3),(-1.72,1.02,0.3),(-1.70,-1.62,0.3))) or any(math.hypot(x-a,y-b_)<0.24 for a,b_ in spots): continue
    spots.append((x,y)); flower(x,y,rnd.choice(['#FFFFFF','#F9A8C3','#FFFFFF','#CDBBF2','#FFE08A','#F9A8C3']),rnd.uniform(0.95,1.3)); N+=1
for k in range(46):
    x,y=rnd.uniform(-1.86,1.9),rnd.uniform(-1.9,1.86)
    if not far(x,y,0.38): continue
    for q in(-1,0,1): tube([(x+q*0.02,y,Z(x,y)-0.01),(x+q*0.045,y,Z(x,y)+0.055+0.02*(q==0))],0.010,M(GR3,0.8),smooth=False,radii=[1,0.5])
# ---------- butterflies, clouds, sun ----------
def fly(x,y,z,c,s=1.0,rz=0):
    e=empty((x,y,z),(20,0,45+rz),s); tube([(0,-0.055,0),(0,0.055,0)],0.009,M('#8A5A75',0.5),parent=e,smooth=False)
    for q in(-1,1): w=empty((0,0,0),(0,q*-28,0),parent=e); sphere(0.075,M(c,0.6),(q*0.078,0.030,0),(1,0.85,0.14),(0,0,q*20),parent=w,seg=28); sphere(0.050,M(YEL,0.6),(q*0.060,-0.050,0),(1,0.85,0.16),parent=w,seg=24)
fly(-1.05,-0.35,1.30,'#F78FB3',1.7,15); fly(1.55,-0.75,0.62,'#A98FEA',1.5,-30)
def cloud(x,y,z,s):
    m=M('#FFFFFF' if not late else '#B9B2E6',0.9)
    for d,dz,r in((0,0,0.24),(0.25,-0.05,0.19),(-0.25,-0.05,0.18),(0.10,0.12,0.18),(-0.12,0.08,0.17)): q=d*s/math.sqrt(2); o=sphere(r*s,m,(x+q,y+q,z+dz*s),(1,1,0.92),seg=48); o.visible_shadow=False
cloud(-1.62,-1.02,2.36,1.0); cloud(1.02,1.90,2.55,0.86)
if not late: s=sphere(0.21,E('#FFD37A',1.25),(-1.95,-0.90,2.62)); s.visible_shadow=False; s.visible_diffuse=False
else:
    moon=empty((-1.95,-0.90,2.62),(0,0,45)); 
    PM=[]
    for k in range(31): a=math.radians(62+k*(236/30)); PM.append((0.22*math.cos(a),0.22*math.sin(a)))
    q0=PM[-1]; q1=PM[0]; cx,cz=0.105,0.025; r=math.hypot(q0[0]-cx,q0[1]-cz); a0=math.atan2(q0[1]-cz,q0[0]-cx); a1=math.atan2(q1[1]-cz,q1[0]-cx)
    while a1>a0: a1-=2*math.pi
    for k in range(1,24): t=a0+(a1-a0)*k/24; rr=r+(math.hypot(q1[0]-cx,q1[1]-cz)-r)*k/24; PM.append((cx+rr*math.cos(t),cz+rr*math.sin(t)))
    icons.plate(0,0,0.08,E('#FFF0BE',1.15),bev=0.03,pts=PM,parent=moon,rot=(-30,0,0))
    for k in range(13): s=sphere(0.016+0.012*rnd.random(),E('#FFFFFF',1.5),(0,0,0),seg=12); u=rnd.uniform(-2.5,2.6); v=rnd.uniform(2.05,2.95); s.location=(u/math.sqrt(2)-1.2,u/math.sqrt(2)+1.2,v+0.1); s.visible_shadow=False
    # lights: the window, lanterns by the path, a string of bulbs on the fence
    w=icons.plate(0.27*1.16,0.27*1.16,0.02,E('#FFD98C',2.6),bev=0.005,rad=0.07,loc=(-0.74+0.24*1.16,1.04-0.415*1.16,0.355+0.58*1.16-0.14*1.16)); point((-0.45,0.36,0.75),7,'#FFC46B',0.08)
    for x,y in((-0.42,0.30),(1.42,-0.92),(-0.50,-0.62)):
        rcyl(0.026,0.34,M('#8C6A86',0.5),(x,y,Z(x,y)-0.02),bev=0.008,seg=20); sphere(0.075,E('#FFE3A6',4.2),(x,y,Z(x,y)+0.385),(1,1,1.1),seg=28); rcyl(0.062,0.025,M('#8C6A86',0.5),(x,y,Z(x,y)+0.455),bev=0.008,seg=24); point((x,y,Z(x,y)+0.40),9.0,'#FFC46B',0.08)
    for k in range(13): 
        c=['#FFE3A0','#FFC4D6','#CFE7FF'][k%3]; t=-1.72+k*0.285; s=sphere(0.028,E(c,4.5),(-1.945,t,0.50-0.035*abs(math.sin(k*1.2))),seg=16); s.visible_shadow=False; s=sphere(0.028,E(c,4.5),(t,1.945,0.50-0.035*abs(math.sin(k*1.2))),seg=16); s.visible_shadow=False
# ---------- light: a warm late afternoon ----------
if not late: world('#EAF3FF',0.62); sun((1.0,-0.02,-0.62),3.5,'#FFC98E',3); area((3.4,-4.4,5.0),(0,0,0.4),3.8,215,'#FFF1E4'); area((-0.8,-3.8,4.6),(0,0,0.4),3.0,45,'#FFDCE6')
else: world('#8C86D6',0.34); sun((1.0,-0.45,-0.85),0.95,'#B7C4FF',4); area((3.4,-4.4,4.8),(0,0,0.4),4.2,96,'#C9B6F2'); area((-0.8,-3.8,4.6),(0,0,0.4),3.0,26,'#E3B4EA')
cam_dir=Vector((1,-1,0.80)).normalized(); tgt=Vector((-0.02,0.02,1.10)); cam_ortho(tgt+cam_dir*20,tgt,6.35)
render(HERE+'/'+OUT)
