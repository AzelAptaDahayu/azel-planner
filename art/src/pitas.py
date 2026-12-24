import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from lib import *
kw=dict(a.split('=') for a in sys.argv[1:] if '=' in a); res=int(kw.get('res',420)); spp=int(kw.get('spp',48))
C={'happy':'#FFE79A','confused':'#FFE298','normal':'#FCC9D9','surprised':'#FCC9D9','asking':'#B9DDFA','sad':'#B2D1F3','strict':'#D6C6F5','thinking':'#D8CAF6','love':'#FBB8D9','angry':'#FCA6BA'}
only=[a for a in sys.argv[1:] if '=' not in a]
# layers for the live version: body without face, ribbon on its own. ortho 2.6 units wide, body half size = 1
CAM=lambda: cam_ortho((0,-10,0.9),(0,0,0),2.6)
for m in only or ['happy','normal','asking','love','strict','thinking','sad','surprised','angry','confused']:
    reset(res,res,spp); studio(1.04); body(m,col=C.get(m)); CAM(); render(HERE+f'/out/body_{m}.png')
reset(300,300,spp); studio(1.04); bow(loc=(0,0,0)); cam_ortho((0,-10,0.9),(0,0,-0.03),1.12); render(HERE+'/out/bow.png')
