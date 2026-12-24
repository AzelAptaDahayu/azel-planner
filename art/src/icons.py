import sys, random; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from lib import *
import lib
PINK='#F9B1C8'; PINKD='#EF86AA'; BLUE='#A9D4F7'; BLUED='#74B3E8'; YEL='#FFDF87'; YELD='#F6C24E'; LIL='#CFBFF4'; LILD='#A78FE0'; MINT='#AFE3C8'; MINTD='#74C79C'; WHITE='#FFFBF6'; PEACH='#FBC9AE'; INK=INKC; WOOD='#F0C79C'
def M(c,r=0.45,**k): return mat(c,r,k.pop('sss',0.12),k.pop('coat',0.18),k.pop('sheen',0.0),**k)
FONT={}
def text(s, size, depth, m, loc=(0,0,0), rot=(90,0,0), w=700, parent=None, bev=0.012):
    if w not in FONT or FONT[w].name not in bpy.data.fonts: FONT[w]=bpy.data.fonts.load(HERE+f'/fredoka{w}.ttf')
    cu=bpy.data.curves.new('tx','FONT'); cu.body=s; cu.font=FONT[w]; cu.size=size; cu.extrude=depth; cu.bevel_depth=bev; cu.bevel_resolution=3; cu.align_x='CENTER'; cu.align_y='CENTER'
    o=bpy.data.objects.new('tx',cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m)
    if parent is not None: o.parent=parent
    return place(o,loc,rot)
def plate(w,h,th,m,bev=0.03,rad=0.10,parent=None,loc=(0,0,0),rot=(0,0,0),pts=None):
    """rounded plate centred, facing -Y"""
    cu=bpy.data.curves.new('pl','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=max(0.0001,th/2-bev); cu.bevel_depth=bev; cu.bevel_resolution=5
    if pts is None:
        r=rad; W=w-2*bev; H=h-2*bev; P=[]
        for cx,cz,a0 in((W/2-r,-H/2+r,-90),(W/2-r,H/2-r,0),(-W/2+r,H/2-r,90),(-W/2+r,-H/2+r,180)):
            for i in range(9): a=math.radians(a0+90*i/8); P.append((cx+r*math.cos(a),cz+r*math.sin(a)))
    else: P=pts
    s=cu.splines.new('POLY'); s.points.add(len(P)-1)
    for i,p in enumerate(P): s.points[i].co=(p[0],p[1],0,1)
    s.use_cyclic_u=True
    o=bpy.data.objects.new('pl',cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m)
    e=empty(loc,rot,1,parent); o.parent=e; o.rotation_euler=(math.radians(90),0,0); return e
def check(m,s=1.0,parent=None,loc=(0,0,0),r=0.022): return tube([(-0.07*s,0,0.0),(-0.02*s,0,-0.055*s),(0.085*s,0,0.065*s)],r,m,parent=parent,loc=loc,smooth=False)
def heart(sz,n=60):
    P=[]
    for k in range(n):
        t=2*math.pi*k/n; P.append((sz*16*math.sin(t)**3/17,sz*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/17))
    return P
def star(R,r,n=5,rot=90): return [((R if k%2==0 else r)*math.cos(math.radians(rot+k*180/n)),(R if k%2==0 else r)*math.sin(math.radians(rot+k*180/n))) for k in range(2*n)]

def home():
    # sits a little low so the roof stays in frame
    rbox((1.0,0.72,0.80),M(WHITE),(0,0,-0.18),r=0.10,seg=6)
    prof=[(-0.70,0.0),(0.70,0.0),(0.10,0.60),(-0.10,0.60)]
    cu=catmull([(-0.60,0.02),(0,-0.0),(0.60,0.02),(0.66,0.13),(0.36,0.40),(0.08,0.62),(-0.08,0.62),(-0.36,0.40),(-0.66,0.13)],10)
    plate(0,0,0.98,M(PINKD),bev=0.07,pts=cu,loc=(0,0,0.18))
    plate(0.30,0.46,0.10,M(BLUED),bev=0.03,rad=0.10,loc=(-0.20,-0.36,-0.34)); sphere(0.028,M(YELD),(-0.11,-0.43,-0.34))
    plate(0.27,0.27,0.08,M(YEL),bev=0.03,rad=0.07,loc=(0.24,-0.36,-0.14))
    puff(heart(0.13),0.05,M(WHITE),nth=90,nph=24,smooth_n=0,centre=(0,0),loc=(0,-0.50,0.44))
    rbox((0.17,0.17,0.30),M(WHITE),(0.34,0.16,0.50),r=0.04)
def calendar():
    e=empty(rot=(-6,0,0)); plate(1.18,1.14,0.20,M(WHITE),bev=0.05,rad=0.14,parent=e); plate(1.18,0.34,0.22,M(PINKD),bev=0.05,rad=0.10,parent=e,loc=(0,-0.01,0.40))
    for k in(-0.28,0.28): tube([(k,-0.14,0.46),(k,-0.12,0.66),(k,0.10,0.66),(k,0.12,0.48)],0.038,M(YEL),parent=e)
    for r_ in range(3):
        for c_ in range(4):
            hot=(r_,c_)==(1,2); plate(0.17,0.17,0.10 if hot else 0.05,M(PINKD if hot else [BLUE,'#F6E3E8',YEL,'#F6E3E8','#F6E3E8'][(r_*4+c_*3)%5]),bev=0.022,rad=0.035,parent=e,loc=(-0.375+c_*0.25,-0.115,0.10-r_*0.225))
def todo():
    e=empty(rot=(-6,0,0)); plate(1.02,1.30,0.16,M(LIL),bev=0.05,rad=0.13,parent=e); plate(0.84,1.06,0.05,M(WHITE),bev=0.018,rad=0.08,parent=e,loc=(0,-0.10,-0.04))
    plate(0.44,0.20,0.17,M(LILD),bev=0.045,rad=0.05,parent=e,loc=(0,-0.10,0.60)); sphere(0.035,M(YEL),(0,-0.20,0.60),parent=e)
    for k,(c,w) in enumerate(((MINTD,0.36),(PINKD,0.30),(YELD,0.36))):
        z=0.27-k*0.29; place(rcyl(0.095,0.06,M(c),bev=0.022,parent=e),(-0.24,-0.12,z),(90,0,0)); check(M(WHITE,0.4),0.72,e,(-0.245,-0.195,z),0.019) if k<2 else None
        plate(w,0.085,0.05,M('#EBD5E0'),bev=0.02,rad=0.018,parent=e,loc=(-0.08+w/2,-0.13,z))
def mail():
    e=empty(rot=(-6,0,-4)); plate(1.34,0.94,0.24,M('#FFF3F0'),bev=0.07,rad=0.12,parent=e)
    P=catmull([(-0.60,0.40),(-0.2,0.42),(0.2,0.42),(0.60,0.40),(0.40,0.16),(0.10,-0.10),(-0.10,-0.10),(-0.40,0.16)],8); plate(0,0,0.09,M(PINK),bev=0.035,pts=P,parent=e,loc=(0,-0.13,0.0))
    puff(heart(0.17),0.075,M(PINKD),nth=90,nph=26,smooth_n=0,centre=(0,0),parent=e,loc=(0,-0.21,-0.04))
def books():
    for k,(c,w,d,h,a) in enumerate(((BLUE,1.24,0.86,0.26,4),(YEL,1.10,0.80,0.23,-7),(PINK,1.02,0.74,0.25,5))):
        z=-0.42+[0,0.255,0.50][k]; e=empty((0,0,z),(0,0,a)); 
        rbox((w,d,0.045),M(c),(0,0,h/2-0.02),r=0.02,parent=e); rbox((w,d,0.045),M(c),(0,0,-h/2+0.02),r=0.02,parent=e); rbox((0.06,d,h),M(c),(-w/2+0.02,0,0),r=0.028,parent=e); rbox((w-0.09,d-0.07,h-0.07),M('#FFF9EE',0.7),(0.015,0,0),r=0.015,parent=e)
    rbox((0.10,0.03,0.30),M(PINKD),(0.30,-0.40,0.10),r=0.012)
    s=empty((0.05,-0.02,0.40),(-14,0,0)); puff(star(0.27,0.145),0.11,M(YELD),nth=120,nph=36,smooth_n=3,parent=s,loc=(0,0,0.10))
def timer():
    e=empty(rot=(-4,0,0)); place(rcyl(0.60,0.34,M(PINK),bev=0.12,parent=e,seg=72),(0,0.17,-0.06),(90,0,0)); place(rcyl(0.455,0.06,M(WHITE),bev=0.025,parent=e,seg=72),(0,-0.13,-0.06),(90,0,0))
    n=26; P=[(0,0)]+[(0.385*math.sin(math.radians(a)),0.385*math.cos(math.radians(a))) for a in [k*105/n for k in range(n+1)]]
    plate(0,0,0.045,M(MINT),bev=0.015,pts=[(x,z) for x,z in P][::-1],parent=e,loc=(0,-0.195,-0.06))
    for a in range(0,360,90): sphere(0.026,M('#E9C6D2'),(0.40*math.sin(math.radians(a)),-0.195,-0.06+0.40*math.cos(math.radians(a))),parent=e)
    tube([(0,-0.245,-0.06),(0,-0.245,0.21)],0.030,M(INK),parent=e,smooth=False); sphere(0.058,M(INK),(0,-0.245,-0.06),(1,0.7,1),parent=e)
    rcyl(0.085,0.13,M(PINKD),(0,0,0.53),bev=0.03,parent=e); rcyl(0.15,0.11,M(PINKD),(0,0,0.64),bev=0.045,parent=e)
    x=empty((0.47,0,0.42),(0,45,0),parent=e); rcyl(0.075,0.12,M(YELD),(0,0,0),bev=0.03,parent=x)
def mathi():
    for k,(c,x,z,s) in enumerate(((BLUE,-0.33,0.33,'+'),(PINK,0.33,0.33,'-'),(YEL,-0.33,-0.33,'x'),(MINT,0.33,-0.33,'/'))):
        e=empty((x,0,z),((-3,2,4,-2)[k],0,(3,-3,-2,4)[k])); rbox((0.60,0.40,0.60),M(c),r=0.12,seg=6,parent=e); w=M(WHITE,0.4); y=-0.215; r=0.042
        if s=='+': tube([(-0.14,y,0),(0.14,y,0)],r,w,parent=e,smooth=False); tube([(0,y,-0.14),(0,y,0.14)],r,w,parent=e,smooth=False)
        if s=='-': tube([(-0.14,y,0),(0.14,y,0)],r,w,parent=e,smooth=False)
        if s=='x': tube([(-0.105,y,-0.105),(0.105,y,0.105)],r,w,parent=e,smooth=False); tube([(-0.105,y,0.105),(0.105,y,-0.105)],r,w,parent=e,smooth=False)
        if s=='/': tube([(-0.14,y,0),(0.14,y,0)],r,w,parent=e,smooth=False); sphere(0.05,w,(0,y,0.125),parent=e); sphere(0.05,w,(0,y,-0.125),parent=e)
def present():
    e=empty(rot=(-5,0,0)); 
    for s in(-1,1): tube([(s*0.18,0.10,0.2),(s*0.50,0.16,-0.74)],0.038,M(WOOD),parent=e,smooth=False)
    tube([(0,0.12,0.2),(0,0.42,-0.74)],0.038,M(WOOD),parent=e,smooth=False)
    plate(1.34,0.92,0.13,M(WHITE),bev=0.045,rad=0.09,parent=e,loc=(0,0,0.16)); plate(1.46,0.15,0.20,M(BLUED),bev=0.06,rad=0.014,parent=e,loc=(0,0,0.62)); plate(1.40,0.11,0.18,M(BLUED),bev=0.045,rad=0.009,parent=e,loc=(0,0,-0.30))
    for k,(c,h) in enumerate(((PINK,0.22),(YEL,0.36),(PINKD,0.52))): rbox((0.19,0.11,h),M(c),(-0.32+k*0.30,-0.10,-0.20+h/2),r=0.04,parent=e)
def mic():
    e=empty((0.06,0,-0.02),(0,26,0)); sphere(0.36,M('#FFEBF1',0.5),(0,0,0.40),(1,1,1.05),parent=e)
    for a in range(0,180,45): x=empty((0,0,0.40),(0,0,a),parent=e); tube([(0.366*math.sin(t),0,0.38*math.cos(t)) for t in [2*math.pi*k/40 for k in range(40)]],0.013,M(PINK),cyclic=True,parent=x)
    for h in(-0.14,0.0,0.14): r=math.sqrt(max(0,0.366**2-h*h)); tube([(r*math.cos(t),r*math.sin(t),0.40+h*1.05) for t in [2*math.pi*k/40 for k in range(40)]],0.013,M(PINK),cyclic=True,parent=e)
    rcyl(0.285,0.13,M(PINKD),(0,0,0.02),bev=0.045,parent=e); lathe([(0.0,-0.74),(0.115,-0.74),(0.145,-0.71),(0.21,0.0),(0.20,0.03),(0.0,0.04)],M(LIL),parent=e); rbox((0.09,0.05,0.17),M(YELD),(0,-0.185,-0.16),(7,0,0),r=0.022,parent=e)
def headset():
    e=empty((0,0,-0.03)); tube([(-0.50,0,0.02),(-0.47,0,0.34),(-0.26,0,0.60),(0,0,0.68),(0.26,0,0.60),(0.47,0,0.34),(0.50,0,0.02)],0.068,M(LIL),parent=e)
    for s in(-1,1):
        x=empty((s*0.50,0,-0.10),(0,s*90,0),parent=e); rcyl(0.27,0.17,M(LILD),(0,0,-0.02),bev=0.07,parent=x); rcyl(0.235,0.13,M('#FFEAF1',0.7,sheen=0.4),(0,0,-0.13),bev=0.055,parent=x); rcyl(0.13,0.03,M(YEL),(0,0,0.14),bev=0.012,parent=x)
    tube([(-0.50,-0.10,-0.30),(-0.42,-0.24,-0.50),(-0.18,-0.34,-0.58),(0.02,-0.36,-0.55)],0.030,M(LILD),parent=e); sphere(0.095,M(PINKD),(0.05,-0.36,-0.545),(1.25,0.9,0.9),parent=e)
def cards():
    a=empty((-0.18,0.12,0.05),(-6,-13,0)); plate(0.80,1.06,0.10,M(BLUE),bev=0.04,rad=0.12,parent=a)
    b=empty((0.12,-0.06,-0.02),(-6,8,0)); plate(0.84,1.08,0.11,M(WHITE),bev=0.045,rad=0.13,parent=b); text('Aa',0.56,0.030,M(PINKD),(0,-0.075,0.10),(90,0,0),700,b); plate(0.46,0.085,0.05,M(YEL),bev=0.02,rad=0.018,parent=b,loc=(0,-0.06,-0.30))
def letters():
    for k,(c,ch,x,z,ry,rz) in enumerate(((PINK,'A',-0.34,-0.22,-3,8),(BLUE,'B',0.36,-0.24,3,-8),(YEL,'c',0.02,0.42,5,4))):
        e=empty((x,0 if k<2 else 0.02,z),(0,ry,rz)); rbox((0.66,0.56,0.64),M(c),r=0.12,seg=6,parent=e); text(ch,0.52,0.028,M(WHITE,0.4),(0,-0.295,0.0 if ch!='c' else 0.03),(90,0,0),700,e)
def pencil():
    pp=empty((0.0,0.10,-0.10),(-6,-5,0)); plate(1.02,1.16,0.07,M(WHITE),bev=0.028,rad=0.10,parent=pp)
    for k,w in enumerate((0.66,0.66,0.40)): plate(w,0.075,0.04,M([BLUE,'#EBD5E0','#EBD5E0'][k]),bev=0.016,rad=0.016,parent=pp,loc=(-0.33+w/2-0.02,-0.05,0.32-k*0.21))
    e=empty((0.30,-0.18,0.10),(0,38,0)); rcyl(0.115,0.74,M(YELD),(0,0,-0.26),bev=0.01,parent=e,seg=40); lathe([(0.0,-0.56),(0.012,-0.555),(0.115,-0.26),(0.115,-0.25)],M('#FBE0BE',0.6),parent=e); lathe([(0.0,-0.572),(0.02,-0.555),(0.044,-0.46),(0.0,-0.46)],M(INK),parent=e); rcyl(0.122,0.10,M(LIL),(0,0,0.48),bev=0.02,parent=e); rcyl(0.112,0.16,M(PINKD),(0,0,0.57),bev=0.05,parent=e)
def trophy():
    g=mat('#FFD564',0.26,0,0.4,metal=0.28); rbox((0.62,0.50,0.20),M(PINKD),(0,0,-0.66),r=0.06); rbox((0.46,0.38,0.12),M(PINK),(0,0,-0.52),r=0.05)
    lathe([(0.17,-0.47),(0.16,-0.42),(0.07,-0.36),(0.065,-0.24),(0.11,-0.18),(0.28,-0.08),(0.385,0.13),(0.42,0.44),(0.44,0.48),(0.42,0.52),(0.38,0.50),(0.34,0.20),(0.0,0.02)],g,seg=72)
    for q in(-1,1): tube([(q*0.37,0,0.38),(q*0.60,0,0.40),(q*0.63,0,0.18),(q*0.46,0,0.0),(q*0.31,0,-0.02)],0.048,g)
    puff(star(0.19,0.10),0.055,M('#FFF6DC',0.4),nth=100,nph=26,smooth_n=2,loc=(0,-0.40,0.24),rot=(-8,0,0))
def piggy():
    e=empty((0.02,0,-0.12),(0,0,-32)); pm=M('#FBB0C8',0.35,sss=0.2,coat=0.4); sphere(0.50,pm,(0,0,0.0),(1.13,0.95,0.92),parent=e,seg=72)
    place(rcyl(0.19,0.18,M('#F592B3',0.4),bev=0.06,parent=e),(0.455,0,-0.02),(0,90,0))
    for s in(-1,1):
        sphere(0.034,M('#B9486F'),(0.640,s*0.062,-0.012),parent=e); sphere(0.050,M(INK,0.22),(0.425,s*0.235,0.150),parent=e); sphere(0.016,mat('#FFFFFF',0.3,emit=0.8),(0.468,s*0.235-0.018,0.172),parent=e,seg=16)
        puff([(-0.15,0),(0.15,0),(0.045,0.25),(-0.045,0.25)],0.06,pm,nth=80,nph=24,parent=e,loc=(0.20,s*0.24,0.36),rot=(s*-20,14,90))
    for a in(0.26,-0.26):
        for b in(0.22,-0.22): rcyl(0.105,0.26,pm,(a,b,-0.60),bev=0.04,parent=e)
    rbox((0.27,0.045,0.06),M('#B9486F'),(-0.02,0,0.452),r=0.018,parent=e); place(rcyl(0.175,0.055,mat('#FFD564',0.26,0,0.35,metal=0.28),bev=0.02,parent=e),(-0.02,0.028,0.62),(90,0,0))
    tube([(-0.55,0,0.05),(-0.66,0.04,0.12),(-0.68,0.0,0.02),(-0.74,0,0.10)],0.028,pm,parent=e)
def chess():
    c=M(PINK,0.4,coat=0.4); lathe([(0.0,-0.72),(0.44,-0.72),(0.47,-0.69),(0.47,-0.60),(0.44,-0.57),(0.36,-0.55),(0.35,-0.50),(0.38,-0.48),(0.37,-0.43),(0.27,-0.38),(0.20,-0.20),(0.17,0.0),(0.18,0.05),(0.30,0.08),(0.32,0.12),(0.30,0.16),(0.18,0.18),(0.0,0.20)],c,seg=72)
    h=sphere(0.33,c,(0,0,0.42),seg=72); bpy.context.view_layer.update()
    for s in(-1,1): sphere(0.045,M(INK,0.2),(s*0.105,-0.312,0.44),(1,0.6,1.1)); sphere(0.014,mat('#FFFFFF',0.3,emit=0.8),(s*0.105+0.016,-0.342,0.462),seg=16); sphere(0.05,M(PINKD),(s*0.205,-0.262,0.355),(1,0.3,0.6),(0,0,s*38))
    tube([(-0.05,-0.330,0.375),(0,-0.336,0.350),(0.05,-0.330,0.375)],0.014,M(INK))
    puff([(-0.21,0),(0.21,0),(0.25,0.20),(0.12,0.10),(0,0.24),(-0.12,0.10),(-0.25,0.20)],0.07,mat('#FFD564',0.26,0,0.35,metal=0.28),nth=120,nph=24,smooth_n=1,loc=(0,0,0.72),centre=(0,0.07))
def bubble():
    e=empty((0,0,0.05),(-4,0,0)); SQ=[(math.copysign(abs(math.cos(a))**0.62,math.cos(a))*0.68,math.copysign(abs(math.sin(a))**0.62,math.sin(a))*0.50) for a in [2*math.pi*k/72 for k in range(72)]]
    puff(SQ,0.26,M(BLUE),nth=160,nph=60,plump=1.7,parent=e); puff([(-0.16,0.12),(0.14,0.12),(-0.20,-0.26)],0.13,M(BLUE),nth=90,nph=30,parent=e,loc=(-0.26,0,-0.44)); text('Aa',0.62,0.05,M(WHITE,0.4),(0,-0.245,0.0),(90,0,0),700,e)
def bell():
    e=empty((0,0,0.02),(0,-10,0)); lathe([(0.0,-0.44),(0.60,-0.44),(0.64,-0.40),(0.62,-0.34),(0.52,-0.22),(0.46,0.02),(0.43,0.24),(0.32,0.44),(0.14,0.54),(0.0,0.56)],M(YEL,0.38,coat=0.35),parent=e,seg=72); tube([(0.52*math.cos(t),0.52*math.sin(t),-0.21) for t in [2*math.pi*k/48 for k in range(48)]],0.032,M(YELD),cyclic=True,parent=e)
    sphere(0.145,M(PINKD),(0,0,-0.50),parent=e); tube([(0.10*math.cos(t),0,0.63+0.10*math.sin(t)) for t in [2*math.pi*k/30 for k in range(30)]],0.036,M(YELD),cyclic=True,parent=e)
    b=empty((0,-0.40,0.36),(10,0,0),0.62,e); lib.bow(b)
def grid():
    for k,(c,x,z) in enumerate(((PINK,-0.35,0.35),(YEL,0.35,0.35),(BLUE,-0.35,-0.35),(MINT,0.35,-0.35))): rbox((0.58,0.34,0.58),M(c),(x,0,z),r=0.15,seg=7)
def review():
    e=empty(); 
    for k,(c,a,y) in enumerate(((LIL,-16,0.16),(YEL,-3,0.05),(WHITE,9,-0.08))): x=empty((-0.10+0.11*k,y,0),(-6,a,0),parent=e); plate(0.80,1.06,0.10,M(c),bev=0.04,rad=0.12,parent=x)
    x=empty((0.12,-0.16,0.0),(-6,9,0),parent=e); place(rcyl(0.27,0.08,M(MINTD),bev=0.03,parent=x),(0,0.02,0),(90,0,0)); check(M(WHITE,0.4),1.7,x,(-0.01,-0.09,0),0.040)
def again():
    e=empty()
    for k,(c,a,y) in enumerate(((LIL,-16,0.16),(YEL,-3,0.05),(WHITE,9,-0.08))): x=empty((-0.10+0.11*k,y,0),(-6,a,0),parent=e); plate(0.80,1.06,0.10,M(c),bev=0.04,rad=0.12,parent=x)
    x=empty((0.12,-0.17,0.0),(-6,9,0),parent=e); m=M(LILD); R=0.20
    A=[math.radians(t) for t in range(60,-215,-11)]; tube([(R*math.cos(t),0,R*math.sin(t)) for t in A],0.047,m,parent=x)
    t0=A[0]; tip=empty((R*math.cos(t0),0,R*math.sin(t0)),(0,0,0),parent=x); puff([(-0.13,-0.075),(0.075,-0.12),(0.055,0.13)],0.055,m,nth=72,nph=20,smooth_n=1,parent=tip,rot=(0,-6,0))
ALL=dict(again=again,home=home,calendar=calendar,todo=todo,mail=mail,books=books,timer=timer,math=mathi,present=present,mic=mic,headset=headset,cards=cards,letters=letters,pencil=pencil,trophy=trophy,piggy=piggy,chess=chess,bubble=bubble,bell=bell,grid=grid,review=review)
if __name__=='__main__':
    names=[a for a in sys.argv[1:] if '=' not in a] or list(ALL); kw=dict(a.split('=') for a in sys.argv[1:] if '=' in a); res=int(kw.get('res',150)); spp=int(kw.get('spp',24))
    for n in names:
        reset(res,res,spp); FONT.clear(); studio(0.96); ALL[n]()
        d=Vector((0.40,-1,0.36)).normalized(); cam_ortho(d*12,(0,0,0),1.98); render(HERE+f'/out/ic_{n}.png')
