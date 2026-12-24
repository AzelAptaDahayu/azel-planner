"""People, desks and small things of the Lomba office as separate pictures. t=day|eve  only=a,b  spp=48
Every picture uses the same camera, scale and light as the rooms (office.py). Shirts are rendered in a neutral colour and painted later."""
from office_lib import *
args=dict(a.split('=') for a in sys.argv[1:] if '=' in a)
T=args.get('t','day'); LIT=T=='eve'; SPP=int(args.get('spp',28)); PPU=float(args.get('ppu',180)); ONLY=[x for x in args.get('only','').split(',') if x]; MASKONLY=args.get('mask','')=='1'
SH0='#EFE5E3'      # neutral shirt
def scene(w,hh,cu,cv):
    """picture of w x hh units, centred on the point (cu,cv) in screen units from the local origin"""
    px,py=max(32,int(round(w*PPU/2)*2)),max(32,int(round(hh*PPU/2)*2)); sc=reset(px,py,SPP,view='Khronos PBR Neutral'); sc.view_settings.exposure=0
    if LIT:       # people and desks stand in the warm light of the lamps
        world('#D9B9CE',0.42); sun((0.42,0.60,-1.0),0.80,'#FFDCC4',55); sun((-0.70,0.55,-0.60),0.30,'#D9BCF0',70); sun((0.10,0.92,-0.42),1.60,'#FFD2A8',55)
    else: daylight(T)
    side=max(px,py); c=cam_ortho(CAM*20,(0,0,0),side/PPU); c.data.shift_x=cu*PPU/side; c.data.shift_y=cv*PPU/side
    sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_depth='16'; return sc,(px/2-cu*PPU, py/2+cv*PPU)
def catcher(o): o.is_shadow_catcher=True; return o
def floor(): return catcher(mesh([(-6,-6,0),(6,-6,0),(6,6,0),(-6,6,0)],[(0,1,2,3)],M('#F0CBA6',0.6),'fl',False))
def ghost_head(loc,parent): o=sphere(0.315,M('#C79A84',0.6),(loc[0],loc[1]-0.03,loc[2]+0.03),parent=parent); o.visible_camera=False; return o   # the head only casts its shadow here
def tree(e):
    r=[e]; 
    for c in e.children: r+=tree(c)
    return r
def hide(objs):
    for o in objs:
        for q in tree(o): q.visible_camera=False
shirt=lambda: mat(SH0,0.62,0.08,0.05,0.3)
def standard(e,lap=True,ch='#F2A4BE',**k):
    chair(e,ch); desk(e,**k); lamp(e,(-0.50,-0.40,DH),LIT)
def p_desk():
    e=empty(); standard(e); b=empty((0,0.10,0),parent=e); torso(shirt(),b); arms_desk(shirt(),e,0.10); laptop(e,lit=LIT); mug(e,(0.48,-0.27,DH)); papers(e,(0.40,-0.52,DH),2,-14); ghost_head((0,0.08,1.30),e); floor()
def p_empty():
    e=empty(); chair(e,'#F6D3DD'); desk(e); lamp(e,(-0.50,-0.40,DH),False)
    pt=empty((0.40,-0.38,DH),(0,0,0),0.36,e); lathe([(0.13,0),(0.15,0.015),(0.185,0.26),(0.20,0.27),(0.20,0.31),(0.17,0.31),(0.16,0.27),(0,0.27)],M(PINK,0.55),parent=pt); rn=random.Random(3)
    for k in range(9):
        lf=[(math.sin(math.pi*q**0.85)*0.115*(1 if s_>0 else -1),q*0.52) for s_,qs in((1,[i/10 for i in range(11)]),(-1,[i/10 for i in range(9,0,-1)])) for q in qs]
        f=empty((0,0,0.27),(0,0,k*137.5),parent=pt); puff(lf,0.026,M(rn.choice(['#8FD3AF','#7CC79F']),0.5),nth=60,nph=14,smooth_n=0,parent=f,rot=(rn.uniform(12,46),0,0))
    floor()
def p_penulis():
    e=empty(); standard(e,ch='#A9CFF3'); m=mat('#BFA8F0',0.62,0.08,0.05,0.3); b=empty((0,0.10,0),parent=e); torso(m,b); arms_desk(m,e,0.10,(-0.13,-0.20),(0.10,-0.22))
    nb=empty((0.0,-0.36,DH),(0,0,6),parent=e); rbox((0.46,0.30,0.02),M('#F58FB0',0.6),(0,0,0.010),r=0.006,parent=nb)
    for s in(-1,1): rbox((0.205,0.27,0.022),M('#FFFDF8',0.8),(s*0.106,0,0.022),(0,s*-3,0),r=0.006,parent=nb); [rbox((0.14-0.02*(q%2),0.010,0.002),M('#D9A9BC',0.7),(s*0.106,0.075-q*0.045,0.0345),(0,s*-3,0),r=0.0008,seg=1,parent=nb) for q in range(4)]
    pc=empty((0.115,-0.255,DH+0.075),(38,0,-28),parent=e); rcyl(0.021,0.30,M('#FFD057',0.45,coat=0.2),(0,0,0),bev=0.004,seg=20,parent=pc); lathe([(0.0,-0.055),(0.006,-0.048),(0.0205,0.0),(0.0,0.0)],M('#F1D2AE',0.6),parent=pc,seg=20); sphere(0.009,M(INKC,0.4),(0,0,-0.050),parent=pc,seg=12); rcyl(0.0225,0.035,M('#F58FA8',0.5),(0,0,0.295),bev=0.010,seg=20,parent=pc)
    papers(e,(0.44,-0.44,DH),3,-10); ghost_head((0,0.08,1.30),e); floor()
def p_editor():
    e=empty(); standard(e,ch='#A9CFF3'); m=mat('#8FC3F2',0.62,0.08,0.05,0.3); b=empty((0,0.10,0),parent=e); torso(m,b); arms_desk(m,e,0.10); laptop(e,lit=LIT,sticker='#5BA3E0'); mug(e,(0.49,-0.22,DH),PINK)
    pp=papers(e,(0.40,-0.50,DH),2,-14); [tube([(x,y,0.040),(x+0.05,y+0.02,0.040)],0.006,M('#E8486F',0.5),parent=pp,smooth=False) for x,y in((-0.08,0.0),(0.02,-0.05))]
    pc=empty((0.24,-0.55,DH+0.014),(90,0,62),parent=e); rcyl(0.013,0.20,M('#E8486F',0.4,coat=0.3),bev=0.004,seg=16,parent=pc)
    ghost_head((0,0.08,1.30),e); floor()
def p_reviewer():
    e=empty(); standard(e,ch='#A9CFF3'); m=mat('#8FD6B2',0.62,0.08,0.05,0.3); b=empty((0,0.10,0),parent=e); torso(m,b); arms_desk(m,e,0.10,(-0.15,-0.20),(0.17,-0.20))
    cb=empty((-0.02,-0.36,DH),(0,0,6),parent=e); rbox((0.32,0.38,0.018),M('#C98B5F',0.55),(0,0,0.009),r=0.006,parent=cb); rbox((0.27,0.32,0.010),M('#FFFDF8',0.8),(0,-0.012,0.022),r=0.003,parent=cb); rbox((0.11,0.045,0.026),mat('#D9DCE8',0.35,metal=0.4),(0,0.170,0.028),r=0.010,parent=cb)
    for q in range(3): z=0.029; y=0.085-q*0.088; tube([(-0.105,y,z),(-0.088,y-0.018,z),(-0.055,y+0.024,z)],0.0065,M('#3FAE7C',0.5),parent=cb,smooth=False); rbox((0.12,0.014,0.002),M('#D9C4CF',0.7),(0.045,y,0.028),r=0.0008,seg=1,parent=cb)
    mg=empty((0.42,-0.42,DH+0.020),(0,0,-38),parent=e); place(tube([(0.085*math.cos(a),0.085*math.sin(a),0) for a in [2*math.pi*k/30 for k in range(30)]],0.017,M('#EE7FA5',0.4,coat=0.3),cyclic=True,parent=mg),(0,0,0)); rcyl(0.078,0.008,mat('#D5ECFB',0.15,0,0.6),(0,0,-0.004),bev=0.003,parent=mg); tube([(0,-0.10,0),(0,-0.24,0)],0.021,M('#EE7FA5',0.4,coat=0.3),parent=mg,smooth=False)
    ghost_head((0,0.08,1.30),e); floor()
def bosschair(e):
    c=mat('#BFA8F0',0.7,sheen=0.4); w=M('#FFE3A0',0.4)
    rcyl(0.36,0.13,c,(0,0.10,0.44),bev=0.06,parent=e); rcyl(0.05,0.42,M(WHITE,0.5),(0,0.10,0.04),bev=0.01,parent=e); rcyl(0.27,0.04,M(WHITE,0.5),(0,0.10,0.0),bev=0.014,parent=e)
    P=[(-0.40,-0.42),(0.40,-0.42),(0.47,0.10),(0.44,0.40)]+[(0.44*math.cos(a),0.40+0.24*math.sin(a)) for a in [math.pi*k/18 for k in range(1,18)]]+[(-0.44,0.40),(-0.47,0.10)]
    puff(P,0.085,c,nth=144,nph=36,plump=2.2,smooth_n=3,parent=e,loc=(0,0.50,1.02),rot=(-5,0,0)); 
    for s in(-1,0,1): sphere(0.052 if s==0 else 0.042,w,(s*0.24,0.53,1.70 if s==0 else 1.62),parent=e,seg=22)
def bossdesk(e):
    desk(e,1.62,0.70,-0.50,panel='#FBD0DD',top='#F6B3C7',leg='#FFFDF8'); puff([((0.17 if k%2==0 else 0.080)*math.cos(math.pi/2+k*math.pi/5),(0.17 if k%2==0 else 0.080)*math.sin(math.pi/2+k*math.pi/5)) for k in range(10)],0.030,mat('#FFD364',0.26,0,0.4,metal=0.28),nth=120,nph=20,smooth_n=0,parent=e,loc=(0.40,-0.795,0.43))
    lamp(e,(-0.62,-0.50,DH),LIT); mug(e,(0.62,-0.36,DH),PINK,1.1); papers(e,(0.42,-0.62,DH),2,-10)
    np_=empty((-0.10,-0.74,DH),(0,0,0),parent=e); rbox((0.40,0.055,0.105),mat('#FFD364',0.3,0,0.4,metal=0.25),(0,0,0.052),(-14,0,0),r=0.016,parent=np_); rbox((0.33,0.010,0.065),M('#FFF8E4',0.6),(0,-0.030,0.055),(-14,0,0),r=0.004,parent=np_)
def ghost_pita(e): o=sphere(0.40,M('#FBC6D7',0.6),(0,-0.03,1.10),parent=e); o.visible_camera=False
def p_bossback(): e=empty(); bosschair(e); d=empty(); bossdesk(d); hide([d]); floor(); ghost_pita(e)      # all floor shadows live here
def p_bossfront():
    e=empty(); bossdesk(e); d=empty(); bosschair(d); hide([d]); ghost_pita(e)
def seat(rot,h=0.49,sofa=True):
    """somebody resting with a mug; the sofa only catches the shadow"""
    e=empty((0,0,0),(0,0,rot)); m=shirt(); pn=mat('#7E8FC9',0.7,sheen=0.2); so=M('#FFFDF8',0.5)
    b=empty((0,0.05,h-0.42),parent=e); torso(m,b)
    for s in(-1,1):
        tube([(s*0.115,0.02,h+0.075),(s*0.135,-0.22,h+0.095),(s*0.140,-0.375,h+0.045),(s*0.145,-0.405,h-0.12),(s*0.145,-0.40,0.14)],0.088,pn,parent=e,radii=[1.1,1.05,1.0,0.9,0.82]); puff([(0.075*math.cos(a),0.115*math.sin(a)) for a in [2*math.pi*k/30 for k in range(30)]],0.060,so,nth=60,nph=20,parent=e,loc=(s*0.150,-0.450,0.060),rot=(90,0,0))
        tube([(s*0.195,0.05,h+0.415),(s*0.320,-0.05,h+0.325),(s*0.235,-0.20,h+0.285),(s*0.075,-0.245,h+0.315)],0.064,m,parent=e,radii=[1.05,1.0,0.95,0.85])
    mug(e,(0,-0.285,h+0.250),'#FFFDF8',1.25)
    ghost_head((0,0.03,h+0.88),e)
    q=M('#EDE3E2',0.8); 
    for sz,lo,r in () if not sofa else (((2.4,0.64,0.17),(0,-0.09+0.11,0.41),0.075),((2.4,0.26,0.66),(0,0.33+0.11,0.52),0.12),((2.4,0.86,0.30),(0,0.11,0.25),0.10)): catcher(rbox(sz,q,lo,r=r,seg=5,parent=e))
    floor()
def p_sita(): seat(0)
def p_bag(): seat(0,0.43,False)      # for the bean bags
AC0='#D6CBCC'
def p_bean():
    m=mat(AC0,0.78,0.0,0.0,0.5); lathe(soft([(0.0,0.0),(0.30,0.0),(0.46,0.05),(0.53,0.17),(0.49,0.30),(0.37,0.38),(0.18,0.40),(0.0,0.385)],5),m,(0,0,0),seg=80); lathe(soft([(0.0,0.24),(0.26,0.26),(0.38,0.38),(0.36,0.58),(0.21,0.71),(0.0,0.74)],5),m,(0,0.25,0),(12,0,0),seg=72,scale=(1.15,0.62,1)); floor()
def p_head(k):
    st,h,s,x=HEADS[k]; head(st,h,SKIN[s],x)
def p_crown():
    e=empty((0,0,0),(-21,0,0)); g=mat('#FFD364',0.26,0,0.4,metal=0.28); vs=[];fs=[]; n=60
    for j in range(2):
        for i in range(n):
            a=2*math.pi*i/n; z=0 if j==0 else 0.085+0.075*abs(math.cos(a*2.5))**1.4; r=0.175+0.030*j*(0.4+z*3); vs.append((r*math.sin(a),-r*math.cos(a),z))
    for i in range(n): fs.append((i,(i+1)%n,n+(i+1)%n,n+i))
    o=mesh(vs,fs,g,'crown',True,e); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=0.028; md.offset=0; b=o.modifiers.new('b','BEVEL'); b.width=0.010; b.segments=3; b.limit_method='ANGLE'
    for k in range(5): a=2*math.pi*k/5; sphere(0.027,M(('#F58FB0','#8FC3F2','#8FD6B2','#BFA8F0','#F58FB0')[k],0.35,coat=0.3),(0.212*math.sin(a),-0.212*math.cos(a),0.170),parent=e,seg=18)
def p_cup():
    e=empty((0,0,0),(0,0,0),1.0); g=mat('#FFD364',0.26,0,0.4,metal=0.28); rbox((0.17,0.14,0.07),M(PINKD,0.5),(0,0,0.035),r=0.015,parent=e)
    lathe([(0.055,0.07),(0.05,0.085),(0.018,0.11),(0.016,0.15),(0.03,0.165),(0.075,0.20),(0.098,0.26),(0.104,0.335),(0.108,0.345),(0.098,0.345),(0.085,0.27),(0.0,0.22)],g,parent=e)
    for q in(-1,1): tube([(q*0.092,0,0.315),(q*0.155,0,0.31),(q*0.150,0,0.245),(q*0.078,0,0.215)],0.0125,g,parent=e)
    catcher(mesh([(-1,-0.14,0),(1,-0.14,0),(1,0.13,0),(-1,0.13,0)],[(0,1,2,3)],M('#F8DDBD',0.6),'fl',False))
def p_cards(n):
    rn=random.Random(7); C=['#FFFDF8','#FDD3E1','#FFF3BF','#CFE6FC','#CFF0DD']
    for k in range(n): rbox((0.27,0.20,0.020),M(C[k%5],0.7),(rn.uniform(-0.014,0.014),rn.uniform(-0.012,0.012),0.011+k*0.021),(0,0,rn.uniform(-9,9)-8),r=0.006,seg=2)
    catcher(mesh([(-0.3,-0.25,0),(0.3,-0.25,0),(0.3,0.25,0),(-0.3,0.25,0)],[(0,1,2,3)],M('#F8DDBD',0.6),'fl',False))
# name: (maker, width, height, centre x, centre y in screen units, has shirt)
P={'desk':(p_desk,2.10,2.00,0.0,0.42,1),'empty':(p_empty,2.10,2.00,0.0,0.42,0),'penulis':(p_penulis,2.10,2.00,0.0,0.42,0),'editor':(p_editor,2.10,2.00,0.0,0.42,0),'reviewer':(p_reviewer,2.10,2.00,0.0,0.42,0),
   'bossback':(p_bossback,2.50,2.60,0,0.55,0),'bossfront':(p_bossfront,2.10,1.60,0,0.20,0),'sit':(p_sita,1.50,1.80,0,0.42,1),'bag':(p_bag,1.50,1.80,0,0.42,1),'bean':(p_bean,1.70,1.40,0,0.22,2),
   'crown':(p_crown,0.60,0.50,0,0.07,0),'cup':(p_cup,0.70,0.60,0,0.14,0),'cards1':(lambda:p_cards(1),0.60,0.40,0,0,0),'cards2':(lambda:p_cards(3),0.60,0.40,0,0.03,0),'cards3':(lambda:p_cards(6),0.60,0.46,0,0.06,0)}
for k in range(len(HEADS)): P[f'head{k}']=((lambda k=k:p_head(k)),1.24,1.44,0,0.0,0)
os.makedirs(HERE+'/out/front',exist_ok=True)
fn=HERE+f'/out/front/{T}.json'; info=json.load(open(fn)) if os.path.exists(fn) else {}
for name,(mk,w,hh,cu,cv,sh) in P.items():
    if ONLY and name not in ONLY: continue
    sc,an=scene(w,hh,cu,cv); mk(); info[name]={'a':an,'shirt':sh}
    render(HERE+f'/out/front/{T}_{name}.exr')
    for key,m in list(lib._m.items()):
        c=(1,0,0) if key[0] in(SH0,AC0) else (0,0,0); nt=m.node_tree; em=nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=(*c,1); out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'); nt.links.new(em.outputs[0],out.inputs[0])
    world('#000000',0); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type=='LIGHT']; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if getattr(o,'is_shadow_catcher',False)]
    sc.cycles.samples=24; sc.cycles.use_denoising=False; sc.cycles.use_adaptive_sampling=False; sc.cycles.max_bounces=0; render(HERE+f'/out/front/{T}_{name}_mask.exr')
    info['_ppu']=PPU; json.dump(info,open(fn,'w'))
