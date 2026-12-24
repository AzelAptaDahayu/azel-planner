"""write the places of the people and things on the parts sheet into office.js. usage: python3 inject_office.py <path to office.js>"""
import json,re,sys,os
m=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/out/office_parts.json')); L=list(m['p'].items())
s='{u:%d, W:%d, H:%d, p:{\n  '%(m['u'],m['W'],m['H'])+',\n  '.join(', '.join('"%s":%s'%(k,json.dumps(v,separators=(',',':'))) for k,v in L[i:i+4]) for i in range(0,len(L),4))+'\n}}'
p=sys.argv[1]; t=open(p).read(); t=re.sub(r'/\*S\*/.*?/\*-S\*/',lambda _:'/*S*/'+s+'/*-S*/',t,flags=re.S); open(p,'w').write(t); print(len(t),len(L),'parts')
