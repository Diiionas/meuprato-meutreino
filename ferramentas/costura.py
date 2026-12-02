import sys
from PIL import Image
a,b,out=sys.argv[1:4]
A=Image.open(a).convert('RGB');B=Image.open(b).convert('RGB')
W=1369;H=913;C=Image.new('RGB',(W,H),'white');C.paste(A,(0,0));off=626
C.paste(B.crop((742-off,0,742,H)),(742,0))
C.resize((1536,1024),Image.LANCZOS).save(out)
