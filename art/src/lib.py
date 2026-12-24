import bpy, bmesh, math, json, os, sys, time
from mathutils import Vector, Matrix, Euler
HERE=os.path.dirname(os.path.abspath(__file__))
SH=json.load(open(HERE+'/shapes.json'))

def lin(h, a=1.0):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=0.04045 else ((x+0.055)/1.055)**2.4) for x in c)+(a,)

_m={}
def reset(w=640,h=640,samples=64,transparent=True,view='Standard'):
    _m.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    import addon_utils
    try: addon_utils.enable('cycles', default_set=True)
    except Exception as e: print('cycles', e)
    sc=bpy.context.scene
    sc.render.engine='CYCLES'
    sc.cycles.device='CPU'; sc.cycles.samples=samples; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=0.03
    sc.cycles.use_denoising=True
    try: sc.cycles.denoiser='OPENIMAGEDENOISE'
    except Exception as e: print(e)
    sc.cycles.max_bounces=6; sc.cycles.diffuse_bounces=3; sc.cycles.glossy_bounces=3; sc.cycles.transmission_bounces=4; sc.cycles.transparent_max_bounces=6
    sc.cycles.caustics_reflective=False; sc.cycles.caustics_refractive=False
    sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.resolution_percentage=100
    sc.render.film_transparent=transparent
    sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA' if transparent else 'RGB'
    sc.render.threads_mode='AUTO'
    try: sc.view_settings.view_transform=view
    except Exception as e: print('view', e)
    sc.view_settings.look='None'; sc.view_settings.exposure=0; sc.view_settings.gamma=1
    wd=bpy.data.worlds.new('W'); sc.world=wd
    try: wd.use_nodes=True
    except Exception: pass
    return sc

def world(col='#FFFFFF', strength=0.6):
    bg=bpy.context.scene.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=lin(col); bg.inputs[1].default_value=strength

def mat(col, rough=0.5, sss=0.0, coat=0.0, sheen=0.0, metal=0.0, emit=0.0, spec=0.5, name=None, sssr=(1,0.45,0.35), alpha=1.0, trans=0.0):
    key=(col,rough,sss,coat,sheen,metal,emit,spec,sssr,alpha,trans)
    if key in _m: return _m[key]
    m=bpy.data.materials.new(name or col)
    try: m.use_nodes=True
    except Exception: pass
    b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    def s(k,v):
        if k in b.inputs: b.inputs[k].default_value=v
        else: print('no input',k)
    s('Base Color',lin(col)); s('Roughness',rough); s('Metallic',metal); s('Specular IOR Level',spec)
    if sss: s('Subsurface Weight',sss); s('Subsurface Radius',sssr); s('Subsurface Scale',0.18)
    if coat: s('Coat Weight',coat); s('Coat Roughness',0.18)
    if sheen: s('Sheen Weight',sheen); s('Sheen Roughness',0.5)
    if emit: s('Emission Color',lin(col)); s('Emission Strength',emit)
    if alpha<1: s('Alpha',alpha)
    if trans: s('Transmission Weight',trans)
    _m[key]=m; return m

def link(o, m=None, smooth=True, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if m is not None: o.data.materials.append(m)
    if smooth and hasattr(o.data,'polygons'):
        o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    if parent is not None: o.parent=parent
    return o

def mesh(verts, faces, m=None, name='m', smooth=True, parent=None):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    return link(bpy.data.objects.new(name,me), m, smooth, parent)

def place(o, loc=(0,0,0), rot=(0,0,0), scale=None):
    o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]
    if scale is not None: o.scale=scale if hasattr(scale,'__len__') else (scale,)*3
    return o

def rbox(size, m, loc=(0,0,0), rot=(0,0,0), r=0.05, seg=4, parent=None, name='box'):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1.0)
    for v in bm.verts: v.co=Vector((v.co.x*size[0],v.co.y*size[1],v.co.z*size[2]))
    r=min(r,min(size)*0.499)
    if r>0: bmesh.ops.bevel(bm,geom=list(bm.edges),offset=r,segments=seg,profile=0.5,affect='EDGES',clamp_overlap=True)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o=link(bpy.data.objects.new(name,me),m,True,parent)
    return place(o,loc,rot)

def sphere(r, m, loc=(0,0,0), scale=(1,1,1), rot=(0,0,0), parent=None, seg=48):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=r)
    me=bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free()
    return place(link(bpy.data.objects.new('s',me),m,True,parent),loc,rot,scale)

def lathe(profile, m, loc=(0,0,0), rot=(0,0,0), seg=48, parent=None, scale=None):
    """profile: [(radius, z)...] bottom to top"""
    vs=[];fs=[]
    for r,z in profile:
        for k in range(seg):
            a=2*math.pi*k/seg; vs.append((r*math.cos(a),r*math.sin(a),z))
    n=len(profile)
    for i in range(n-1):
        for k in range(seg):
            a=i*seg+k; b=i*seg+(k+1)%seg; fs.append((a,b,b+seg,a+seg))
    fs.append(tuple(reversed(range(seg)))); fs.append(tuple(range((n-1)*seg,n*seg)))
    return place(mesh(vs,fs,m,'lathe',True,parent),loc,rot,scale)

def rcyl(r,h,m,loc=(0,0,0),rot=(0,0,0),bev=0.03,seg=48,parent=None,r2=None):
    r2=r if r2 is None else r2; bev=min(bev,h*0.49,min(r,r2)*0.9); p=[]
    for i in range(6): a=math.pi/2*i/5; p.append((r-bev+bev*math.sin(a), bev-bev*math.cos(a)))
    for i in range(6): a=math.pi/2*i/5; p.append((r2-bev+bev*math.cos(a), h-bev+bev*math.sin(a)))
    return lathe(p,m,loc,rot,seg,parent)

def tube(pts, r, m, cyclic=False, parent=None, loc=(0,0,0), rot=(0,0,0), res=6, radii=None, smooth=True):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.use_fill_caps=True; cu.resolution_u=8
    sp=cu.splines.new('BEZIER' if smooth else 'POLY')
    if smooth:
        sp.bezier_points.add(len(pts)-1)
        for i,p in enumerate(pts):
            bp=sp.bezier_points[i]; bp.co=p; bp.handle_left_type=bp.handle_right_type='AUTO'; bp.radius=radii[i] if radii else 1
    else:
        sp.points.add(len(pts)-1)
        for i,p in enumerate(pts): sp.points[i].co=(*p,1); sp.points[i].radius=radii[i] if radii else 1
    sp.use_cyclic_u=cyclic
    o=bpy.data.objects.new('t',cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m)
    if parent is not None: o.parent=parent
    # round ends
    if not cyclic:
        for i in (0,-1): sphere(r*(radii[i] if radii else 1)*0.999,m,pts[i],parent=o,seg=20)
    return place(o,loc,rot)

def smoothstep(a,b,x):
    t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)

def outline_fn(pts, centre=None):
    """radius as a function of angle from polygon points [(x,z up)]"""
    if centre is None:
        xs=[p[0] for p in pts]; zs=[p[1] for p in pts]; centre=((min(xs)+max(xs))/2,(min(zs)+max(zs))/2)
    cx,cz=centre; P=[(p[0]-cx,p[1]-cz) for p in pts]; n=len(P)
    def R(th):
        dx,dz=math.cos(th),math.sin(th); best=0
        for i in range(n):
            x1,z1=P[i]; x2,z2=P[(i+1)%n]; ex,ez=x2-x1,z2-z1; den=dx*ez-dz*ex
            if abs(den)<1e-12: continue
            t=(x1*ez-z1*ex)/den; u=(x1*dz-z1*dx)/den
            if t>0 and -1e-6<=u<=1+1e-6: best=max(best,t)
        return best
    return R,centre

def puff(pts, depth, m, centre=None, nth=144, nph=56, back=1.0, plump=1.0, blend=0.75, parent=None, loc=(0,0,0), rot=(0,0,0), scale=None, smooth_n=2, name='puff', bump=None):
    """inflate a flat outline (x right, z up) into a soft 3D shape. Front looks at -Y."""
    R,(cx,cz)=outline_fn(pts,centre)
    rs=[R(2*math.pi*k/nth) for k in range(nth)]
    for _ in range(smooth_n): rs=[(rs[k-1]+2*rs[k]+rs[(k+1)%nth])/4 for k in range(nth)]
    mean=sum(rs)/nth; vs=[];fs=[]
    vs.append((cx,-depth,cz))
    for i in range(1,nph):
        ph=math.pi*i/nph; rho=math.sin(ph); d=math.cos(ph)
        front=ph<math.pi/2
        rr=rho**(1/plump); w=smoothstep(0,blend,rr)
        for k in range(nth):
            th=2*math.pi*k/nth; rad=(mean*(1-w)+rs[k]*w)*rr
            y=-depth*d if front else -depth*d*back
            if bump: y+=bump(rad*math.cos(th),rad*math.sin(th),rr,th,front)
            vs.append((cx+rad*math.cos(th),y,cz+rad*math.sin(th)))
    vs.append((cx,depth*back,cz)); last=len(vs)-1
    for k in range(nth): fs.append((0,1+k,1+(k+1)%nth))
    for i in range(nph-2):
        for k in range(nth):
            a=1+i*nth+k; b=1+i*nth+(k+1)%nth; fs.append((a,a+nth,b+nth,b))
    o0=1+(nph-2)*nth
    for k in range(nth): fs.append((o0+k,last,o0+(k+1)%nth))
    o=mesh(vs,fs,m,name,True,parent)
    # make sure normals look outward
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return place(o,loc,rot,scale)

def bez(p0,p1,p2,p3,n=16):
    return [tuple((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d for a,b,c,d in zip(p0,p1,p2,p3)) for t in [i/n for i in range(n)]]

def area(loc, target, size, power, col='#FFFFFF', shape='DISK', size_y=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.color=lin(col)[:3]; l.shape=shape if size_y is None else 'RECTANGLE'; l.size=size
    if size_y: l.size_y=size_y
    o=bpy.data.objects.new('a',l); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o

def sun(direction, strength, col='#FFFFFF', angle=6):
    l=bpy.data.lights.new('sun','SUN'); l.energy=strength; l.color=lin(col)[:3]; l.angle=math.radians(angle)
    o=bpy.data.objects.new('sun',l); bpy.context.scene.collection.objects.link(o); o.rotation_euler=Vector(direction).to_track_quat('-Z','Y').to_euler(); return o

def point(loc,power,col='#FFFFFF',r=0.1):
    l=bpy.data.lights.new('p','POINT'); l.energy=power; l.color=lin(col)[:3]; l.shadow_soft_size=r
    o=bpy.data.objects.new('p',l); bpy.context.scene.collection.objects.link(o); o.location=loc; return o

def cam_ortho(loc, target, scale, shift=(0,0)):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=scale; c.shift_x,c.shift_y=shift; c.clip_end=200
    o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=o; return o

def empty(loc=(0,0,0),rot=(0,0,0),scale=1,parent=None):
    o=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(o); place(o,loc,rot,scale)
    if parent is not None: o.parent=parent
    return o

def render(path):
    bpy.context.scene.render.filepath=path; t=time.time(); bpy.ops.render.render(write_still=True); print('RENDER',os.path.basename(path),'%.1fs'%(time.time()-t),flush=True)

# ---------- Pita ----------
BASE={'normal':'#FBC6D7','happy':'#FFE69B','angry':'#FBA3B7','strict':'#D3C2F2','confused':'#FFE196','asking':'#B7DBF8','sad':'#AFCFF1','love':'#F9B4D6','surprised':'#FBC6D7','thinking':'#D5C6F4'}
def catmull(P, n=10):
    out=[]; m=len(P)
    for i in range(m):
        p0,p1,p2,p3=P[(i-1)%m],P[i],P[(i+1)%m],P[(i+2)%m]
        for k in range(n):
            t=k/n; t2=t*t; t3=t2*t
            out.append(tuple(0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3) for a,b,c,d in zip(p0,p1,p2,p3)))
    return out
def bow(parent=None, loc=(0,0,0), rot=(0,0,0), scale=1.0, col='#F59BB8', knot='#EE7FA5'):
    """a soft clay ribbon: two plump loops with pleats, a knot and two little tails"""
    e=empty(loc,rot,scale,parent)
    m=mat(col,0.42,0.25,0.2,0.3); mk=mat(knot,0.42,0.2,0.2,0.2); mt=mat(col,0.45,0.2,0.1,0.3)
    for sg in (-1,1):
        L=[(sg*x,z) for x,z in catmull([(0.03,0.07),(0.17,0.20),(0.34,0.29),(0.45,0.20),(0.455,0.0),(0.42,-0.19),(0.31,-0.23),(0.16,-0.14),(0.03,-0.06)],8)]
        def fold(x,z,rr,th,front,sg=sg):
            a=math.atan2(z+0.005,sg*x+0.25); u=max(0,min(1,(sg*x+0.25)/0.46))
            return 0.034*(0.5+0.5*math.cos(a*8.5))*(1-u)**1.2*smoothstep(0.02,0.35,rr)*(1 if front else -1)
        o=puff(L,0.155,m,nth=144,nph=52,plump=1.25,parent=e,smooth_n=1,bump=fold); o.rotation_euler=(0,0,math.radians(sg*-16)); o.location=(0,0.02,0)
        T=[(sg*x,z) for x,z in catmull([(0.0,0.0),(0.09,-0.06),(0.18,-0.18),(0.235,-0.32),(0.17,-0.315),(0.115,-0.375),(0.07,-0.22),(0.0,-0.08)],8)]
        t=puff(T,0.042,mt,nth=120,nph=26,parent=e,smooth_n=0,centre=(sg*0.105,-0.19)); t.location=(0,-0.03,0); t.rotation_euler=(math.radians(-8),0,0)
    sphere(0.098,mk,(0,-0.12,0.0),(1.0,0.85,1.18),parent=e)
    return e
def body(mood, parent=None, depth=0.86, col=None):
    pts=[(p[0],-p[1]) for p in SH[mood]['pts']]
    m=mat(col or BASE[mood],0.42,0.35,0.22,0.25)
    xs=[p[0] for p in pts]; zs=[p[1] for p in pts]; cx=(min(xs)+max(xs))/2; cz=(min(zs)+max(zs))/2
    c=(cx,cz)
    if mood=='love': c=(0,0.12)
    if mood=='angry': c=(cx,-0.2)
    return puff(pts,depth,m,centre=c,nth=216,nph=80,plump=1.12,parent=parent,smooth_n=1 if mood in('love','angry') else 2,blend=0.9)
def studio(k=1.0):
    world('#FFF1EC',0.64*k)
    area((-3.4,-4.6,4.6),(0,0,0.1),2.6,235*k,'#FFF6EE')
    area((4.4,-3.2,0.6),(0,0,0),3.0,40*k,'#FFDCE8')
    area((1.8,3.6,3.4),(0,0,0.3),2.4,95*k,'#EEF5FF')
    area((0,-2.5,-3.6),(0,0,0),3.0,26*k,'#FFD9C2')

# ---------- face modelled on the body ----------
INKC='#43303B'
def surf(o, x, z):
    """point and normal on the front of a body at local (x,z)"""
    ok,loc,n,_=o.ray_cast(Vector((x,-6,z)),Vector((0,1,0)))
    return (loc,n) if ok else (Vector((x,-0.8,z)),Vector((0,-1,0)))
def on(o, pts, lift=0.0):
    r=[]
    for x,z in pts:
        p,n=surf(o,x,z); r.append(tuple(p+n*lift))
    return r
def decal(o, pts, m, lift=0.004, thick=0.02, plump=2.4):
    """a flat outline laid on the curved body"""
    R,(cx,cz)=outline_fn(pts); nth=72; nr=14; vs=[];fs=[]
    p,n=surf(o,cx,cz); vs.append(tuple(p+n*(lift+thick)))
    rs=[R(2*math.pi*k/nth) for k in range(nth)]
    for i in range(1,nr+1):
        t=i/nr; h=lift+thick*(1-t**plump)
        if i==nr: h=-0.02
        for k in range(nth):
            a=2*math.pi*k/nth; q=min(t,0.995); p,n=surf(o,cx+rs[k]*q*math.cos(a),cz+rs[k]*q*math.sin(a)); vs.append(tuple(p+n*h))
    for k in range(nth): fs.append((0,1+k,1+(k+1)%nth))
    for i in range(nr-1):
        for k in range(nth):
            a=1+i*nth+k; b=1+i*nth+(k+1)%nth; fs.append((a,a+nth,b+nth,b))
    q=mesh(vs,fs,m,'decal',True,o); return q
def ell(cx,cz,rx,rz,n=40): return [(cx+rx*math.cos(2*math.pi*k/n),cz+rz*math.sin(2*math.pi*k/n)) for k in range(n)]
def blush_mat(col, centres, rx, rz, amount=0.75, pink='#F58FB0'):
    m=mat(col,0.42,0.35,0.22,0.25,name='body_blush_'+col+str(centres)); m=m.copy(); nt=m.node_tree; N=nt.nodes; L=nt.links
    b=next(n for n in N if n.type=='BSDF_PRINCIPLED')
    tc=N.new('ShaderNodeTexCoord'); prev=None
    fac=None
    for (cx,cz) in centres:
        mp=N.new('ShaderNodeVectorMath'); mp.operation='SUBTRACT'; mp.inputs[1].default_value=(cx,0,cz); L.new(tc.outputs['Object'],mp.inputs[0])
        sc=N.new('ShaderNodeVectorMath'); sc.operation='MULTIPLY'; sc.inputs[1].default_value=(1/rx,0,1/rz); L.new(mp.outputs[0],sc.inputs[0])
        ln=N.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; L.new(sc.outputs[0],ln.inputs[0])
        mr=N.new('ShaderNodeMapRange'); mr.interpolation_type='SMOOTHERSTEP'; mr.inputs['From Min'].default_value=0.15; mr.inputs['From Max'].default_value=1.25; mr.inputs['To Min'].default_value=amount; mr.inputs['To Max'].default_value=0
        L.new(ln.outputs['Value'],mr.inputs['Value'])
        if fac is None: fac=mr.outputs['Result']
        else:
            mx=N.new('ShaderNodeMath'); mx.operation='MAXIMUM'; L.new(fac,mx.inputs[0]); L.new(mr.outputs['Result'],mx.inputs[1]); fac=mx.outputs[0]
    mix=N.new('ShaderNodeMix'); mix.data_type='RGBA'
    A=[i for i in mix.inputs if i.type=='RGBA']; mix.inputs[0].default_value=0
    A[0].default_value=lin(col); A[1].default_value=lin(pink); L.new(fac,mix.inputs[0])
    out=[x for x in mix.outputs if x.type=='RGBA'][0]; L.new(out,b.inputs['Base Color'])
    return m
def face3d(o, mood='happy', dx=0.0, dz=0.0, blush=True, col=None):
    """dx,dz: where she looks, in body units"""
    bpy.context.view_layer.update()
    k=1.3/58; ink=mat(INKC,0.22,0,0.5); w=mat('#FFFFFF',0.3,emit=0.9); mou=mat('#8E3F5E',0.5); ton=mat('#F58FA8',0.45)
    ex=0.225; ez=0.09+dz; bx=0.445
    if blush:
        c=BASE[mood] if col is None else col
        o.data.materials.clear(); o.data.materials.append(blush_mat(c,((-bx+dx*0.6,-0.17+dz),(bx+dx*0.6,-0.17+dz)),0.19,0.115))
    if mood in('happy','sleep','love2'):
        up=1 if mood!='sleep' else -1
        for s in(-1,1):
            P=[(s*ex+dx-0.125,ez-0.03*up),(s*ex+dx-0.075,ez+0.045*up),(s*ex+dx,ez+0.075*up),(s*ex+dx+0.075,ez+0.045*up),(s*ex+dx+0.125,ez-0.03*up)]
            tube(on(o,P,0.012),0.031,ink,parent=o)
    elif mood=='strict':
        for s in(-1,1):
            tube(on(o,[(s*ex+dx-0.13,ez),(s*ex+dx,ez),(s*ex+dx+0.13,ez)],0.012),0.032,ink,parent=o)
            tube(on(o,[(s*(ex+0.14)+dx,ez+0.22),(s*(ex-0.09)+dx,ez+0.155)],0.012),0.028,ink,parent=o)
    else:
        r=0.112
        for s in(-1,1):
            decal(o,ell(s*ex+dx,ez,r*0.94,r*1.08),ink,0.004,0.05,2.2)
            decal(o,ell(s*ex+dx+0.036,ez+0.045,0.034,0.036),w,0.050,0.012)
            decal(o,ell(s*ex+dx-0.03,ez-0.048,0.016,0.017),w,0.046,0.010)
    mz=-0.175+dz
    if mood in('happy','love'):
        W=0.20; pts=[(-W+dx,mz+0.045)]+[(dx-W+2*W*t,mz+0.045-0.055*math.sin(math.pi*t)) for t in (0.2,0.4,0.6,0.8)]+[(W+dx,mz+0.045)]+[(dx+W*math.cos(a)*0.97,mz+0.03-0.185*math.sin(a)) for a in [math.pi*i/10 for i in range(1,10)]]
        decal(o,pts,mou,0.003,0.012,6)
        decal(o,ell(dx,mz-0.095,0.088,0.046),ton,0.012,0.012,3)
    elif mood=='sleep':
        decal(o,ell(dx,mz-0.01,0.045,0.038),mou,0.003,0.012,5)
    elif mood in('asking','surprised'):
        decal(o,ell(dx,mz,0.066,0.075 if mood=='asking' else 0.11),mou,0.003,0.012,5)
    elif mood=='strict':
        tube(on(o,[(dx-0.12,mz),(dx,mz),(dx+0.12,mz)],0.012),0.028,ink,parent=o)
    else:
        P=[(dx-0.125,mz+0.035),(dx-0.065,mz-0.022),(dx,mz-0.042),(dx+0.065,mz-0.022),(dx+0.125,mz+0.035)]
        tube(on(o,P,0.012),0.028,ink,parent=o)
BASE['sleep']=BASE['normal']
SH['sleep']=SH['normal']
def pita(mood='happy', loc=(0,0,0), rot=(0,0,0), scale=1.0, look=(0,0), parent=None, col=None, bowpos=None):
    e=empty(loc,rot,scale,parent); b=body(mood,parent=e,col=col); face3d(b,mood,look[0],look[1],col=col)
    bp={'love':((-0.50,-0.34,0.80),(8,-14,0)),'strict':((-0.62,-0.36,0.72),(8,-10,0)),'surprised':((-0.34,-0.38,0.95),(10,-18,0)),'sad':((-0.26,-0.36,0.93),(10,-14,0))}.get(mood,((-0.38,-0.40,0.93),(10,-18,0)))
    bow(e,bp[0],bp[1],1.0); return e,b
