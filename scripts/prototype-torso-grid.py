# PROTOTYPE: makes src/lib/guides/head/prototype/torso-grid.ts from the MakeHuman body (CC0).
# Run from the repo: MAKEHUMAN=<folder> python3 scripts/prototype-torso-grid.py auto 30 grid
# The folder holds base.obj and, from targets/macrodetails, male-u.target (universal-male-young-averagemuscle-averageweight)
# and male-c, male-a, male-s.target (caucasian, african, asian-male-young). A picture goes to <folder>/see.png.
import os
import numpy as np
D=os.environ['MAKEHUMAN']+'/'
def load(male=.5):
    V=[];F=[];g=''
    for l in open(D+'base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([float(x) for x in p[1:4]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f' and g=='body':
            q=[int(x.split('/')[0])-1 for x in p[1:]]
            F+= [[q[0],q[i],q[i+1]] for i in range(1,len(q)-1)]
    V=np.array(V)
    def add(name,k):
        for l in open(D+name+'.target'):
            if l[0]=='#' or not l.strip(): continue
            i,*d=l.split(); V[int(i)]+=k*np.array([float(x) for x in d])
    for s,k in (('male',male),('female',1-male)):
        if k==0: continue
        add(s+'-u',k)
        for r in 'cas': add(f'{s}-{r}',k/3)
    return V,np.array(F)
def render(V,F,yaw,size=600,lo=(-3,-4.2),span=5.6,light=(-.5,.5,.7)):
    c,s=np.cos(np.radians(yaw)),np.sin(np.radians(yaw))
    P=np.stack([c*V[:,0]+s*V[:,2],V[:,1],-s*V[:,0]+c*V[:,2]],1)
    img=np.full((size,size),255.);Z=np.full((size,size),-1e9);k=size/span
    X=(P[:,0]-lo[0])*k;Y=size-(P[:,1]-lo[1])*k
    N=np.zeros_like(P);T=P[F];n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0])
    for i in range(3): np.add.at(N,F[:,i],n)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    L=np.array(light)/np.linalg.norm(light);S=90+150*np.clip(N@L,0,1)
    for a,b,c_ in F:
        x=X[[a,b,c_]];y=Y[[a,b,c_]]
        x0,x1=int(max(0,np.floor(x.min()))),int(min(size-1,np.ceil(x.max())));y0,y1=int(max(0,np.floor(y.min()))),int(min(size-1,np.ceil(y.max())))
        if x1<x0 or y1<y0: continue
        d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(d)<1e-9: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1))
        u=((y[1]-y[2])*(gx-x[2])+(x[2]-x[1])*(gy-y[2]))/d;v=((y[2]-y[0])*(gx-x[2])+(x[0]-x[2])*(gy-y[2]))/d;w=1-u-v
        z=u*P[a,2]+v*P[b,2]+w*P[c_,2]
        m=(u>=-.01)&(v>=-.01)&(w>=-.01)&(z>Z[y0:y1+1,x0:x1+1])
        Z[y0:y1+1,x0:x1+1][m]=z[m];img[y0:y1+1,x0:x1+1][m]=(u*S[a]+v*S[b]+w*S[c_])[m]
    return img
import sys, base64, json
from PIL import Image
V,F=load(1); used=np.unique(F); top=V[used,1].max()
mid=V[used][(abs(V[used,0])<.05)&(V[used,1]>top-3)]; chin=mid[mid[:,2]>mid[:,2].max()-.6][:,1].min()
W=(V-[0,chin,0])*(2.323/(top-chin))+[0,-1.323,0]
# the pit: the furthest back place of the front middle line below the chin
f=W[used];c0=f[(abs(f[:,0])<.04)&(f[:,1]<-1.4)&(f[:,1]>-2.9)]; zc=(c0[:,2].max()+c0[:,2].min())/2; m=c0[(c0[:,2]>zc)&(c0[:,1]<-1.6)]
m=m[np.argsort(-m[:,1])]; print('front line',[(round(a,2),round(b,2)) for a,b in m[:,1:]])
PIT=float(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1]!='auto' else m[np.argmin(m[:,2]),1]
pz=m[np.argmin(abs(m[:,1]-PIT)),2]; print('pit',PIT,pz)
W=W+[0,-2.097-PIT,.3-pz]
# lower the arms: turn about the shoulder joint, more the further out
J=np.array([1.62,-2.42,-.28]); A=np.radians(float(sys.argv[2]) if len(sys.argv)>2 else 34)
for sgn in (1,-1):
    P=W*[sgn,1,1]; d=(P-J)@np.array([.76,-.65,0]); t=np.clip((d+.35)/.8,0,1); arm=np.clip((P[:,0]-1.3-.55*np.maximum(0,-2.75-P[:,1]))/.55,0,1); t=np.minimum(t,arm); t=t*t*(3-2*t)
    a=-A*t; r=P-J; Q=np.stack([np.cos(a)*r[:,0]-np.sin(a)*r[:,1],np.sin(a)*r[:,0]+np.cos(a)*r[:,1],r[:,2]],1)+J
    W=np.where((P[:,0]>.9)[:,None],Q*[sgn,1,1],W)
Image.fromarray(np.hstack([render(W,F,y,420,(-2.8,-4.4),5.6) for y in (0,35,90,180)]).clip(0,255).astype('uint8')).save(D+'see.png')
if len(sys.argv)>3:
    H=.09; lo=np.array([-.18,-4.05,-1.95]); n=np.array([32,33,39])
    # finer and smoother than the source mesh: split every triangle in four, then even out
    E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),axis=1); U,inv=np.unique(E,axis=0,return_inverse=True); inv=inv.reshape(-1)
    m=len(F); e0,e1,e2=[len(W)+inv[i*m:(i+1)*m] for i in range(3)]; W=np.vstack([W,(W[U[:,0]]+W[U[:,1]])/2])
    F=np.concatenate([np.stack(x,1) for x in ((F[:,0],e0,e2),(e0,F[:,1],e1),(e2,e1,F[:,2]),(e0,e1,e2))])
    E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),axis=1),axis=0)
    for k in [.6,-.62]*8+[.5]*3:
        A=np.zeros_like(W); c=np.zeros(len(W)); np.add.at(A,E[:,0],W[E[:,1]]); np.add.at(A,E[:,1],W[E[:,0]]); np.add.at(c,E.reshape(-1),1)
        W=np.where(c[:,None]>0,W+k*(A/np.maximum(c,1)[:,None]-W),W)
    T=W[F]; T=T[(T[:,:,1].max(1)>-4.9)&(T[:,:,1].min(1)<-.6)]
    ar=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1); rng=np.random.default_rng(1)
    pick=rng.choice(len(T),50000,p=ar/ar.sum()); u,v=rng.random((2,50000)); fl=u+v>1; u[fl],v[fl]=1-u[fl],1-v[fl]
    S=T[pick,0]+u[:,None]*(T[pick,1]-T[pick,0])+v[:,None]*(T[pick,2]-T[pick,0])
    G=np.stack(np.meshgrid(*[lo[i]+H*np.arange(n[i]) for i in range(3)],indexing='ij'),-1).reshape(-1,3)
    nr=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); nr/=np.linalg.norm(nr,axis=1,keepdims=True)+1e-12; nr=nr[pick]
    S32=S.astype('f4'); SS=(S32**2).sum(1); d=np.zeros(len(G))
    for i in range(0,len(G),500):
        g=G[i:i+500].astype('f4'); D2=(g**2).sum(1)[:,None]+SS[None]-2*g@S32.T; j=D2.argmin(1)
        e=G[i:i+500]-S[j]; far=np.linalg.norm(e,axis=1); flat=abs((e*nr[j]).sum(1)); k=np.clip((far-.08)/.1,0,1); d[i:i+500]=flat*(1-k)+far*k
    # inside or outside: count the skin crossed on the way to the front, in columns along z
    FT=W[F]; g=G.reshape(*n,3); w=np.zeros(n)
    A,B,C=FT[:,0],FT[:,1],FT[:,2]; area=(B[:,0]-A[:,0])*(C[:,1]-A[:,1])-(B[:,1]-A[:,1])*(C[:,0]-A[:,0]); ok=abs(area)>1e-12; A,B,C,area=A[ok],B[ok],C[ok],area[ok]
    for i in range(n[0]):
        for j in range(n[1]):
            x,y=g[i,j,0,:2]+[1.3e-5,2.1e-5]
            u=((B[:,0]-x)*(C[:,1]-y)-(B[:,1]-y)*(C[:,0]-x))/area; v=((C[:,0]-x)*(A[:,1]-y)-(C[:,1]-y)*(A[:,0]-x))/area; h=(u>=0)&(v>=0)&(u+v<=1)
            zz=u[h]*A[h,2]+v[h]*B[h,2]+(1-u[h]-v[h])*C[h,2]; w[i,j]=(np.sign(area[h])[:,None]*(zz[:,None]>g[i,j,:,2][None])).sum(0)
    w=w.reshape(-1)
    print('inside',(w>.5).mean(),'w range',w.min(),w.max())
    d=np.where(w>.5,-d,d).reshape(n)
    for _ in range(3):
        for ax in range(3):
            q=np.pad(d,[(1,1) if i==ax else (0,0) for i in range(3)],mode='edge'); t=lambda a,b: np.take(q,np.arange(a,b),axis=ax); L=d.shape[ax]
            d=(t(0,L)+2*t(1,L+1)+t(2,L+2))/4
        d[1]=d[3]; d[0]=d[4]
    d=d.reshape(-1); q=np.clip(np.round(d*10000),-32000,32000).astype('<i2')
    open('src/lib/guides/head/prototype/torso-grid.ts','w').write('// PROTOTYPE: distances to the skin of a torso, made from the MakeHuman base mesh (CC0, makehumancommunity.org)\nexport const TORSO_GRID = '+json.dumps(dict(step=H,from_=lo.tolist(),count=n.tolist()))+' as const;\nexport const TORSO_DISTANCES =\n\t\''+base64.b64encode(q.tobytes()).decode()+"';\n")
