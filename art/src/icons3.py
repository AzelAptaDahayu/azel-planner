"""Five clay icons for the office buttons of the Lomba building. Run: python3 icons3.py [names] res=300 spp=64"""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from icons import *
from icons import M, plate, heart, star
import lib, random
from office_lib import soft
G=lambda: mat('#FFD564',0.26,0,0.35,metal=0.28)
def career():
    e=empty((0,0.05,-0.06),(-3,0,-6)); br=M('#D9A06F'); dk=M('#B97A4C')
    rbox((1.18,0.40,0.80),br,(0,0,-0.10),r=0.13,seg=6,parent=e); rbox((1.20,0.42,0.075),dk,(0,0,0.02),r=0.03,parent=e); rbox((0.20,0.10,0.20),G(),(0,-0.20,0.0),r=0.045,parent=e)
    tube([(-0.24,0,0.30),(-0.23,0,0.50),(-0.12,0,0.55),(0.12,0,0.55),(0.23,0,0.50),(0.24,0,0.30)],0.050,dk,parent=e)
    puff(star(0.20,0.092),0.06,M('#FFF7E0'),nth=110,nph=24,smooth_n=0,parent=e,loc=(0.36,-0.215,-0.26),centre=(0,0))
def bulb():
    e=empty((0,0,-0.06),(-3,8,0)); lathe(soft([(0.0,-0.36),(0.20,-0.35),(0.235,-0.24),(0.33,-0.06),(0.47,0.14),(0.52,0.33),(0.485,0.52),(0.37,0.68),(0.20,0.77),(0.0,0.80)],8),mat('#FFE69A',0.24,0.15,0.5,emit=0.16),parent=e,seg=80)
    for k in range(3): rcyl(0.205-0.016*k,0.085,M('#CDBBF2' if k%2==0 else '#B9A3EA',0.35),(0,0,-0.44-0.078*k),bev=0.036,parent=e)
    sphere(0.085,M('#B9A3EA',0.35),(0,0,-0.63),(1,1,0.7),parent=e)
    tube([(-0.12,-0.30,0.0),(-0.15,-0.40,0.26),(-0.05,-0.42,0.16),(0.0,-0.42,0.30),(0.05,-0.42,0.16),(0.15,-0.40,0.26),(0.12,-0.30,0.0)],0.022,M('#F0A93A'),parent=e)
    sphere(0.055,mat('#FFFFFF',0.3,emit=0.7),(-0.23,-0.38,0.52),(1,0.5,1.4),(0,-30,0),parent=e)
def surf():
    def bd(loc,rot,L,wd,base,cols):
        hw=lambda q:wd*math.sin(math.pi*(0.04+0.96*q)**0.80)**0.72
        P=[(hw(q)*(1 if s>0 else -1),(q-0.5)*L) for s,qs in((1,[i/28 for i in range(29)]),(-1,[i/28 for i in range(27,0,-1)])) for q in qs]
        x=empty(loc,rot); puff(P,0.075,M(base,0.3),nth=170,nph=30,plump=2.4,smooth_n=1,parent=x,centre=(0,0))
        for a0,a1,c in cols:
            qs=[i/28 for i in range(1,28)]; vs=[];fs=[]
            for q in qs: a=max(-hw(q)*0.93,min(hw(q)*0.93,a0)); b=max(-hw(q)*0.93,min(hw(q)*0.93,a1)); vs+=[(a,-0.0785,(q-0.5)*L),(b,-0.0785,(q-0.5)*L)]
            for i in range(len(qs)-1): fs.append((2*i,2*i+1,2*i+3,2*i+2))
            mesh(vs,fs,M(c,0.3),'st',False,x)
    bd((0.20,0.10,0.02),(-4,20,-6),1.62,0.30,'#7FCBD8',((-0.035,0.045,'#FFFDF8'),)); bd((-0.14,-0.12,0.02),(-4,-14,4),1.66,0.31,'#FFFBF3',((-0.20,-0.09,PINKD),(-0.055,-0.010,YELD),(0.025,0.135,'#6BBFD6')))
def globe():
    e=empty((0,0,-0.10),(-4,0,0)); rcyl(0.30,0.075,M('#E7B98A'),(0,0,-0.62),bev=0.03,parent=e); rcyl(0.055,0.16,M('#E7B98A'),(0,0,-0.57),bev=0.01,parent=e)
    gl=empty((0,0,0.0),(0,0,14),parent=e); sphere(0.44,M('#9CD2F2',0.3),parent=gl,seg=80)
    def land(lon,lat,bl):
        for (a,b,r) in bl:
            A=math.radians(lon+a); B=math.radians(lat+b); d=Vector((math.cos(B)*math.sin(A),-math.cos(B)*math.cos(A),math.sin(B))); o=sphere(1,M('#9BD79F',0.55),tuple(d*0.434),(r,r,0.045),parent=gl,seg=28); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    land(-26,12,((0,0,0.14),(16,6,0.11),(-13,11,0.10),(9,-13,0.09))); land(26,-18,((0,0,0.12),(6,-17,0.10),(-6,13,0.08))); land(-20,-40,((0,0,0.08),(15,3,0.06))); land(58,16,((0,0,0.11),(10,-11,0.09)))
    tube([(0.535*math.sin(a),0,0.535*math.cos(a)) for a in [math.radians(d) for d in range(18,184,12)]],0.030,G(),parent=e)
    cp=empty((0,-0.02,0.46),(6,-6,-28),parent=e); lathe([(0.0,-0.12),(0.265,-0.12),(0.275,-0.09),(0.265,0.09),(0.0,0.10)],M('#5A5E9A'),parent=cp); rbox((0.84,0.84,0.060),M('#6E73B8'),(0,0,0.115),(0,0,45),r=0.024,parent=cp); sphere(0.042,M(YELD),(0,0,0.155),parent=cp,seg=18)
    tube([(0,0,0.155),(0.24,-0.20,0.155),(0.42,-0.33,0.10),(0.43,-0.34,-0.12)],0.017,M(YELD),parent=cp); lathe([(0.0,-0.16),(0.038,-0.16),(0.048,-0.135),(0.025,0.0),(0.0,0.012)],M(YELD),(0.43,-0.34,-0.12),parent=cp,seg=24)
def coins():
    e=empty((0,0,-0.02),(0,0,0)); rn=random.Random(4)
    def coin(x,y,z,r=0.31): c=empty((x,y,z),(0,0,0),parent=e); rcyl(r,0.115,G(),bev=0.038,parent=c,seg=60); rcyl(r*0.76,0.012,M('#FFE7A0',0.35),(0,0,0.109),bev=0.004,parent=c,seg=60)
    for x,y,n in((-0.26,0.12,6),(0.34,0.06,4),(0.05,-0.36,2)):
        for k in range(n): coin(x+rn.uniform(-0.018,0.018),y+rn.uniform(-0.018,0.018),-0.62+k*0.118)
    f=empty((0.36,-0.02,0.22),(-12,14,-16),parent=e); place(rcyl(0.30,0.105,G(),bev=0.036,parent=f,seg=64),(0,0.05,0),(90,0,0)); place(rcyl(0.228,0.012,M('#FFE7A0',0.35),bev=0.004,parent=f,seg=60),(0,-0.050,0),(90,0,0)); puff(heart(0.135),0.035,M(PINKD),nth=90,nph=20,smooth_n=0,centre=(0,0),parent=f,loc=(0,-0.070,0.0))
ALL3={'career':career,'bulb':bulb,'surf':surf,'globe':globe,'coins':coins}
if __name__=='__main__':
    a=dict(x.split('=') for x in sys.argv[1:] if '=' in x); names=[x for x in sys.argv[1:] if '=' not in x] or list(ALL3); res=int(a.get('res',300)); spp=int(a.get('spp',64))
    for n in names:
        reset(res,res,spp); FONT.clear(); studio(0.96); ALL3[n]()
        d=Vector((0.40,-1,0.36)).normalized(); cam_ortho(d*12,(0,0,0),1.98); render(HERE+f'/out/ic_{n}.png')
