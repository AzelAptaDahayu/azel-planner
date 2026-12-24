"""Nine more clay icons: the daily habits and the kinds of time blocks. Run: python3 icons2.py [names] res=300 spp=64"""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from icons import *
from icons import M, plate, heart, star
import lib
G=lambda: mat('#FFD564',0.26,0,0.35,metal=0.28)
def smile(parent,y,s=1.0,z=0.0,sleep=False):
    for q in(-1,1):
        if sleep: tube([(q*0.13*s-0.055*s,y,z+0.05*s),(q*0.13*s,y-0.004,z+0.015*s),(q*0.13*s+0.055*s,y,z+0.05*s)],0.015*s,M(INK),parent=parent)
        else: sphere(0.040*s,M(INK,0.2),(q*0.13*s,y,z+0.045*s),(1,0.6,1.1),parent=parent); sphere(0.012*s,mat('#FFFFFF',0.3,emit=0.8),(q*0.13*s+0.014*s,y-0.026*s,z+0.066*s),parent=parent,seg=16)
        sphere(0.045*s,M(PINKD),(q*0.235*s,y+0.012,z-0.035*s),(1,0.3,0.6),parent=parent)
    tube([(-0.050*s,y-0.004,z-0.030*s),(0,y-0.008,z-0.060*s),(0.050*s,y-0.004,z-0.030*s)],0.015*s,M(INK),parent=parent)
def clock():
    e=empty((0,0,-0.04),(-4,0,0)); place(rcyl(0.54,0.36,M(PINKD),bev=0.12,parent=e,seg=72),(0,0.18,0),(90,0,0)); place(rcyl(0.42,0.06,M(WHITE),bev=0.025,parent=e,seg=72),(0,-0.14,0),(90,0,0))
    for a in range(0,360,90): sphere(0.026,M('#E9C6D2'),(0.35*math.sin(math.radians(a)),-0.20,0.35*math.cos(math.radians(a))),parent=e)
    a=math.radians(150); tube([(0,-0.245,0),(0.20*math.sin(a),-0.245,0.20*math.cos(a))],0.034,M(INK),parent=e,smooth=False); tube([(0,-0.245,0),(0,-0.245,0.27)],0.026,M(INK),parent=e,smooth=False); sphere(0.052,M(INK),(0,-0.245,0),(1,0.7,1),parent=e)
    for s in(-1,1):
        x=empty((s*0.36,0,0.50),(0,s*36,0),parent=e); sphere(0.205,G(),(0,0,0),(1,1,0.72),parent=x); rcyl(0.030,0.10,G(),(0,0,-0.17),bev=0.01,seg=20,parent=x)
        place(rcyl(0.060,0.20,G(),bev=0.03,seg=24,parent=e),(s*0.33,0,-0.68),(0,s*-24,0))
    tube([(-0.12,0,0.60),(0,0,0.70),(0.12,0,0.60)],0.036,G(),parent=e)
def sun():
    e=empty((0,0,0),(-4,0,0)); 
    P=[]; n=10
    for k in range(n*2):
        a=2*math.pi*k/(n*2)+math.pi/2; r=0.72 if k%2==0 else 0.50; P.append((r*math.cos(a),r*math.sin(a)))
    puff(P,0.13,M(YELD),nth=200,nph=36,smooth_n=5,parent=e,loc=(0,0.06,0),centre=(0,0)); sphere(0.455,M('#FFE28F',0.4),(0,-0.02,0),(1,0.62,1),parent=e,seg=72); smile(e,-0.282,1.25,0.02)
def shoe():
    e=empty((-0.02,0,-0.02),(0,-8,0),1.06)
    up=catmull([(-0.58,-0.18),(-0.62,0.10),(-0.58,0.36),(-0.36,0.40),(-0.16,0.36),(0.02,0.20),(0.24,0.08),(0.50,0.02),(0.64,-0.10),(0.62,-0.20),(0.2,-0.22),(-0.2,-0.22)],8)
    puff(up,0.235,M(PINK),nth=180,nph=52,plump=1.8,smooth_n=1,parent=e,centre=(-0.05,0.0))
    so=catmull([(-0.66,-0.18),(-0.70,-0.29),(-0.60,-0.38),(0.0,-0.38),(0.56,-0.37),(0.71,-0.27),(0.68,-0.17),(0.3,-0.19),(-0.3,-0.19)],8); plate(0,0,0.47,M(WHITE),bev=0.06,pts=so,parent=e)
    st=catmull([(-0.60,-0.30),(-0.60,-0.335),(0.0,-0.335),(0.58,-0.325),(0.60,-0.295),(0.0,-0.30)],6); plate(0,0,0.495,M(BLUE),bev=0.012,pts=st,parent=e)
    sphere(0.205,M(LILD),(-0.36,0,0.345),(1.05,0.72,0.28),parent=e)
    for k in range(3):
        x=-0.10+k*0.115; z=0.265-k*0.075; tube([(x-0.02,-0.215,z-0.09),(x+0.03,-0.13,z+0.035),(x+0.05,0.02,z+0.075)],0.028,M(WHITE),parent=e)
    puff(heart(0.115),0.04,M(PINKD),nth=90,nph=22,smooth_n=0,centre=(0,0),parent=e,loc=(-0.36,-0.225,0.03),rot=(0,6,0))
def phonebody(e,c=LIL,screen='#FFF3F6',w=0.62,h=1.10): plate(w,h,0.15,M(c),bev=0.05,rad=0.12,parent=e); plate(w-0.13,h-0.15,0.05,M(screen,0.35),bev=0.018,rad=0.075,parent=e,loc=(0,-0.075,0))
def nophone():
    e=empty((0,0.08,0),(-5,-7,0)); phonebody(e,LIL,'#FFF3F6',0.66,1.14); smile(e,-0.115,1.05,0.05,sleep=True)
    r=empty((0.30,-0.22,-0.34),(-5,0,0)); R=0.245; tube([(R*math.cos(t),0,R*math.sin(t)) for t in [2*math.pi*k/48 for k in range(48)]],0.062,M('#EE5F88'),cyclic=True,parent=r); a=math.radians(-45); tube([(-R*math.cos(a),0,-R*math.sin(a)),(R*math.cos(a),0,R*math.sin(a))],0.058,M('#EE5F88'),parent=r,smooth=False)
def basket():
    p=empty((0.06,0.04,0.22),(-4,13,0)); phonebody(p,BLUED,'#FFF6E8',0.52,0.96); smile(p,-0.115,0.84,0.16,sleep=True)
    e=empty((0,0,-0.34)); lathe([(0.0,-0.36),(0.40,-0.36),(0.46,-0.32),(0.60,0.10),(0.63,0.16),(0.60,0.20),(0.54,0.18),(0.50,0.10),(0.38,-0.18),(0.0,-0.20)],M('#F3CD9C',0.6),parent=e,seg=72)
    for k,z in enumerate((-0.20,-0.05,0.10)): r=0.485+(z+0.20)*0.36; tube([(r*math.cos(t),r*math.sin(t),z) for t in [2*math.pi*q/60 for q in range(60)]],0.030,M('#E9B87F',0.6),cyclic=True,parent=e)
    b=empty((0,-0.60,0.03),(8,0,0),0.62,e); lib.bow(b)
def moon():
    P=[]; 
    for k in range(41): a=math.radians(62+k*(236/40)); P.append((0.62*math.cos(a),0.62*math.sin(a)))
    q0=P[-1]; q1=P[0]; cx,cz=0.30,0.07; r=math.hypot(q0[0]-cx,q0[1]-cz); a0=math.atan2(q0[1]-cz,q0[0]-cx); a1=math.atan2(q1[1]-cz,q1[0]-cx)
    while a1>a0: a1-=2*math.pi
    for k in range(1,30): t=a0+(a1-a0)*k/30; rr=r+(math.hypot(q1[0]-cx,q1[1]-cz)-r)*k/30; P.append((cx+rr*math.cos(t),cz+rr*math.sin(t)))
    e=empty((0.06,0,0),(-4,-14,0)); plate(0,0,0.34,M('#FFE08A',0.38),bev=0.125,pts=P,parent=e); smile(empty((-0.36,0,-0.06),(0,14,0),1,e),-0.185,0.72,0.02,sleep=True)
    s=empty((0.40,-0.05,0.26),(-6,10,0)); puff(star(0.23,0.125),0.08,M(PINK),nth=110,nph=28,smooth_n=3,parent=s,loc=(0,0,0),centre=(0,0)); s=empty((0.52,-0.05,-0.22),(-6,-8,0)); puff(star(0.13,0.07),0.05,M(LIL),nth=110,nph=24,smooth_n=3,parent=s,centre=(0,0))
def cloudi():
    m=M('#DDF0FF',0.6); 
    for x,z,r in ((-0.40,-0.14,0.29),(0.0,0.06,0.42),(0.40,-0.10,0.32),(-0.16,-0.18,0.27),(0.16,-0.18,0.27)): sphere(r,m,(x,0,z),(1,0.72,1),seg=64)
    e=empty((0,-0.335,-0.06),(-4,0,0)); m2=M(BLUED); 
    for s in(-1,1): A=[math.radians(t) for t in ((range(165,20,-12)) if s>0 else (range(-15,-160,-12)))]; tube([(0.165*math.cos(t),0,0.165*math.sin(t)) for t in A],0.036,m2,parent=e); t0=A[-1]; q=empty((0.165*math.cos(t0),0,0.165*math.sin(t0)),(0,0,0),parent=e); puff([(-0.10,0.045*s),(0.10,0.045*s),(0.0,-0.11*s)],0.045,m2,nth=72,nph=20,smooth_n=1,parent=q,rot=(0,(-18 if s>0 else -18),0))
def cup():
    e=empty((-0.06,0,-0.12)); lathe([(0.0,-0.42),(0.33,-0.42),(0.40,-0.38),(0.47,-0.10),(0.49,0.30),(0.51,0.34),(0.47,0.36),(0.43,0.33),(0.42,0.22),(0.0,0.22)],M(PINK),parent=e,seg=72); place(rcyl(0.425,0.02,M('#C98A62',0.35),bev=0.008,parent=e,seg=60),(0,0,0.235))
    tube([(0.44,0,0.20),(0.72,0,0.18),(0.72,0,-0.14),(0.42,0,-0.18)],0.062,M(PINK),parent=e); puff(heart(0.155),0.05,M(WHITE),nth=90,nph=22,smooth_n=0,centre=(0,0),parent=e,loc=(-0.02,-0.465,-0.04),rot=(-6,0,0))
    for k,x in enumerate((-0.16,0.12)): tube([(x,0,0.44),(x+0.07,0,0.56),(x-0.05,0,0.68),(x+0.03,0,0.82)],0.036,M('#FFFFFF',0.7),parent=e,radii=[0.7,1.0,1.0,0.5])
def bus():
    e=empty((0,0,0.02),(0,0,-6)); rbox((1.30,0.62,0.84),M(YEL),(0,0,0.02),r=0.15,seg=6,parent=e); rbox((1.32,0.64,0.13),M(PINKD),(0,0,-0.20),r=0.05,parent=e)
    for k in range(3): plate(0.31,0.30,0.06,M('#CDE8FB',0.3),bev=0.02,rad=0.06,parent=e,loc=(-0.40+k*0.375,-0.315,0.15))
    x=empty((0.655,0,0.12),(0,0,90),parent=e); plate(0.46,0.36,0.06,M('#CDE8FB',0.3),bev=0.02,rad=0.06,parent=x)
    for s in(-1,1): place(rcyl(0.175,0.14,M(INK),bev=0.045,parent=e,seg=40),(s*0.38,-0.25,-0.42),(90,0,0)); place(rcyl(0.085,0.05,M(WHITE),bev=0.02,parent=e,seg=30),(s*0.38,-0.375,-0.42),(90,0,0)); place(rcyl(0.175,0.14,M(INK),bev=0.045,parent=e,seg=40),(s*0.38,0.36,-0.42),(90,0,0))
    rbox((0.60,0.30,0.09),M(WHITE),(0,0,0.47),r=0.04,parent=e); sphere(0.055,M(WHITE,emit=0.2) if False else M(WHITE),(0.67,-0.20,-0.10),(0.5,1,1),parent=e); sphere(0.055,M(WHITE),(0.67,0.20,-0.10),(0.5,1,1),parent=e)
ALL2=dict(clock=clock,sun=sun,shoe=shoe,nophone=nophone,basket=basket,moon=moon,cloud=cloudi,cup=cup,bus=bus)
if __name__=='__main__':
    names=[a for a in sys.argv[1:] if '=' not in a] or list(ALL2); kw=dict(a.split('=') for a in sys.argv[1:] if '=' in a); res=int(kw.get('res',150)); spp=int(kw.get('spp',20))
    for n in names:
        reset(res,res,spp); FONT.clear(); studio(0.96); ALL2[n]()
        d=Vector((0.40,-1,0.36)).normalized(); cam_ortho(d*12,(0,0,0),1.98); render(HERE+f'/out/ic_{n}.png')
