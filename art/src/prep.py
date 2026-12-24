import numpy as np, os
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__)); S=H+'/out/'; D=os.path.dirname(H)+'/'   # reads out/*.png, writes ../*.webp
def bbox(a,th=6): ys,xs=np.where(a>th); return xs.min(),ys.min(),xs.max()+1,ys.max()+1
tot=0
def save(im,name,w=None,q=86):
    global tot
    if w and im.width!=w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(D+name+'.webp','WEBP',quality=q,method=6,alpha_quality=90); k=os.path.getsize(D+name+'.webp')/1024; tot+=k; print(f'{name} {im.size} {k:.1f} KB')
ICONS="home calendar todo mail books timer math present mic headset cards letters pencil trophy piggy chess bubble bell grid again clock sun shoe nophone basket moon cloud cup bus".split()
for n in ICONS:
    im=Image.open(S+f'ic_{n}.png'); x0,y0,x1,y1=bbox(np.array(im)[...,3]); s=int(max(x1-x0,y1-y0)*1.06); c=Image.new('RGBA',(s,s),(0,0,0,0)); c.paste(im.crop((x0,y0,x1,y1)),((s-(x1-x0))//2,(s-(y1-y0))//2)); save(c,'ic-'+n,216)
for m in ['happy','normal','asking','love','strict','thinking','sad','surprised','angry','confused']: save(Image.open(S+f'body_{m}.png'),'pita-'+m,440)
save(Image.open(S+'bow.png'),'pita-bow',260)
im=Image.open(S+'F_evening.png'); x0,y0,x1,y1=bbox(np.array(im)[...,3]); b=(int(x0)-4,int(y0)-4,int(x1)+4,int(y1)+9); print('crop',b,im.size)
for t,n in (('F_morning_empty','room-day'),('F_evening_empty','room-evening'),('F_late_empty','room-late'),('F_night','room-night'),('F_garden','garden'),('F_garden_late','garden-late')):
    im=Image.open(S+t+'.png'); bb=bbox(np.array(im)[...,3]); print(t,'content box',bb); save(im.crop(b),n,1080,84)
print('total %.0f KB'%tot, len(os.listdir(D)),'files')
