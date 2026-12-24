import sys, random; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from lib import *
import lib
args=dict(a.split('=') for a in sys.argv[1:] if '=' in a)
T=args.get('t','morning'); RES=int(args.get('res',420)); SPP=int(args.get('spp',24)); PITA=args.get('pita','1')=='1'; OUT=args.get('out',f'out/room_{T}.png')
night=T=='night'; eve=T=='evening'; late=T=='late'; dark=night or late
sc=reset(RES,RES,SPP,view=args.get('view','Khronos PBR Neutral'))
sc.cycles.max_bounces=7; sc.cycles.diffuse_bounces=4
rnd=random.Random(7)
sc.view_settings.exposure={'morning':0.36,'evening':0.22,'night':0.18,'late':0.30}[T]

# palette (the app's own pastels, a little deeper so they survive the light)
WALL='#FBD9E2'; WALL2='#FCE3DA'; FLOOR='#F3CFA9'; WOOD='#F0C79C'; WOODL='#F8DDBD'; WHITE='#FFF9F3'; PINK='#F7A9C2'; PINKD='#EE7FA5'; BLUE='#A9D2F5'; YEL='#FFDD85'; LIL='#CDBBF2'; MINT='#AEE0C6'; CREAM='#FFF1DC'
def M(c,r=0.62,**k): return mat(c,r,k.pop('sss',0.0),k.pop('coat',0.0),k.pop('sheen',0.0),**k)

# ---------- shell ----------
def plate(w,h,th,m,holes=(),bev=0.04,rad=0.10):
    """rounded plate in local x (0..w), z (0..h), thickness along y, with rounded holes [(x,z,w,h,r)]"""
    cu=bpy.data.curves.new('pl','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=th/2-bev; cu.bevel_depth=bev; cu.bevel_resolution=4
    def rect(x,z,w,h,r):
        P=[]; 
        for cx,cz,a0 in ((x+w-r,z+r,-90),(x+w-r,z+h-r,0),(x+r,z+h-r,90),(x+r,z+r,180)):
            for i in range(7): a=math.radians(a0+15*i); P.append((cx+r*math.cos(a),cz+r*math.sin(a)))
        s=cu.splines.new('POLY'); s.points.add(len(P)-1)
        for i,p in enumerate(P): s.points[i].co=(p[0],p[1],0,1)
        s.use_cyclic_u=True
    rect(bev,bev,w-2*bev,h-2*bev,rad)
    for x,z,ww,hh,r in holes: rect(x-bev,z-bev,ww+2*bev,hh+2*bev,r+bev)
    o=bpy.data.objects.new('pl',cu); sc.collection.objects.link(o); cu.materials.append(m); return o
W=4.0; H=2.75; TH=0.16
# floor slab and planks
rbox((W+TH,W+TH,0.20),M(WHITE,0.6),(-TH/2,TH/2,-0.13),r=0.07)
n=9
for i in range(n):
    y=-2+W*(i+0.5)/n; x=-2.0
    cuts=[0]+sorted(rnd.uniform(0.6,3.4) for _ in range(2))+[W]
    if cuts[2]-cuts[1]<0.6: cuts=[0,cuts[1],W]
    for a,b in zip(cuts,cuts[1:]):
        c=lib.lin(FLOOR); f=rnd.uniform(0.93,1.04); m=M(FLOOR,0.5); 
        col='#%02X%02X%02X'%tuple(min(255,int(int(FLOOR[k:k+2],16)*f)) for k in (1,3,5))
        rbox((b-a-0.012,W/n-0.012,0.06),M(col,0.5),(x+(a+b)/2,y,-0.02),r=0.012,seg=2)
# left wall (x=-2), window hole
win=(1.05,1.18,1.30,1.12)   # along y from the front edge (y=-2): start, z, w, h
wl=plate(W+TH,H,TH,M(WALL,0.8),[(win[0],win[1],win[2],win[3],0.12)]); place(wl,(-2-TH/2,-2,0),(90,0,90))
wr=plate(W+TH,H,TH,M(WALL2,0.8)); place(wr,(-2-TH,2+TH/2,0),(90,0,0))
# skirting + dado stripe
rbox((0.05,W,0.16),M(WHITE,0.6),(-1.975,0,0.09),r=0.02); rbox((W,0.05,0.16),M(WHITE,0.6),(0,1.975,0.09),r=0.02)
# wall dots (soft sticker pattern)
for i in range(7):
    for j in range(4):
        x=-1.75+i*0.58+(0.29 if j%2 else 0); z=0.55+j*0.56
        if x<1.95: place(rcyl(0.030,0.012,M('#FFF3EC',0.7),bev=0.005,seg=20),(x,1.999,z),(90,0,0))
# ---------- window ----------
wy0=-2+win[0]; wy1=wy0+win[2]; wz0=win[1]; wz1=wz0+win[3]; wyc=(wy0+wy1)/2; wzc=(wz0+wz1)/2
fr=M(WHITE,0.5)
for yy in (wy0,wy1): rbox((0.12,0.075,win[3]+0.08),fr,(-2.0,yy,wzc),r=0.025)
for zz in (wz0,wz1): rbox((0.12,win[2]+0.08,0.075),fr,(-2.0,wyc,zz),r=0.025)
rbox((0.05,0.045,win[3]),fr,(-2.02,wyc,wzc),r=0.015); rbox((0.05,win[2],0.045),fr,(-2.02,wyc,wzc),r=0.015)
rbox((0.26,win[2]+0.24,0.06),fr,(-1.93,wyc,wz0-0.05),r=0.025)
# sky card outside
SKY={'morning':('#BFE3FB','#FFF3D6'),'evening':('#F7B7C8','#FFD9A0'),'night':('#3B3F74','#7A73B4'),'late':('#3D4180','#8A78BC')}[T]
def skycard():
    m=bpy.data.materials.new('sky'); nt=m.node_tree if m.node_tree else None
    try: m.use_nodes=True
    except Exception: pass
    nt=m.node_tree; N=nt.nodes; L=nt.links; N.clear()
    out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); em.inputs[1].default_value={'morning':1.0,'evening':1.0,'night':0.75,'late':0.85}[T]
    tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); rp=N.new('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].color=lin(SKY[1]); rp.color_ramp.elements[1].color=lin(SKY[0]); rp.color_ramp.elements[0].position=0.15; rp.color_ramp.elements[1].position=0.75
    L.new(tc.outputs['Generated'],sp.inputs[0]); L.new(sp.outputs[2],rp.inputs[0]); L.new(rp.outputs[0],em.inputs[0]); L.new(em.outputs[0],out.inputs[0])
    o=mesh([(-2.62,wy0+0.42,wz0-0.66),(-2.62,wy1+0.80,wz0-0.66),(-2.62,wy1+0.80,wz1-0.28),(-2.62,wy0+0.42,wz1-0.28)],[(0,1,2,3)],m,'sky',False)
    o.visible_shadow=False; o.visible_diffuse=False; return o
sky=skycard()
E=lambda c,s: mat(c,0.6,emit=s)
def cloud(y,z,s,c='#FFFFFF',e=0.95):
    for dy,dz,r in ((0,0,0.12),(0.13,0.03,0.10),(-0.13,0.0,0.09),(0.04,0.08,0.09)):
        o=sphere(r*s,E(c,e),(-2.52,y+dy*s,z+dz*s),(0.3,1,1)); o.visible_shadow=False
if T=='morning': cloud(wyc+0.34,wzc-0.26,1.1); cloud(wyc+0.86,wzc-0.62,0.9); s=sphere(0.12,E('#FFE28A',1.2),(-2.56,wyc+0.84,wzc-0.20),(0.3,1,1)); s.visible_shadow=False
if eve: cloud(wyc+0.32,wzc-0.24,1.0,'#FFE9EA',0.95); s=sphere(0.17,E('#FFC36B',1.3),(-2.56,wyc+0.78,wzc-0.62),(0.3,1,1)); s.visible_shadow=False
if dark:
    s=sphere(0.13,E('#FFF3C4',1.4),(-2.54,wyc+0.80,wzc-0.26),(0.3,1,1)); s.visible_shadow=False
    s=sphere(0.125,E('#4A4C88',0.75),(-2.49,wyc+0.73,wzc-0.22),(0.3,1,1)); s.visible_shadow=False
    for k in range(12):
        s=sphere(0.013+0.009*rnd.random(),E('#FFFFFF',1.6),(-2.54,rnd.uniform(wy0+0.5,wy1+0.7),rnd.uniform(wz0-0.55,wz1-0.35)),(0.3,1,1),seg=12); s.visible_shadow=False
# curtains
def curtain(y0,y1,z0,z1,m,waves=4):
    vs=[];fs=[];nu=60;nv=16
    for j in range(nv+1):
        v=j/nv; z=z1+(z0-z1)*v; pinch=1-0.30*math.sin(math.pi*min(1,v*1.15))**2*(1 if v<0.87 else 1)
        for i in range(nu+1):
            u=i/nu; y=y0+(y1-y0)*(u if y1>y0 else u)*(1-(0.22*math.sin(math.pi*v*0.9)))
            x=-1.90+0.040*math.sin(u*math.pi*2*waves)*(0.6+0.4*v)
            vs.append((x,y,z))
    for j in range(nv):
        for i in range(nu): a=j*(nu+1)+i; fs.append((a,a+1,a+nu+2,a+nu+1))
    o=mesh(vs,fs,m,'cur'); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=0.025; return o
cm=M('#F9BDD0',0.75,sheen=0.4)
curtain(wy0-0.26,wy0+0.16,wz0-0.30,wz1+0.20,cm); curtain(wy1+0.26,wy1-0.16,wz0-0.30,wz1+0.20,cm)
tube([(-1.90,wy0-0.40,wz1+0.22),(-1.90,wy1+0.40,wz1+0.22)],0.022,M(WOOD,0.5),smooth=False)
for yy in (wy0-0.42,wy1+0.42): sphere(0.045,M(WOOD,0.5),(-1.90,yy,wz1+0.22))
# ---------- bed (left wall, head in the corner) ----------
bx=-1.26; by=0.93; BL=2.02; BW=1.30
rbox((BW,BL,0.20),M(WHITE,0.55),(bx,by,0.27),r=0.07)
for sx in(-1,1):
    for sy in(-1,1): rcyl(0.055,0.2,M(WOOD,0.5),(bx+sx*(BW/2-0.12),by+sy*(BL/2-0.12),0),bev=0.02,seg=24)
hb=plate(BW+0.04,0.86,0.11,M(WHITE,0.55),bev=0.04,rad=0.30); place(hb,(bx-(BW+0.04)/2,by+BL/2+0.0,0.2),(90,0,0))
rbox((BW-0.06,BL-0.06,0.20),M('#FFF6F0',0.75),(bx,by,0.44),r=0.09,seg=6)
def duvet(m,y0,y1,top,seed=3,hump=None):
    nu,nv=56,60; vs=[];fs=[]
    hw=BW/2+0.055
    for j in range(nv+1):
        v=j/nv; y=y0+(y1-y0)*v
        for i in range(nu+1):
            u=i/nu*2-1; a=abs(u); 
            # rounded drop over both long sides
            if a<0.80: x=u/0.80*(hw-0.09); z=top
            else:
                t=(a-0.80)/0.20; ang=t*math.pi/2; x=(hw-0.09+0.09*math.sin(min(1,t*2)*math.pi/2))*(1 if u>0 else -1); z=top-0.09*(1-math.cos(min(1,t*2)*math.pi/2))-max(0,t-0.5)*2*0.20
            e=min(v,1-v); z-=0.05*(1-smoothstep(0,0.07,e))
            q=0.020*abs(math.sin(u*math.pi*2.5))**0.5*abs(math.sin(v*math.pi*4))**0.5 if a<0.82 else 0
            z+=q+0.012*math.sin(3.1*u+seed)*math.sin(4.7*v*2+seed)
            if hump: z+=hump*math.exp(-((u/0.42)**2))*smoothstep(0.30,0.75,v)
            vs.append((bx+x,y,z))
    for j in range(nv):
        for i in range(nu): a=j*(nu+1)+i; fs.append((a,a+1,a+nu+2,a+nu+1))
    o=mesh(vs,fs,m,'duv'); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=0.06; md.offset=-1; return o
duvet(M('#F8B4CA',0.8,sheen=0.5),by-BL/2-0.03,by+0.36 if not night else by+0.44,0.60,hump=0.0 if not night else 0.10)
rbox((BW+0.14,0.24,0.075),M(WHITE,0.8,sheen=0.4),(bx,(by+0.36 if not night else by+0.44)+0.02,0.605),r=0.036)
SQ=[(math.copysign(abs(math.cos(a))**0.55,math.cos(a))*0.40,math.copysign(abs(math.sin(a))**0.55,math.sin(a))*0.23) for a in [2*math.pi*k/64 for k in range(64)]]
puff(SQ,0.115,M('#FFFDFB',0.8,sheen=0.4),nth=96,nph=36,plump=1.4,loc=(bx,by+0.70,0.625),rot=(-62,0,0))
if not night: puff([(x*0.55,z*0.8) for x,z in SQ],0.10,M(YEL,0.8,sheen=0.4),nth=96,nph=36,plump=1.3,loc=(bx+0.18,by+0.52,0.73),rot=(-48,0,-12))
# ---------- bedside table, clock ----------
nx=-0.36; ny=1.70
rbox((0.42,0.44,0.46),M(WHITE,0.55),(nx,ny,0.29),r=0.05); rbox((0.33,0.03,0.15),M(PINK,0.6),(nx,ny-0.225,0.37),r=0.014); sphere(0.026,M(YEL,0.4),(nx,ny-0.255,0.37))
clk=empty((nx-0.05,ny-0.06,0.66),(0,0,18)); place(rcyl(0.13,0.10,M(PINKD,0.45,coat=0.3),bev=0.03,parent=clk),(0,0.05,0),(90,0,0)); place(rcyl(0.102,0.02,M('#FFFDF8',0.5),bev=0.008,parent=clk),(0,-0.045,0),(90,0,0))
tube([(0,-0.072,0),(0.0,-0.072,0.062)],0.009,M(INKC,0.5),parent=clk,smooth=False); tube([(0,-0.072,0),(-0.055,-0.072,-0.025)],0.009,M(INKC,0.5),parent=clk,smooth=False)
for s in(-1,1): sphere(0.045,M(YEL,0.4),(s*0.085,0,0.125),(1,1,0.75),parent=clk); rcyl(0.016,0.05,M(YEL,0.4),(s*0.075,0,-0.155),bev=0.006,seg=16,parent=clk)
# ---------- desk (right wall) ----------
dx=0.86; dy=1.63; DW=1.62; DD=0.66; DH=0.86
rbox((DW,DD,0.075),M(WOODL,0.45),(dx,dy,DH),r=0.03)
for sx in(-1,1):
    for yy in(-1,1): rcyl(0.036,DH-0.03,M(WHITE,0.55),(dx+sx*(DW/2-0.09),dy+yy*(DD/2-0.08),0),bev=0.01,seg=24)
rbox((0.42,DD-0.10,0.44),M(WHITE,0.55),(dx+DW/2-0.27,dy,DH-0.26),r=0.04)
for k,c in enumerate((BLUE,YEL)):
    rbox((0.35,0.03,0.17),M(c,0.6),(dx+DW/2-0.27,dy-DD/2+0.045,DH-0.16-0.20*k),r=0.014); sphere(0.022,M(WHITE,0.4),(dx+DW/2-0.27,dy-DD/2+0.02,DH-0.16-0.20*k))
top=DH+0.0375
# laptop
lp=empty((dx-0.18,dy-0.04,top),(0,0,8)); rbox((0.50,0.34,0.024),M('#F1E6F2',0.4,coat=0.2),(0,0,0.014),r=0.01,parent=lp); rbox((0.42,0.16,0.006),M('#D9C8E0',0.5),(0,0.05,0.028),r=0.003,parent=lp)
if not night:
    sl=empty((0,0.17,0.026),(-14,0,0),parent=lp); rbox((0.50,0.022,0.34),M('#F1E6F2',0.4,coat=0.2),(0,0,0.17),r=0.01,parent=sl)
    rbox((0.455,0.006,0.29),E('#FFF4EC',0.9),(0,-0.013,0.172),r=0.003,parent=sl)
    for k,(c,w,z) in enumerate(((PINK,0.38,0.27),(BLUE,0.17,0.17),(YEL,0.17,0.17),(MINT,0.38,0.08))): rbox((w,0.004,0.06),E(c,0.9),((-0.105 if k==1 else 0.105 if k==2 else 0),-0.018,z),r=0.002,parent=sl)
else: rbox((0.50,0.34,0.02),M('#F1E6F2',0.4,coat=0.2),(0,0,0.040),r=0.01,parent=lp)
# lamp
la=empty((dx+0.52,dy+0.12,top),(0,0,-28)); rcyl(0.105,0.032,M(PINKD,0.45,coat=0.3),bev=0.012,parent=la)
tube([(0,0,0.03),(0.02,0,0.20),(-0.03,0,0.40),(-0.15,0,0.50)],0.016,M(PINKD,0.45,coat=0.3),parent=la)
lathe([(0.035,0.17),(0.055,0.165),(0.15,0.0),(0.142,0.0),(0.048,0.155),(0.0,0.155)],M(PINK,0.5,coat=0.2),(-0.21,0,0.38),(0,28,0),parent=la)
sphere(0.055,E('#FFE9B0',9.0 if dark else 2.2 if eve else 1.0),(-0.19,0,0.42),parent=la)
# books, mug, pencils
z=top
for k,(c,w,d,h) in enumerate(((LIL,0.32,0.22,0.055),(MINT,0.29,0.21,0.045),(PINK,0.30,0.20,0.06))):
    rbox((w,d,h),M(c,0.55),(dx-0.60,dy+0.08,z+h/2),(0,0,(-8,6,-3)[k]),r=0.014); rbox((w-0.02,d-0.012,h-0.022),M('#FFFBF2',0.7),(dx-0.595,dy+0.072,z+h/2),(0,0,(-8,6,-3)[k]),r=0.006); z+=h
rcyl(0.058,0.11,M(BLUE,0.45,coat=0.3),(dx+0.20,dy-0.16,top),bev=0.015); rcyl(0.047,0.01,M('#B77D5B',0.4),(dx+0.20,dy-0.16,top+0.105),bev=0.003); 
place(tube([(0,0,0.03),(0.045,0,0.035),(0.05,0,0.075),(0,0,0.085)],0.011,M(BLUE,0.45,coat=0.3)),(dx+0.255,dy-0.165,top))
rcyl(0.055,0.12,M(YEL,0.5),(dx+0.28,dy+0.18,top),bev=0.012)
for k,c in enumerate((PINKD,BLUE,MINT)): place(rcyl(0.012,0.17,M(c,0.5),bev=0.004,seg=12),(dx+0.28+(k-1)*0.022,dy+0.18,top+0.06),(rnd.uniform(-10,10),(k-1)*11,0))
# stool
sx,sy=dx-0.18,dy-0.68
rcyl(0.235,0.10,M(PINK,0.75,sheen=0.4),(sx,sy,0.42),bev=0.045); rcyl(0.21,0.05,M(WHITE,0.55),(sx,sy,0.38),bev=0.015)
for a in(45,135,225,315): place(rcyl(0.026,0.40,M(WOOD,0.5),bev=0.008,seg=16),(sx+0.15*math.cos(math.radians(a)),sy+0.15*math.sin(math.radians(a)),0),(-5*math.sin(math.radians(a)),5*math.cos(math.radians(a)),0))
# ---------- shelf with trophies ----------
shx=0.98; shz=1.80
rbox((1.30,0.28,0.055),M(WOODL,0.45),(shx,1.85,shz),r=0.022)
for s in(-1,1): rbox((0.045,0.20,0.13),M(WHITE,0.55),(shx+s*0.48,1.88,shz-0.08),r=0.016)
def trophy(loc,s,c='#FFD871',base=PINKD):
    e=empty(loc,(0,0,0),s); g=mat(c,0.28,0,0.4,metal=0.25)
    rbox((0.17,0.14,0.07),M(base,0.5),(0,0,0.035),r=0.015,parent=e)
    lathe([(0.055,0.07),(0.05,0.085),(0.018,0.11),(0.016,0.15),(0.03,0.165),(0.075,0.20),(0.098,0.26),(0.104,0.335),(0.108,0.345),(0.098,0.345),(0.085,0.27),(0.0,0.22)],g,parent=e)
    for q in(-1,1): tube([(q*0.092,0,0.315),(q*0.155,0,0.31),(q*0.150,0,0.245),(q*0.078,0,0.215)],0.0125,g,parent=e)
    S5=[((0.045 if k%2==0 else 0.020)*math.cos(math.pi/2+k*math.pi/5),(0.045 if k%2==0 else 0.020)*math.sin(math.pi/2+k*math.pi/5)) for k in range(10)]
    puff(S5,0.014,M('#FFF7E0',0.4),nth=80,nph=16,smooth_n=0,parent=e,loc=(0,-0.102,0.275)); return e
trophy((shx-0.38,1.84,shz+0.027),1.0); trophy((shx-0.02,1.84,shz+0.027),1.22); trophy((shx+0.34,1.84,shz+0.027),0.92,'#F3C9A0',BLUE)
# ---------- calendar ----------
cx=-0.42; cz=1.72
rbox((0.56,0.03,0.62),M('#FFFDF8',0.6),(cx,1.975,cz),r=0.014); rbox((0.56,0.036,0.13),M(PINKD,0.55),(cx,1.972,cz+0.245),r=0.014)
for k in(-0.15,0.15): place(rcyl(0.018,0.10,M(WHITE,0.4),bev=0.008,seg=16),(cx+k,1.945,cz+0.27))
for r_ in range(4):
    for c_ in range(6):
        hot=(r_,c_)==(1,3); rbox((0.052,0.014,0.052),M(PINKD if hot else [BLUE,'#F3E3E6','#F3E3E6',YEL,'#F3E3E6'][(r_*6+c_*5)%5],0.6),(cx-0.205+c_*0.082,1.956,cz+0.10-r_*0.092),r=0.008,seg=2)
# ---------- bookcase (left wall, front) with piggy bank and plant ----------
kx=-1.74; ky=-1.30; KW=1.22; KD=0.42; KH=0.80
rbox((KD,KW,0.05),M(WHITE,0.55),(kx,ky,KH),r=0.02); rbox((KD,KW,0.05),M(WHITE,0.55),(kx,ky,0.08),r=0.02); rbox((KD-0.03,KW-0.04,0.035),M(WHITE,0.55),(kx,ky,0.44),r=0.012)
for s in(-1,1): rbox((KD,0.05,KH),M(WHITE,0.55),(kx,ky+s*(KW/2-0.025),KH/2+0.03),r=0.02)
rbox((0.02,KW-0.06,KH-0.06),M('#FBE4EA',0.7),(kx-KD/2+0.02,ky,KH/2+0.03),r=0.005)
for lev in (0.105,0.46):
    y=ky-KW/2+0.07; hmax=0.29
    while y<ky+KW/2-0.10:
        w=rnd.uniform(0.045,0.085); h=rnd.uniform(0.20,hmax); c=rnd.choice([PINK,BLUE,YEL,LIL,MINT,'#F9C7B0',PINKD])
        if rnd.random()<0.10: y+=0.05; continue
        lean=rnd.choice([0,0,0,0,7]); rbox((0.25,w,h),M(c,0.55),(kx+0.04,y+w/2,lev+h/2),(lean,0,0),r=0.010,seg=2); rbox((0.012,w*0.7,0.020),M('#FFF8EA',0.5),(kx+0.166,y+w/2,lev+h*0.72),(lean,0,0),r=0.003,seg=2)
        y+=w+0.006+(0.03 if lean else 0)
# piggy bank
pg=empty((kx+0.02,ky-0.26,KH+0.025),(0,0,-38),1.0); pm=M('#F9A8C1',0.35,sss=0.2,coat=0.5)
sphere(0.165,pm,(0,0,0.195),(1.12,0.95,0.92),parent=pg)
place(rcyl(0.062,0.06,M('#F48FB0',0.4,coat=0.4),bev=0.02,parent=pg),(0.150,0,0.19),(0,90,0))
for s in(-1,1): sphere(0.012,M('#B9486F',0.5),(0.212,s*0.020,0.193),parent=pg); sphere(0.0165,M(INKC,0.25),(0.140,s*0.078,0.245),parent=pg); puff([(-0.05,0),(0.05,0),(0.012,0.085),(-0.012,0.085)],0.020,pm,nth=60,nph=16,parent=pg,loc=(0.075,s*0.080,0.315),rot=(s*-18,14,90))
for a,b_ in((0.085,0.075),(0.085,-0.075),(-0.085,0.075),(-0.085,-0.075)): rcyl(0.036,0.09,pm,(a,b_,0.0),bev=0.012,seg=20,parent=pg)
rbox((0.085,0.014,0.02),M('#B9486F',0.6),(0.0,0,0.345),r=0.005,parent=pg); place(rcyl(0.052,0.016,mat('#FFD262',0.25,0,0.3,metal=0.5),bev=0.005,seg=28,parent=pg),(0.0,0.008,0.392),(90,0,0))
# plant
pl=empty((kx+0.0,ky+0.32,KH+0.025)); lathe([(0.085,0),(0.095,0.01),(0.118,0.15),(0.125,0.155),(0.125,0.175),(0.108,0.175),(0.10,0.15),(0,0.15)],M(YEL,0.55),parent=pl)
for k in range(9):
    a=k*40+rnd.uniform(-8,8); t=rnd.uniform(22,48) if k<6 else rnd.uniform(4,14); L=rnd.uniform(0.22,0.30)
    lf=[(math.sin(math.pi*q)*0.055*(1 if s>0 else -1),q*L) for s,qs in((1,[i/10 for i in range(11)]),(-1,[i/10 for i in range(9,0,-1)])) for q in qs]
    e=empty((0,0,0.15),(0,0,a),parent=pl); puff(lf,0.016,M(rnd.choice(['#8FD3AF','#7CC79F','#A6DFBF']),0.55),nth=60,nph=14,smooth_n=0,parent=e,loc=(0,0,0),rot=(t,0,0))
# ---------- rug ----------
rx,ry=0.42,-0.56
sca=[((1.02+0.045*abs(math.cos(8*a)))*math.cos(a),(1.02+0.045*abs(math.cos(8*a)))*math.sin(a)) for a in [2*math.pi*k/160 for k in range(160)]]
def flat(pts,h,m,z): 
    o=puff(pts,h,m,nth=160,nph=20,plump=6,smooth_n=0,loc=(rx,ry,z),rot=(90,0,0)); return o
flat(sca,0.035,M('#F9BDD0',0.9,sheen=0.5),0.02); flat([(x*0.80,y*0.80) for x,y in sca],0.030,M('#FFF4EA',0.9,sheen=0.5),0.034); flat([(x*0.56,y*0.56) for x,y in sca],0.030,M('#FBD0DD',0.9,sheen=0.5),0.044)
# ---------- chess table ----------
qx,qy=1.52,0.10
rcyl(0.33,0.05,M(WOODL,0.45),(qx,qy,0.36),bev=0.02); rcyl(0.05,0.34,M(WHITE,0.55),(qx,qy,0.03),bev=0.01); rcyl(0.19,0.035,M(WHITE,0.55),(qx,qy,0.0),bev=0.012)
cb=empty((qx,qy,0.41),(0,0,14)); rbox((0.42,0.42,0.03),M(PINKD,0.5),(0,0,0.015),r=0.01,parent=cb)
for i in range(6):
    for j in range(6): rbox((0.0625,0.0625,0.008),M('#FFF6EC' if (i+j)%2 else '#F6B3C8',0.5),(-0.1575+i*0.063,-0.1575+j*0.063,0.033),r=0.001,seg=1,parent=cb)
def pawn(x,y,c,king=False):
    p=[(0.024,0),(0.026,0.008),(0.018,0.018),(0.010,0.03),(0.009,0.05),(0.014,0.054),(0.0,0.056)]; s=1.35 if king else 1.0
    lathe([(r*s,z*s) for r,z in p],M(c,0.4,coat=0.3),(x,y,0.037),seg=24,parent=cb); sphere(0.0175*s,M(c,0.4,coat=0.3),(x,y,0.037+0.066*s),parent=cb,seg=24)
    if king: sphere(0.010,M(YEL,0.4),(x,y,0.037+0.10*s),parent=cb,seg=16)
for i,j,c,k in((0,0,'#FFFDF8',1),(1,1,'#FFFDF8',0),(3,1,'#FFFDF8',0),(4,2,'#FFFDF8',0),(5,5,PINKD,1),(4,4,PINKD,0),(2,4,PINKD,0),(1,3,PINKD,0)): pawn(-0.1575+i*0.063,-0.1575+j*0.063,c,bool(k))
# ---------- surfboard ----------
SB=[(0.215*math.sin(math.pi*(0.04+0.96*q)**0.80)**0.72*(1 if s>0 else -1),q*1.86) for s,qs in((1,[i/28 for i in range(29)]),(-1,[i/28 for i in range(27,0,-1)])) for q in qs]
sb=empty((1.80,1.70,0.03),(-7,0,24)); puff(SB,0.036,M('#FFFBF3',0.28,coat=0.6),nth=160,nph=28,plump=2.4,smooth_n=1,parent=sb,centre=(0,0.93))
def stripe(x0,x1,c):
    P=[]; qs=[i/28 for i in range(1,28)]
    hw=lambda q:0.215*math.sin(math.pi*(0.04+0.96*q)**0.80)**0.72
    L=[(max(-hw(q)*0.93,min(hw(q)*0.93,x0)),q*1.86) for q in qs]; R_=[(max(-hw(q)*0.93,min(hw(q)*0.93,x1)),q*1.86) for q in qs]
    vs=[];fs=[]
    for a,b_ in zip(L,R_): vs+= [(a[0],-0.0385,a[1]),(b_[0],-0.0385,b_[1])]
    for i in range(len(qs)-1): fs.append((2*i,2*i+1,2*i+3,2*i+2))
    mesh(vs,fs,M(c,0.3,coat=0.6),'st',False,sb)
stripe(-0.125,-0.055,PINKD); stripe(-0.035,-0.005,YEL); stripe(0.015,0.085,BLUE)
# ---------- fairy lights ----------
def garland(p0,p1,n,sag):
    P=[]
    for i in range(n*4+1):
        t=i/(n*4); s=abs(math.sin(math.pi*t*3)); P.append(tuple(a+(b_-a)*t for a,b_ in zip(p0,p1))[:2]+(p0[2]+(p1[2]-p0[2])*t-sag*s,))
    tube(P,0.007,M('#E9B7C6',0.6),smooth=False,res=2)
    for i in range(1,n*4,2):
        p=P[i]; c=['#FFE3A0','#FFC4D6','#CFE7FF','#FFE3A0'][i//2%4]; o=sphere(0.030,E(c,5.5 if dark else 1.9 if eve else 0.75),(p[0],p[1],p[2]-0.035),(1,1,1.25),seg=20); o.visible_shadow=False
garland((-1.96,-1.85,2.56),(-1.96,1.94,2.56),5,0.13); garland((-1.94,1.96,2.56),(1.90,1.96,2.56),5,0.13)
# ---------- Pita ----------
cam_dir=Vector((1,-1,0.80)).normalized(); az=45
if PITA:
    if night:
        e=empty((bx,by+0.60,0.86),(0,0,0),1.0); 
        # she lies on her back on the pillow, face to the ceiling and a little to us
        p,b=pita('sleep',(0,-0.10,-0.15),(-44,0,34),0.38,parent=e,col='#FCCBDA')
    else:
        mood='happy'; s=0.50
        p,b=pita(mood,(rx-0.02,ry+0.02,0.06+s*0.99),(-12,0,az),s,look=(0,0.02),col='#FFE3A0')
# ---------- light ----------
if T=='morning':
    world('#FFF3EE',0.60); sun((1.0,-0.22,-0.80),3.6,'#FFE0AA',3)
    area((3.4,-4.4,5.0),(0,0,0.6),3.6,285,'#FFF8F3'); area((-0.8,-3.8,4.6),(0,0,0.5),3.0,48,'#FFE3EC')
elif eve:
    world('#FFD3C8',0.42); sun((1.0,-0.10,-0.42),4.2,'#FFA766',4)
    area((3.4,-4.4,4.6),(0,0,0.6),4.2,190,'#FFD9C4'); area((-0.8,-3.8,4.6),(0,0,0.5),3.0,70,'#F5B8D6'); point((dx+0.36,dy-0.05,top+0.34),7,'#FFD08A',0.06)
elif late:
    world('#B9A6D8',0.30); sun((1.0,-0.45,-0.75),0.45,'#A9B8FF',4)
    area((3.4,-4.4,4.8),(0,0,0.6),4.2,128,'#FFCFC2'); area((-0.8,-3.8,4.6),(0,0,0.5),3.0,42,'#E3B4EA')
    point((dx+0.36,dy-0.08,top+0.30),17,'#FFC46B',0.07)
    for i in range(5): point((-1.80,-1.5+i*0.75,2.40),1.7,'#FFCF94',0.05); point((-1.5+i*0.75,1.80,2.40),1.7,'#FFCF94',0.05)
else:
    world('#5B62B8',0.26); sun((1.0,-0.45,-0.75),0.75,'#A9B8FF',4)
    area((3.4,-4.4,4.8),(0,0,0.6),4.2,62,'#8E97EE'); area((-0.8,-3.8,4.6),(0,0,0.5),3.0,16,'#C9A3EA')
    point((dx+0.36,dy-0.08,top+0.30),20,'#FFC46B',0.07)
    for i in range(5): point((-1.80,-1.5+i*0.75,2.40),1.3,'#FFCF94',0.05); point((-1.5+i*0.75,1.80,2.40),1.3,'#FFCF94',0.05)
# ---------- camera ----------
tgt=Vector((-0.02,0.02,1.10)); cam_ortho(tgt+cam_dir*20,tgt,float(args.get('scale',6.35)))
render(HERE+'/'+OUT)
