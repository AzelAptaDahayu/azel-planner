"""The big Lomba office, seen from the front. The app stacks these strips into one square room of any height:
   kind=top (wall, two floor boards and the first row of desks: 9 boards)  kind=floor (9 boards, for one more row of desks)
   kind=team (10 boards, pink rug)  kind=lounge (11 boards: sofas, coffee, cabinets)
   All but the top have one extra board above, which prep_office.py fades out: the strips overlap there, so no line shows where they meet.
   t=day|eve   off=<office> adds its own things on the wall (top only)   mask=1 colour mask for prep_office.py
The room is 10.5 wide. On a phone the app shows only the left 3.15 and the right 3.15, so everything repeats after 4.2 and nothing crosses x = -2.1 or x = 2.1.
Walls and accents are rendered in neutral colours and painted per office in prep_office.py."""
from office_lib import *
args=dict(a.split('=') for a in sys.argv[1:] if '=' in a)
KIND=args.get('kind','top'); T=args.get('t','day'); OFF=args.get('off',''); MASK=args.get('mask','0')=='1'
SPP=int(args.get('spp',24)); K=float(args.get('k',1.2)); OUT=args.get('out',f'out/of_{KIND}_{T}'); BORDER=args.get('border','')
EVE=T=='eve'; W=10.5; h=W/2; PL=0.44; BOARDS={'top':11,'floor':9,'team':10,'lounge':11}[KIND]; WALL=335; UP=WALL if KIND=='top' else 35; HPX=35*BOARDS+UP; H=WALL/(PPU*CC)
sc=reset(int(round(W*PPU*K)),int(round(HPX*K)),SPP,view='Khronos PBR Neutral'); sc.cycles.max_bounces=7; sc.cycles.diffuse_bounces=4
rnd=random.Random({'top':11,'floor':12,'team':13,'lounge':14}[KIND])
W2='#F3E9E4'; AC='#D6CBCC'; AC2='#EFE6E5'      # colour groups: wall, accent, light accent
FLOOR='#F3CFA9'
E=lambda c,s: mat(c,0.6,emit=s)
def board(x,z,w,hh,th,m,r=0.03,d=0.0,parent=None): return rbox((w,th,hh),m,(x,-d-th/2,z),r=min(r,th*0.45),parent=parent)       # flat thing on the wall (wall face = y 0)

# ---------- floor: boards along the room, the same pattern again after 4.2 ----------
P=4.2; rows=range(0 if KIND=='top' else -5,BOARDS+5)
for r in rows:
    c=sorted(rnd.uniform(0.15,P-0.15) for _ in range(2)); 
    if c[1]-c[0]<0.9: c=[c[0]] 
    tint=[rnd.uniform(0.968,1.022) for _ in c]; cuts=[(q+P*k,tint[i]) for k in range(-3,3) for i,q in enumerate(c)]; cuts.sort()
    for (a,f),(b,_) in zip(cuts,cuts[1:]):
        if b<-h-0.6 or a>h+0.6: continue
        col='#%02X%02X%02X'%tuple(min(255,int(int(FLOOR[k:k+2],16)*f)) for k in (1,3,5)); rbox((b-a-0.009,PL-0.010,0.06),M(col,0.5),((a+b)/2,-PL*(r+0.5),-0.03),r=0.010,seg=2)
rbox((W+3,(len(rows)+2)*PL,0.05),M('#E9BC90',0.7),(0,-PL*(rows[0]+len(rows)/2),-0.036),r=0.01)
for s in(-1,1): rbox((0.10,14,0.95),M(WHITE,0.7),(s*(h+0.05),-3,0.475),r=0.01,seg=1)       # low side walls: only for the soft shade at the edge

# ---------- helpers ----------
def books(x0,x1,y,z,hmax=0.27,dens=0.93,seed=1,d=0.22):
    rn=random.Random(seed); p=x0
    while p<x1-0.05:
        w=min(rn.uniform(0.055,0.095),x1-p); hh=rn.uniform(0.66,1.0)*hmax; c=rn.choice([PINK,BLUE,YEL,LIL,MINT,'#F9C7B0',PINKD])
        if rn.random()>dens: p+=0.08; continue
        rbox((w,d,hh),M(c,0.55),(p+w/2,y,z+hh/2),r=0.012,seg=2); rbox((w*0.66,0.010,0.022),M('#FFF8EA',0.5),(p+w/2,y-d/2-0.001,z+hh*0.74),r=0.003,seg=2); p+=w+0.006
def plant(x,y,z=0,s=1.0,pot='#FFFDF8',n=11,seed=2):
    rn=random.Random(seed); pl=empty((x,y,z),(0,0,0),s)
    lathe([(0.13,0),(0.15,0.015),(0.185,0.26),(0.20,0.27),(0.20,0.31),(0.17,0.31),(0.16,0.27),(0,0.27)],M(pot,0.55),parent=pl); rcyl(0.158,0.02,M('#B98A6A',0.9),(0,0,0.26),bev=0.004,parent=pl)
    for k in range(n):
        a=k*137.5; t=rn.uniform(18,50) if k<n*0.65 else rn.uniform(3,14); Lf=rn.uniform(0.42,0.62)
        lf=[(math.sin(math.pi*q**0.85)*0.105*(1 if s_>0 else -1),q*Lf) for s_,qs in((1,[i/10 for i in range(11)]),(-1,[i/10 for i in range(9,0,-1)])) for q in qs]
        e=empty((0,0,0.27),(0,0,a),parent=pl); puff(lf,0.022,M(rn.choice(['#8FD3AF','#7CC79F','#A6DFBF']),0.5,coat=0.1),nth=60,nph=14,smooth_n=0,parent=e,rot=(t,0,0))
    return pl
def star(R,r): return [((R if k%2==0 else r)*math.cos(math.pi/2+k*math.pi/5),(R if k%2==0 else r)*math.sin(math.pi/2+k*math.pi/5)) for k in range(10)]
GOLD=lambda: mat('#FFD364',0.26,0,0.4,metal=0.28)
def cup(loc,s,rot=0,base=PINKD,parent=None):
    e=empty(loc,(0,0,rot),s,parent); g=GOLD(); rbox((0.17,0.14,0.07),M(base,0.5),(0,0,0.035),r=0.015,parent=e)
    lathe([(0.055,0.07),(0.05,0.085),(0.018,0.11),(0.016,0.15),(0.03,0.165),(0.075,0.20),(0.098,0.26),(0.104,0.335),(0.108,0.345),(0.098,0.345),(0.085,0.27),(0.0,0.22)],g,parent=e)
    for q in(-1,1): tube([(q*0.092,0,0.315),(q*0.155,0,0.31),(q*0.150,0,0.245),(q*0.078,0,0.215)],0.0125,g,parent=e)
    puff(star(0.045,0.020),0.014,M('#FFF7E0',0.4),nth=80,nph=16,smooth_n=0,parent=e,loc=(0,-0.102,0.275)); return e
def ring(c,r,t,m,rot=(90,0,0),parent=None): return place(tube([(r*math.cos(a),r*math.sin(a),0) for a in [2*math.pi*k/40 for k in range(40)]],t,m,cyclic=True,parent=parent),c,rot)
def rugrect(x,y,w,d,r,wav,k,m,z,hh):
    """soft rug with rounded corners and a scalloped edge"""
    P_=[]
    for cx,cy,a0 in ((x+w/2-r,y-d/2+r,-90),(x+w/2-r,y+d/2-r,0),(x-w/2+r,y+d/2-r,90),(x-w/2+r,y-d/2+r,180)):
        for i in range(25): a=math.radians(a0+90*i/24); P_.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    # even steps along the edge, then little waves
    L=[0]; Q=P_+[P_[0]]
    for a,b in zip(Q,Q[1:]): L.append(L[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
    n=max(1,round(L[-1]/k)); N=n*12; out=[]; j=0
    for i in range(N):
        s=L[-1]*i/N
        while L[j+1]<s: j+=1
        t=(s-L[j])/max(1e-9,L[j+1]-L[j]); ax,ay=Q[j]; bx,by=Q[j+1]; px_,py_=ax+(bx-ax)*t,ay+(by-ay)*t; tx,ty=bx-ax,by-ay; l=math.hypot(tx,ty) or 1; o=wav*abs(math.sin(math.pi*i/12)); out.append((px_+ty/l*o,py_-tx/l*o))
    me=mesh([(a,b,0) for a,b in out],[tuple(range(len(out)))],m,'rug',False); md=me.modifiers.new('s','SOLIDIFY'); md.thickness=hh; md.offset=1; b_=me.modifiers.new('b','BEVEL'); b_.width=hh*0.45; b_.segments=3; me.location=(0,0,z); return me

if KIND=='top':
    # ---------- wall ----------
    rbox((W+0.6,0.30,H+0.6),M(W2,0.8),(0,0.15,(H+0.6)/2-0.02),r=0.01,seg=1) if False else None
    WINS=[(-4.22,1.50,0.96,1.16),(-0.62,1.96,0.96,1.16)]            # centre x, width, z, height
    cu=bpy.data.curves.new('wall','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=0.07; cu.bevel_depth=0.0
    def rect(x0,x1,z0,z1,r=0.0):
        P_=[]
        for cx,cz,a0 in ((x1-r,z0+r,-90),(x1-r,z1-r,0),(x0+r,z1-r,90),(x0+r,z0+r,180)):
            for i in range(7 if r else 1): a=math.radians(a0+15*i); P_.append((cx+r*math.cos(a),cz+r*math.sin(a)))
        s=cu.splines.new('POLY'); s.points.add(len(P_)-1)
        for i,p in enumerate(P_): s.points[i].co=(p[0],p[1],0,1)
        s.use_cyclic_u=True
    rect(-h-1,h+1,-0.05,H+0.5)
    for x,w,z,hh in WINS: rect(x-w/2,x+w/2,z,z+hh,0.10)
    o=bpy.data.objects.new('wall',cu); sc.collection.objects.link(o); cu.materials.append(M(W2,0.8)); place(o,(0,0.07,0),(90,0,0))
    rbox((W+2,0.05,0.15),M(WHITE,0.6),(0,-0.025,0.085),r=0.018)
    for j in range(5):
        for i in range(-10,11):
            x=i*0.6+(0.3 if j%2 else 0); z=0.42+j*0.50
            if not any(abs(x-a)<w/2+0.1 and b-0.12<z<b+c+0.1 for a,w,b,c in WINS): place(rcyl(0.026,0.010,M('#FFF7F1',0.7),bev=0.004,seg=20),(x,-0.0005,z),(90,0,0))
    # ---------- windows with a little town ----------
    fr=M(WHITE,0.5); cm=M(AC,0.75,sheen=0.4)
    def hidden(o): o.visible_shadow=False; o.visible_diffuse=False; o.visible_glossy=False; return o
    def sky(x0,x1,z0,z1,y):
        m=bpy.data.materials.new('sky')
        try: m.use_nodes=True
        except Exception: pass
        nt=m.node_tree; N=nt.nodes; L=nt.links; N.clear(); top_,bot=(('#BFE3FB','#FFF3D6') if not EVE else ('#3D4180','#9A7FC0'))
        out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); em.name='EM'; em.inputs[1].default_value=1.0 if not EVE else 0.85
        tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); rp=N.new('ShaderNodeValToRGB')
        rp.color_ramp.elements[0].color=lin(bot); rp.color_ramp.elements[1].color=lin(top_); rp.color_ramp.elements[0].position=0.15; rp.color_ramp.elements[1].position=0.85
        L.new(tc.outputs['Generated'],sp.inputs[0]); L.new(sp.outputs[2],rp.inputs[0]); L.new(rp.outputs[0],em.inputs[0]); L.new(em.outputs[0],out.inputs[0])
        return hidden(mesh([(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],[(0,1,2,3)],m,'sky',False))
    for wi,(x,w,z,hh) in enumerate(WINS):
        dz=-0.44*SS/CC-0.09; sky(x-w/2-0.05,x+w/2+0.05,z+dz-0.10,z+hh+dz+0.16,0.60); rn=random.Random(5+wi)
        q=x-w/2-0.05; b0=z+dz-0.10
        while q<x+w/2:
            bw=rn.uniform(0.20,0.30); bh=rn.uniform(0.26,0.66); c=rn.choice(('#DCCDEB','#E7DAF2','#D3E3F5') if not EVE else ('#4B4384','#564C93','#433C78')); hidden(rbox((bw,0.04,bh),E(c,0.95 if not EVE else 0.8),(q+bw/2,0.55,b0+bh/2),r=0.016))
            for a in range(2):
                for b in range(int(bh/0.12)):
                    if rn.random()<(0.6 if EVE else 1) and b0+0.07+0.12*b<b0+bh-0.05: hidden(rbox((0.048,0.02,0.048),E('#FFE39A' if EVE else '#FFFFFF',1.5 if EVE else 0.95),(q+bw/2+(a-0.5)*bw*0.44,0.522,b0+0.09+0.12*b),r=0.008,seg=1))
            q+=bw+0.015
        if not EVE:
            for dx,dz_,s in ((-w*0.20,hh*0.70,0.9),(w*0.24,hh*0.80,0.75)):
                for a,b,r in ((0,0,0.10),(0.11,0.02,0.082),(-0.11,0,0.075),(0.03,0.06,0.078)): hidden(sphere(r*s,E('#FFFFFF',0.97),(x+dx+a*s,0.56,z+dz+dz_+b*s),(1,0.2,1),seg=24))
        else:
            hidden(sphere(0.10,E('#FFF3C4',1.4),(x+w*0.27,0.56,z+dz+hh*0.80),(1,0.2,1)))
            for k in range(12): hidden(sphere(0.010+0.007*rn.random(),E('#FFFFFF',1.6),(rn.uniform(x-w/2,x+w/2),0.56,z+dz+hh*rn.uniform(0.62,1.02)),(1,0.3,1),seg=12))
        for s in(-1,1): rbox((0.075,0.12,hh+0.08),fr,(x+s*w/2,0,z+hh/2),r=0.025)
        for zz in(z,z+hh): rbox((w+0.075,0.12,0.075),fr,(x,0,zz),r=0.025)
        for k in range(1,3 if w>1.7 else 2): rbox((0.045,0.05,hh),fr,(x-w/2+w*k/(3 if w>1.7 else 2),0.03,z+hh/2),r=0.014)
        rbox((w,0.05,0.045),fr,(x,0.03,z+hh*0.52),r=0.014); rbox((w+0.26,0.22,0.055),fr,(x,-0.06,z-0.05),r=0.022)
        for s in(-1,1):
            vs=[];fs=[];nu=56;nv=16; cx=x+s*(w/2+0.03); wd=0.40
            for j in range(nv+1):
                v=j/nv; zz=z+hh+0.16+(z-0.30-(z+hh+0.16))*v
                for i in range(nu+1): u=i/nu; vs.append((cx+(u-0.5)*wd*(1-0.24*math.sin(math.pi*v*0.92)),-0.10-0.034*math.sin(u*math.pi*2*3.5)*(0.6+0.4*v),zz))
            for j in range(nv):
                for i in range(nu): a=j*(nu+1)+i; fs.append((a,a+1,a+nu+2,a+nu+1))
            o=mesh(vs,fs,cm,'cur'); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=0.022
        tube([(x-w/2-0.26,-0.10,z+hh+0.175),(x+w/2+0.26,-0.10,z+hh+0.175)],0.020,M(WOOD,0.5),smooth=False)
        for s in(-1,1): sphere(0.040,M(WOOD,0.5),(x+s*(w/2+0.27),-0.10,z+hh+0.175))
    # little lights along the top
    n=int(W/0.7)+2; pts=[]
    for i in range(-n*4,n*4+1): u=i/8*0.7; pts.append((u,-0.045,H-0.055-0.085*abs(math.sin(math.pi*u/0.7))))
    tube(pts,0.0065,M('#E9B7C6',0.6),smooth=False,res=2)
    for i in range(-n,n+1):
        u=(i+0.5)*0.35; c=['#FFE3A0','#FFC4D6','#CFE7FF'][i%3]; zz=H-0.055-0.085*abs(math.sin(math.pi*u/0.7)); o=sphere(0.027,E(c,5.0 if EVE else 0.75),(u,-0.05,zz-0.030),(1,1,1.25),seg=20); o.visible_shadow=False
        if EVE and i%2==0 and abs(u)<h+0.3: point((u,-0.16,zz-0.06),0.85,'#FFCF94',0.05)
    # low chest with plants under the left window
    rbox((1.24,0.30,0.42),M(WHITE,0.55),(-4.22,-0.20,0.23),r=0.03); rbox((1.32,0.34,0.045),M(WOODL,0.5),(-4.22,-0.20,0.455),r=0.018)
    for s in(-1,1): rbox((0.56,0.02,0.32),M(AC2,0.6),(-4.22+s*0.30,-0.355,0.235),r=0.010); sphere(0.020,M(WOOD,0.4),(-4.22+s*0.07,-0.375,0.27),seg=18)
    plant(-4.62,-0.20,0.475,0.62,pot=PINK,seed=3); plant(-3.88,-0.20,0.475,0.50,pot='#FFE3A0',seed=9,n=9)
    # bookcase and clock
    X,BW,BH,BD=-2.83,0.96,1.60,0.30
    for s in(-1,1): rbox((0.05,BD,BH),M(WOOD,0.5),(X+s*(BW/2-0.025),-BD/2,BH/2),r=0.018)
    rbox((BW,0.02,BH),M('#E3B384',0.6),(X,-0.012,BH/2),r=0.004)
    for z in(0.06,0.56,1.06,BH-0.02): rbox((BW-0.04 if z<BH-0.1 else BW+0.05,BD+(0.02 if z>BH-0.1 else 0),0.05),M(WOOD if z<BH-0.1 else WOODL,0.5),(X,-BD/2,z),r=0.016)
    books(X-0.41,X+0.42,-0.155,0.09,0.38,0.97,3); books(X-0.41,X+0.12,-0.155,0.59,0.38,0.97,8); books(X-0.14,X+0.42,-0.155,1.09,0.36,0.97,5)
    plant(X+0.27,-0.17,0.585,0.40,pot=LIL,seed=5,n=9); sphere(0.085,M(YEL,0.4,coat=0.3),(X-0.30,-0.17,1.17)); rbox((0.12,0.10,0.03),M(WHITE,0.5),(X-0.30,-0.17,1.095),r=0.01)
    place(rcyl(0.245,0.06,M(AC,0.5,coat=0.2),bev=0.026),(X,0,2.08),(90,0,0)); place(rcyl(0.196,0.02,M('#FFFEFB',0.5),bev=0.006),(X,-0.055,2.08),(90,0,0))
    for k in range(12): a=math.radians(30*k); q=0.018 if k%3==0 else 0.010; sphere(q,M('#E59AB4',0.5),(X+0.160*math.sin(a),-0.076,2.08+0.160*math.cos(a)),(1,0.5,1),seg=14)
    # printer on a small chest under the board
    bx=2.98; rbox((1.02,0.32,0.44),M(WHITE,0.55),(bx,-0.21,0.24),r=0.03); rbox((1.10,0.36,0.045),M(WOODL,0.5),(bx,-0.21,0.475),r=0.018)
    for s in(-1,1): rbox((0.46,0.02,0.34),M(AC2,0.6),(bx+s*0.245,-0.375,0.245),r=0.010); sphere(0.020,M(WOOD,0.4),(bx+s*0.06,-0.395,0.28),seg=18)
    rbox((0.50,0.27,0.20),M('#EFE4F6',0.45,coat=0.2),(bx-0.16,-0.21,0.60),r=0.045); rbox((0.36,0.10,0.012),M('#CBB4DD',0.6),(bx-0.16,-0.30,0.565),r=0.004); rbox((0.28,0.15,0.008),M('#FFFFFF',0.7),(bx-0.16,-0.385,0.545),(-6,0,0),r=0.002); rbox((0.28,0.010,0.17),M('#FFFFFF',0.7),(bx-0.16,-0.13,0.76),(-12,0,0),r=0.002); sphere(0.014,E('#8FE0B4',1.2),(bx+0.03,-0.335,0.655),seg=12)
    mug(empty((bx+0.32,-0.22,0.497)),(0,0,0),PINK,1.2)
    # middle part, only on wide screens: tall plant and two frames
    plant(1.38,-0.36,0,1.45,pot='#FFFDF8',seed=6,n=14)
    for q,(fx,fz,c) in enumerate(((1.02,2.02,PINK),(1.62,1.84,BLUE))):
        board(fx,fz,0.46,0.46,0.04,M(WHITE,0.5),r=0.016); board(fx,fz,0.36,0.36,0.012,M(c,0.7),d=0.036,r=0.005)
        if q==0: puff(heart(1.15),0.028,M(PINKD,0.5),nth=80,nph=16,smooth_n=0,loc=(fx,-0.055,fz))
        else: puff(star(0.115,0.052),0.028,M('#FFF3C4',0.5),nth=90,nph=16,smooth_n=0,loc=(fx,-0.055,fz))
    # ---------- the board: cork for tasks, chalk for the courses, a trophy shelf for the competitions ----------
    x,z,w,hh=3.02,1.56,1.66,0.98
    if OFF=='kuliah':
        w=1.70; hh=1.02; board(x,z,w,hh,0.06,M(WOODL,0.5),r=0.022); board(x,z,w-0.13,hh-0.13,0.02,M('#4F8A74',0.8),d=0.05,r=0.008); ch=lambda c='#FFFDF5': M(c,0.9)
        L=lambda P_,c='#FFFDF5',t=0.013: tube([(x+a,-0.076,z+b) for a,b in P_],t,ch(c),smooth=len(P_)>2,res=3)
        L([(-0.66,0.34),(-0.66,-0.32)]); L([(-0.66,-0.32),(0.06,-0.32)]); L([(-0.56,0.27),(-0.40,0.03),(-0.05,-0.22)],'#FFC4D6',0.017); L([(-0.56,-0.24),(-0.32,-0.09),(-0.05,0.25)],'#BFE2FF',0.017); sphere(0.030,ch('#FFE08A'),(x-0.335,-0.078,z-0.045),(1,0.5,1),seg=18)
        for q,(a,b,c) in enumerate(((0.20,0.56,0.24),(0.20,0.68,0.08),(0.20,0.46,-0.08),(0.20,0.62,-0.24))): L([(a,c),(b,c)],('#FFE08A','#FFFDF5','#FFFDF5','#FFFDF5')[q],0.012)
    elif OFF=='lomba':
        for zz in(1.12,1.62):
            board(x,zz,1.64,0.055,0.25,M(WOODL,0.45),r=0.022)
            for s in(-1,1): board(x+s*0.62,zz-0.085,0.045,0.13,0.18,M(WHITE,0.55),r=0.016)
        puff(star(0.10,0.045),0.03,GOLD(),nth=90,nph=16,smooth_n=0,loc=(x,-0.03,2.20)); 
        for s in(-1,1): puff(star(0.062,0.028),0.022,GOLD(),nth=90,nph=16,smooth_n=0,loc=(x+s*0.24,-0.03,2.16))
    else:
        board(x,z,w,hh,0.05,M(WOODL,0.5),r=0.02); board(x,z,w-0.12,hh-0.12,0.02,M('#E9C49B',0.85),d=0.045,r=0.01); C=['#FFF3BF','#FDD3E1','#CFE6FC','#CFF0DD','#E3D8FA']; rn=random.Random(4); k=0
        for r_ in range(2):
            for c_ in range(4):
                X_=x-w/2+0.25+c_*(w-0.50)/3; Z=z+(0.20 if r_==0 else -0.21); rot=rn.uniform(-7,7); rbox((0.27,0.014,0.27),M(C[k%5],0.75),(X_,-0.075,Z),(0,rot,0),r=0.006,seg=2)
                for q in range(2): rbox((0.17-0.05*q,0.006,0.018),M('#E2AFC0',0.8),(X_-0.01,-0.084,Z-0.01-0.06*q),(0,rot,0),r=0.002,seg=1)
                sphere(0.024,M([PINKD,'#5BA3E0','#F0B93A'][k%3],0.35,coat=0.3),(X_,-0.092,Z+0.095),seg=20); k+=1
    # ---------- each office's own thing ----------
    px,py=4.56,-0.46
    if OFF=='lomba':
        e=empty((px,py,0))
        for dx,hh,c in((0,0.56,'#FFFDF8'),(-0.38,0.38,PINK),(0.38,0.27,'#FBD0DD')): rbox((0.37,0.40,hh),M(c,0.55),(dx,0,hh/2),r=0.035,parent=e); place(rcyl(0.075,0.02,GOLD(),bev=0.006,seg=28,parent=e),(dx,-0.195,hh-0.145),(90,0,0))
        cup((0,0,0.56),2.6,parent=e)
    if OFF=='karier':
        e=empty((px-0.02,py,0))
        for k in range(3): rbox((0.36,0.44,0.27*(3-k)),M(('#A9D0F2','#CFE4F8','#FFFDF8')[k],0.55),(0.36-0.36*k,0.02,0.135*(3-k)),r=0.03,parent=e)
        rcyl(0.016,0.62,M(WOOD,0.5),(0.36,0.02,0.81),bev=0.004,seg=14,parent=e); puff(star(0.23,0.108),0.055,GOLD(),nth=120,nph=26,smooth_n=0,parent=e,loc=(0.36,0,1.52))
        b=empty((-0.30,-0.10,0.27),(0,0,6),parent=e); rbox((0.48,0.17,0.34),M('#C98B5F',0.5,coat=0.2),(0,0,0.18),r=0.045,parent=b); rbox((0.49,0.18,0.03),M('#A96D47',0.5),(0,0,0.225),r=0.010,parent=b); rbox((0.07,0.02,0.08),GOLD(),(0,-0.09,0.215),r=0.01,parent=b); tube([(-0.09,0,0.35),(-0.085,0,0.43),(0.085,0,0.43),(0.09,0,0.35)],0.018,M('#A96D47',0.5),parent=b)
    if OFF=='kuliah':
        e=empty((px,py,0)); rcyl(0.34,0.05,M(WOODL,0.45),(0,0,0.52),bev=0.02,parent=e); rcyl(0.045,0.50,M(WHITE,0.55),(0,0,0.02),bev=0.01,parent=e); rcyl(0.21,0.035,M(WHITE,0.55),bev=0.012,parent=e); zz=0.57
        for k,(c,ww,d,t) in enumerate((('#8FC3F2',0.48,0.33,0.105),('#F79DBB',0.43,0.31,0.095),('#8FD6B2',0.45,0.30,0.10),('#FFD369',0.37,0.27,0.085))): rbox((ww,d,t),M(c,0.55),(0,0,zz+t/2),(0,0,(-9,7,-4,12)[k]),r=0.018,parent=e); rbox((ww-0.03,d+0.004,t-0.035),M('#FFFBF2',0.7),(0.02,-0.002,zz+t/2),(0,0,(-9,7,-4,12)[k]),r=0.008,parent=e); zz+=t
        sphere(0.105,M('#F0647F',0.35,coat=0.4),(0,0,zz+0.09),(1,1,0.92),parent=e); tube([(0,0,zz+0.17),(0.015,0,zz+0.235)],0.010,M('#8A5A3C',0.6),parent=e,smooth=False); puff([(0.055*math.cos(a),0.024*math.sin(a)) for a in [2*math.pi*k/24 for k in range(24)]],0.010,M('#7CC79F',0.5),nth=48,nph=12,parent=e,loc=(0.065,0,zz+0.22),rot=(0,-24,0))
    if OFF=='ukm':
        e=empty((px,py,0)); rcyl(0.24,0.05,M('#C7B4EE',0.45,coat=0.2),bev=0.02,parent=e); rcyl(0.032,0.62,M('#C7B4EE',0.45,coat=0.2),(0,0,0.03),bev=0.008,parent=e)
        for k in range(4): rcyl(0.150-0.010*(3-k),0.062,M('#D9C38A' if k%2 else '#EBD79C',0.35,metal=0.3),(0,0,0.62+0.056*k),bev=0.026,parent=e)
        lathe(soft([(0.0,0.82),(0.135,0.83),(0.155,0.90),(0.235,1.04),(0.330,1.22),(0.365,1.38),(0.345,1.53),(0.270,1.65),(0.150,1.72),(0.0,1.745)]),mat('#FFF0B8',0.22,0,0.6,emit=2.6 if EVE else 0.42),(0,0,0),parent=e,seg=72)
        if EVE: point((px,py-0.05,1.32),13,'#FFD48A',0.30)
        for k in range(7): a=math.radians(k*30); tube([(0.46*math.cos(a),0,1.36+0.46*math.sin(a)),(0.58*math.cos(a),0,1.36+0.58*math.sin(a))],0.022,mat('#FFD369',0.5,emit=0.9 if EVE else 0.15),parent=e,smooth=False)
    if OFF=='kandui':
        def surfboard(loc,rot,L,wd,cols,base='#FFFBF3'):
            hw=lambda q:wd*math.sin(math.pi*(0.04+0.96*q)**0.80)**0.72
            SB=[(hw(q)*(1 if s>0 else -1),q*L) for s,qs in((1,[i/28 for i in range(29)]),(-1,[i/28 for i in range(27,0,-1)])) for q in qs]
            e=empty(loc,rot); puff(SB,0.040,M(base,0.28,coat=0.6),nth=160,nph=28,plump=2.4,smooth_n=1,parent=e,centre=(0,L/2))
            for x0,x1,c in cols:
                qs=[i/28 for i in range(1,28)]; vs=[];fs=[]
                for q in qs: a=max(-hw(q)*0.93,min(hw(q)*0.93,x0)); b=max(-hw(q)*0.93,min(hw(q)*0.93,x1)); vs+=[(a,-0.0425,q*L),(b,-0.0425,q*L)]
                for i in range(len(qs)-1): fs.append((2*i,2*i+1,2*i+3,2*i+2))
                mesh(vs,fs,M(c,0.3,coat=0.6),'st',False,e)
        surfboard((px-0.22,-0.34,0.0),(-8,-5,0),2.08,0.245,((-0.15,-0.07,PINKD),(-0.045,-0.012,YEL),(0.015,0.10,'#6BBFD6'))); surfboard((px+0.27,-0.31,0.0),(-8,5,0),1.80,0.225,((-0.03,0.03,'#FFFDF8'),),'#7FCBD8')
        e=empty((px-0.50,py-0.10,0),(0,0,0),0.62); lathe([(0.15,0),(0.17,0.015),(0.21,0.26),(0.225,0.27),(0.225,0.31),(0.19,0.31),(0.18,0.27),(0,0.27)],M('#FFD98C',0.55),parent=e); tube([(0,0,0.25),(0.03,0,0.50),(0.0,0.02,0.80)],0.055,M('#C99566',0.7),parent=e,radii=[1.2,1.0,0.8])
        for k in range(8):
            a=k*45+10; f=empty((0,0.02,0.82),(0,0,a),parent=e); LF=0.52; vs=[];fs=[]
            for i in range(13):
                q=i/12; wd=0.115*math.sin(math.pi*min(1,q*0.96+0.04))**0.7; zz=0.20*math.sin(q*math.pi*0.72)-0.24*q*q; vs+=[(-wd,-q*LF,zz-0.05*wd/0.115),(0,-q*LF,zz+0.018),(wd,-q*LF,zz-0.05*wd/0.115)]
            for i in range(12):
                for j in(0,1): p=3*i+j; fs.append((p,p+1,p+4,p+3))
            o=mesh(vs,fs,M('#74C499' if k%2 else '#8BD3AC',0.5,coat=0.1),'leaf',True,f); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=0.022
    if OFF=='belajar':
        e=empty((px,py,0)); rcyl(0.28,0.05,M(WOOD,0.5),bev=0.02,parent=e); rcyl(0.035,0.46,M(WOOD,0.5),(0,0,0.03),bev=0.008,parent=e)
        gl=empty((0,0,0.94),(0,0,8),parent=e); sphere(0.41,M('#9CD2F2',0.32,coat=0.4),parent=gl,seg=72)
        def land(lon,lat,bl):
            for (a,b,r) in bl:
                A=math.radians(lon+a); Bb=math.radians(lat+b); d=Vector((math.cos(Bb)*math.sin(A),-math.cos(Bb)*math.cos(A),math.sin(Bb))); o=sphere(1,M('#9BD79F',0.6),tuple(d*0.404),(r,r,0.035),parent=gl,seg=28); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
        land(-24,30,((0,0,0.125),(15,6,0.10),(-12,10,0.09),(8,-12,0.08))); land(26,-2,((0,0,0.11),(6,-16,0.09),(-6,12,0.08))); land(-14,-24,((0,0,0.08),(14,3,0.06))); land(60,34,((0,0,0.10),(10,-10,0.09)))
        tube([(0.485*math.sin(a),0,0.94+0.485*math.cos(a)) for a in [math.radians(d) for d in range(14,190,12)]],0.024,mat('#EBCB7A',0.35,metal=0.3),parent=e)
        cp=empty((0.0,0.0,1.385),(0,-5,45),parent=e); lathe([(0.0,-0.10),(0.225,-0.10),(0.235,-0.08),(0.225,0.075),(0.0,0.08)],M('#5A5E9A',0.6),parent=cp); rbox((0.68,0.68,0.045),M('#666BAE',0.55),(0,0,0.095),(0,0,0),r=0.018,parent=cp); sphere(0.034,M(YEL,0.4),(0,0,0.13),parent=cp,seg=18)
        tube([(0,0,0.13),(0.17,-0.12,0.13),(0.35,-0.25,0.115),(0.365,-0.26,-0.10)],0.013,M(YEL,0.5),parent=cp); lathe([(0.0,-0.14),(0.032,-0.14),(0.040,-0.115),(0.020,0.0),(0.0,0.01)],M(YEL,0.5),(0.365,-0.26,-0.10),parent=cp,seg=24)
    if OFF=='cuan':
        e=empty((px+0.10,py+0.14,0),(0,0,0)); tp=M('#FFFDF8',0.5)
        for a in(-90,30,150): A=math.radians(a); tube([(0,0,0.55),(0.27*math.cos(A),0.27*math.sin(A),0.02)],0.018,tp,parent=e,smooth=False)
        rcyl(0.022,0.60,tp,(0,0,0.50),bev=0.006,seg=18,parent=e); ring((0,-0.02,1.44),0.36,0.052,mat('#FFF7E6',0.5,emit=4.5 if EVE else 0.85),parent=e); ring((0,0.03,1.44),0.36,0.062,M(PINKD,0.5),parent=e)
        rbox((0.20,0.035,0.38),M('#5A4A63',0.4,coat=0.3),(0,-0.03,1.44),r=0.016,parent=e); rbox((0.175,0.01,0.34),mat('#BFE0FF',0.5,emit=0.8),(0,-0.051,1.44),r=0.004,parent=e); puff([(-0.038,-0.048),(0.048,0.0),(-0.038,0.048)],0.012,M('#FFFFFF',0.5),nth=48,nph=12,smooth_n=0,parent=e,loc=(0,-0.057,1.44))
        if EVE: p=point((0,0,0),7,'#FFE9C8',0.2); p.parent=e; p.location=(0,-0.25,1.44)
        g=mat('#FFCF55',0.26,0,0.4,metal=0.35); rn=random.Random(3)
        for (cx_,cy_,nn) in ((-0.42,-0.12,7),(-0.62,-0.30,3),(-0.34,-0.38,4)):
            for k in range(nn): rcyl(0.130,0.050,g,(cx_+rn.uniform(-0.012,0.012),cy_+rn.uniform(-0.012,0.012),0.0+k*0.052),bev=0.016,seg=36,parent=e)
    # light from the window on the floor
    for (x,w,z,hh) in WINS:
        for q in range(3):
            m=bpy.data.materials.new('sky')
            try: m.use_nodes=True
            except Exception: pass
            nt=m.node_tree; N=nt.nodes; N.clear(); o_=N.new('ShaderNodeOutputMaterial'); mx=N.new('ShaderNodeMixShader'); tr=N.new('ShaderNodeBsdfTransparent'); em=N.new('ShaderNodeEmission'); em.name='EM'; em.inputs[0].default_value=lin('#FFF0C4' if not EVE else '#A9B8FF'); em.inputs[1].default_value=1.15 if not EVE else 0.6; mx.inputs[0].default_value=0.11 if not EVE else 0.05
            nt.links.new(tr.outputs[0],mx.inputs[1]); nt.links.new(em.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],o_.inputs[0]); g=0.02*q; d0,d1=0.36,0.86; sh=0.10
            hidden(mesh([(x-w/2+sh+g+0.05,-d0-g,0.004+0.001*q),(x+w/2+sh-g-0.05,-d0-g,0.004+0.001*q),(x+w/2+sh*2-g-0.05,-d1+g,0.004+0.001*q),(x-w/2+sh*2+g+0.05,-d1+g,0.004+0.001*q)],[(0,1,2,3)],m,'patch',False))
if KIND=='team':
    rugrect(0,-3.32,W-0.50,2.02,0.55,0.045,0.35,M(PINK,0.9,sheen=0.5),0.0,0.03); rugrect(0,-3.32,W-0.86,1.68,0.42,0.0,0.35,M('#FFEFF3',0.9,sheen=0.5),0.028,0.010); rugrect(0,-3.32,W-0.98,1.56,0.38,0.0,0.35,M('#FBD0DD',0.9,sheen=0.5),0.034,0.010)
if KIND=='lounge':
    sof=mat(AC,0.78,sheen=0.5); cu_=mat(AC2,0.8,sheen=0.5); YP=-3.13
    def sofa(x,L=3.0,pill=(PINK,YEL)):
        e=empty((x,YP+0.11,0)); rbox((L,0.86,0.30),sof,(0,0,0.25),r=0.10,seg=6,parent=e); rbox((L,0.26,0.70),sof,(0,0.33,0.55),(-5,0,0),r=0.12,seg=6,parent=e)
        for s in(-1,1): rbox((0.25,0.88,0.52),sof,(s*(L/2-0.10),-0.01,0.34),r=0.11,seg=6,parent=e)
        n=3; cw=(L-0.46)/n
        for k in range(n): rbox((cw-0.01,0.64,0.17),cu_,((k-1)*cw,-0.09,0.41),r=0.075,seg=6,parent=e)
        for sx in(-1,1): rcyl(0.035,0.12,M(WOOD,0.5),(sx*(L/2-0.16),-0.33,0),bev=0.01,seg=18,parent=e)
        SQ=[(math.copysign(abs(math.cos(a))**0.55,math.cos(a))*0.20,math.copysign(abs(math.sin(a))**0.55,math.sin(a))*0.20) for a in [2*math.pi*k/64 for k in range(64)]]
        for s,c in zip((-1,1),pill): puff(SQ,0.080,M(c,0.8,sheen=0.4),nth=96,nph=30,plump=1.4,parent=e,loc=(s*(L/2-0.42),0.08,0.66),rot=(-16,s*14,0))
        return e
    def table(x,y):
        rcyl(0.46,0.055,M(WOODL,0.45,coat=0.1),(x,y,0.27),bev=0.024); rcyl(0.055,0.26,M(WHITE,0.55),(x,y,0.02),bev=0.01); rcyl(0.25,0.035,M(WHITE,0.55),(x,y,0.02),bev=0.012); tb=empty((x,y,0.325))
        mug(tb,(-0.22,0.08,0),PINK,1.15); mug(tb,(0.20,0.14,0),'#A9D2F5',1.15); rcyl(0.15,0.020,M(WHITE,0.4,coat=0.2),(0.02,-0.12,0),bev=0.008,parent=tb)
        for k,(a,b) in enumerate(((-0.05,-0.14),(0.07,-0.11),(0.02,-0.05),(0.02,-0.12))): rcyl(0.042,0.022,M('#E2A96F',0.7),(a,b,0.020 if k<3 else 0.042),bev=0.008,seg=20,parent=tb)
    for x,pl in((-3.68,(PINK,YEL)),(-0.42,(BLUE,PINK))):
        rugrect(x,-3.70,2.98,1.90,0.5,0.045,0.33,M(AC,0.9,sheen=0.5),0.0,0.03); rugrect(x,-3.70,2.66,1.60,0.40,0.0,0.33,M('#FFF6EE',0.9,sheen=0.5),0.028,0.010); rugrect(x,-3.70,2.54,1.48,0.36,0.0,0.33,M(AC2,0.9,sheen=0.5),0.034,0.010); sofa(x,3.0,pl); table(x,-4.26)
    # floor lamp behind the first sofa, plant beside the second
    lx,ly=-4.93,-2.52; rcyl(0.15,0.04,M(WOOD,0.5),(lx,ly,0),bev=0.015); rcyl(0.02,1.28,M(WOOD,0.5),(lx,ly,0.03),bev=0.006,seg=20); lathe([(0.13,0.27),(0.14,0.27),(0.235,0.0),(0.222,0.0),(0.125,0.26)],mat('#FFF1D2',0.8,emit=1.5 if EVE else 0.0),(lx+0.02,ly,1.18),seg=56)
    if EVE: point((lx+0.06,ly-0.05,1.24),5.5,'#FFC777',0.12); point((-3.68,-3.6,1.7),3.0,'#FFC98A',0.3); point((-0.42,-3.6,1.7),3.0,'#FFC98A',0.3); point((3.7,-4.0,1.6),3.2,'#FFC98A',0.3)
    plant(1.60,-3.02,0,1.30,pot=LIL,seed=7,n=14)
    # coffee bar
    bx_,by_=2.66,-2.95; rbox((0.86,0.52,0.05),M(WOODL,0.45),(bx_,by_,0.84),r=0.022); rbox((0.80,0.46,0.78),M(WHITE,0.55),(bx_,by_,0.42),r=0.03)
    for s in(-1,1): rbox((0.35,0.02,0.60),M(AC2,0.6),(bx_+s*0.19,by_-0.232,0.44),r=0.008); sphere(0.022,M(WOOD,0.4),(bx_+s*0.055,by_-0.255,0.52),seg=18)
    cmk=empty((bx_-0.14,by_+0.02,0.865)); rbox((0.38,0.30,0.09),M(PINKD,0.4,coat=0.3),(0,0,0.045),r=0.025,parent=cmk); rbox((0.38,0.16,0.46),M(PINKD,0.4,coat=0.3),(0,0.07,0.23),r=0.035,parent=cmk); rbox((0.38,0.30,0.14),M(PINKD,0.4,coat=0.3),(0,0,0.44),r=0.035,parent=cmk)
    rcyl(0.030,0.05,M('#8E5870',0.4),(0,-0.07,0.325),bev=0.01,seg=20,parent=cmk); mug(cmk,(0,-0.07,0.09),WHITE,1.1); sphere(0.022,M(YEL,0.4),(-0.09,-0.152,0.44),parent=cmk,seg=16); sphere(0.022,M(MINT,0.4),(0.0,-0.152,0.44),parent=cmk,seg=16); sphere(0.022,M(WHITE,0.4),(0.09,-0.152,0.44),parent=cmk,seg=16)
    for k in range(3): rcyl(0.052,0.080,M((BLUE,YEL,PINK)[k],0.45,coat=0.2),(bx_+0.20+0.06*(k%2),by_+0.12-k*0.12,0.865),bev=0.012,seg=24)
    # certificate cabinet (pink) and SAPS cabinet (mint)
    def cab(x,w,hh,col,front,rows_,cols):
        rbox((w,0.50,hh),M(col,0.55),(x,-2.95,hh/2+0.04),r=0.04); rbox((w+0.05,0.54,0.05),M(WOODL,0.5),(x,-2.95,hh+0.05),r=0.02)
        for c in range(cols):
            for r_ in range(rows_):
                cw=(w-0.10)/cols; ch=(hh-0.10)/rows_; X=x-w/2+0.05+cw*(c+0.5); Z=0.09+ch*(r_+0.5); rbox((cw-0.035,0.03,ch-0.035),M(front,0.6),(X,-3.205,Z),r=0.013); rbox((0.15,0.03,0.034),M(WHITE,0.4,coat=0.2),(X,-3.230,Z-0.02),r=0.013); rbox((0.17,0.012,0.075),M('#FFFEFA',0.7),(X,-3.222,Z+0.085),r=0.004,seg=2)
    cab(3.76,1.06,1.22,'#F39DBB','#FBC6D7',3,2); cab(4.78,0.68,1.22,'#7CCBA5','#C4EBD6',3,1); zt=1.295
    # on top: a framed certificate and two paper rolls, and a medal on the mint one
    fr_=empty((3.47,-2.86,zt),(0,0,0)); rbox((0.40,0.03,0.30),M(WOOD,0.5),(0,0,0.15),(-10,0,0),r=0.012,parent=fr_); rbox((0.33,0.012,0.23),M('#FFFDF5',0.7),(0,-0.017,0.15),(-10,0,0),r=0.004,parent=fr_)
    for q in range(3): rbox((0.18-0.05*(q==0),0.006,0.013),M('#EBAFC4' if q else '#F58FB0',0.7),(-0.02,-0.028+0.008*q,0.205-0.045*q),(-10,0,0),r=0.002,seg=1,parent=fr_)
    place(rcyl(0.034,0.010,GOLD(),bev=0.004,seg=24,parent=fr_),(0.095,-0.020,0.085),(80,0,0))
    md=empty((4.78,-2.92,zt),(0,0,0)); rcyl(0.13,0.045,M(WHITE,0.5),bev=0.015,parent=md); rcyl(0.022,0.10,GOLD(),(0,0,0.04),bev=0.005,seg=18,parent=md); place(rcyl(0.145,0.05,GOLD(),bev=0.02,parent=md,seg=44),(0,0.025,0.26),(90,0,0)); puff(star(0.090,0.042),0.022,M('#FFF7E0',0.4),nth=90,nph=16,smooth_n=0,parent=md,loc=(0,-0.034,0.26))
# ---------- light ----------
daylight(T); sc.view_settings.exposure=0
if MASK:
    grp={W2:(0,1,0),AC:(0,0,1),AC2:(0,0,0.5)}
    for key,m in list(lib._m.items()):
        c=grp.get(key[0],(0,0,0)); nt=m.node_tree; em=nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=(*c,1); em.inputs[1].default_value=1; out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'); nt.links.new(em.outputs[0],out.inputs[0])
    for m in bpy.data.materials:
        if m.name.startswith('sky'): m.node_tree.nodes['EM'].inputs[1].default_value=0
    world('#000000',0); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type=='LIGHT']
    sc.cycles.samples=16; sc.cycles.use_denoising=False; sc.cycles.use_adaptive_sampling=False; sc.cycles.max_bounces=0; sc.cycles.transparent_max_bounces=8
sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_depth='16'
if BORDER:
    x0,x1=[(float(v)+h)/W for v in BORDER.split(',')]; r=sc.render; r.use_border=True; r.use_crop_to_border=False; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=max(0,x0),min(1,x1),0,1
c=cam_ortho(CAM*30,(0,0,0),W); c.data.shift_y=(UP-35*BOARDS)/2/PPU/W
render(HERE+'/'+OUT+('_mask' if MASK else '')+'.exr')
