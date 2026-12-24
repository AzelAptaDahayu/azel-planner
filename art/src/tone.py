"""reads an EXR and applies the same tone curve Blender uses (Khronos PBR Neutral). python3 tone.py in.exr out.png [exposure]"""
import sys
import OpenEXR, numpy as np
def neutral(c):
    x=c.min(-1,keepdims=True); off=np.where(x<0.08,x-6.25*x*x,0.04); c=c-off; pk=c.max(-1,keepdims=True); s=0.76; d=1-s
    np_=1-d*d/np.maximum(pk+d-s,1e-6); g=1-1/(0.15*(pk-np_)+1); hi=c*(np_/np.maximum(pk,1e-6)); hi=hi*(1-g)+np_*g
    return np.where(pk<s,c,hi)
def srgb(c): c=np.clip(c,0,1); return np.where(c<=0.0031308,c*12.92,1.055*c**(1/2.4)-0.055)
def load(p):
    c=OpenEXR.File(p).channels(); a=(c.get('RGBA') or next(iter(c.values()))).pixels.astype(np.float32); return a
def develop(a,exp): 
    al=np.clip(a[...,3:],0,1); rgb=a[...,:3]/np.maximum(al,1e-4)*2**exp; return np.dstack([srgb(neutral(rgb)),al])
if __name__=='__main__':
    from PIL import Image
    a=develop(load(sys.argv[1]),float(sys.argv[3]) if len(sys.argv)>3 else 0.34); Image.fromarray((a*255+0.5).astype(np.uint8),'RGBA').save(sys.argv[2])
