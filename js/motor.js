/* ===== 1. MOTOR: reglas e inteligencia (sin interfaz; también corre en el Worker) =====
   Piezas: 1 peón, 2 caballo, 3 alfil, 4 torre, 5 dama, 6 rey, 7 peón sin mover (paso doble). Positivo = claras. */
function Engine(){
const V=[0,100,320,330,500,900,400,100],WIN=1e6,D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
let C,R,N,g,T,Z,sc,hash,cnt,king,kp,had,promo,won,mop,sp=0,S=new Int32Array(8*400),nodes,end,stop,hh,kill;
const ix=s=>s>0?0:1;
function load(s){
  const same=C===s.C&&R===s.R&&promo===s.promo;C=s.C;R=s.R;N=C*R;promo=s.promo;had=s.had;g=Int8Array.from(s.g);
  if(!same){T=[];Z=[];let x=12345;
    for(let p=-7;p<=7;p++){const t=new Int32Array(N),z=new Int32Array(N),a=Math.abs(p);
      for(let i=0;i<N;i++){x=Math.imul(x,1664525)+1013904223|0;z[i]=x^(x>>>13);x=Math.imul(x,1664525)+1013904223|0;z[i]^=x<<7;
        const r=i/C|0,c=i%C;let v=V[a];
        if(a==1||a==7){const d=p>0?R-1-r:r;v+=Math.round(30*(1-d/R));if(promo!='stop'&&d<=5)v+=(6-d)*(6-d)*(promo=='win'?9:5);if(!d&&promo=='win')v=50000;if(!d&&promo=='queen')v=900;if(!d&&promo=='stop')v=60}
        else if(a==2||a==3||a==5)v+=Math.round(16*(1-(Math.abs(r-(R-1)/2)/R+Math.abs(c-(C-1)/2)/C)));
        else if(a==6){const h=p>0?r:R-1-r;v-=Math.min(h,3)*8}
        t[i]=p?(p>0?v:-v):0}
      if(!p)z.fill(0);T.push(t);Z.push(z)}}
  sc=hash=0;cnt=[0,0];king=[0,0];kp=[-1,-1];won=0;sp=0;
  for(let i=0;i<N;i++){const p=g[i];if(!p)continue;const s=p>0?0:1;sc+=T[p+7][i];hash^=Z[p+7][i];cnt[s]++;if(p==6||p==-6){king[s]++;kp[s]=i}}
  mop=cnt[0]+cnt[1]<=10&&(king[0]||king[1]);
}
function make(m){
  const f=m>>14,t=m&16383,p=g[f],c=g[t],s=p>0?0:1;
  S[sp++]=m;S[sp++]=p;S[sp++]=c;S[sp++]=sc;S[sp++]=hash;S[sp++]=won;S[sp++]=kp[0];S[sp++]=kp[1];
  let q=p==7?1:p==-7?-1:p;
  if(q==1||q==-1){const r=t/C|0;if(r==(q>0?R-1:0)){if(promo=='win')won=q;else if(promo=='queen')q*=5}}
  else if(q==6||q==-6)kp[s]=t;
  if(c){cnt[1-s]--;if(c==6||c==-6)king[1-s]--}
  sc+=T[q+7][t]-T[p+7][f]-T[c+7][t];hash^=Z[q+7][t]^Z[p+7][f]^Z[c+7][t];g[f]=0;g[t]=q;
}
function undo(){
  sp-=8;const m=S[sp],p=S[sp+1],c=S[sp+2],s=p>0?0:1;g[m>>14]=p;g[m&16383]=c;sc=S[sp+3];hash=S[sp+4];won=S[sp+5];kp[0]=S[sp+6];kp[1]=S[sp+7];
  if(c){cnt[1-s]++;if(c==6||c==-6)king[1-s]++}
}
const lost=s=>won==-s||!cnt[ix(s)]||(had[ix(s)]&&!king[ix(s)]);
function gen(s,caps){
  const o=[];
  for(let i=0;i<N;i++){const p=g[i]*s;if(p<=0)continue;const r=i/C|0,c=i%C,b=i<<14;
    if(p==1||p==7){const n=r+s;if(n<0||n>=R)continue;const t=n*C+c;
      if(c>0&&g[t-1]*s<0)o.push(b|t-1);if(c<C-1&&g[t+1]*s<0)o.push(b|t+1);
      if(!g[t]){const last=n==0||n==R-1;if(!caps||(last&&promo!='stop'))o.push(b|t);
        if(!caps&&p==7&&n+s>=0&&n+s<R&&!g[t+s*C])o.push(b|t+s*C)}
    }else if(p==2||p==6){const L=p==2?KN:D8;for(let k=0;k<8;k++){const y=r+L[k][0],x=c+L[k][1];if(y<0||x<0||y>=R||x>=C)continue;const t=y*C+x,q=g[t]*s;if(q<0||(!q&&!caps))o.push(b|t)}}
    else for(let k=p==3?4:0,e=p==4?4:8;k<e;k++){const dy=D8[k][0],dx=D8[k][1];let y=r+dy,x=c+dx;
      while(y>=0&&x>=0&&y<R&&x<C){const t=y*C+x,q=g[t]*s;if(q>0)break;if(q<0){o.push(b|t);break}if(!caps)o.push(b|t);y+=dy;x+=dx}}}
  return o}
function check(s){const k=kp[ix(s)],r=k/C|0,c=k%C,at=(y,x)=>y<0||x<0||y>=R||x>=C?0:-s*g[y*C+x];
  for(const d of[-1,1]){const p=at(r+s,c+d);if(p==1||p==7)return true}
  for(const[y,x]of KN)if(at(r+y,c+x)==2)return true;
  for(let i=0;i<8;i++){const[dy,dx]=D8[i];if(at(r+dy,c+dx)==6)return true;let y=r+dy,x=c+dx;while(y>=0&&x>=0&&y<R&&x<C){const p=g[y*C+x]*-s;if(p){if(p==5||p==(i<4?4:3))return true;break}y+=dy;x+=dx}}
  return false}
const mate=s=>had[ix(s)]&&king[ix(s)]==1;
function findKing(s){if(mate(s))kp[ix(s)]=g.indexOf(6*s)}
function legal(s){const L=gen(s,false);if(!mate(s))return L;findKing(s);return L.filter(m=>{make(m);const ok=lost(-s)||!check(s);undo();return ok})}
/* Estado para quien va a mover: {over,win,why} o {moves} */
function status(s){
  if(won)return{over:1,win:won,why:'peon'};if(lost(s))return{over:1,win:-s,why:had[ix(s)]?'rey':'todo'};if(lost(-s))return{over:1,win:s,why:'todo'};
  const m=legal(s);if(m.length)return{moves:m};
  if(mate(s))return check(s)?{over:1,win:-s,why:'mate'}:{over:1,win:0,why:'ahogado'};
  return legal(-s).length?{moves:[],pass:1}:{over:1,win:0,why:'bloqueo'}}
function evalu(s){let e=sc;if(mop&&(sc>300||sc<-300)){const w=sc>0?1:-1,k=kp[ix(-w)],o=kp[ix(w)];if(k>=0){const r=k/C|0,c=k%C;let b=10*(Math.abs(r-(R-1)/2)+Math.abs(c-(C-1)/2));if(o>=0){const y=o/C|0;b+=Math.min(w>0?y:R-1-y,3)*8-9*(Math.abs(r-y)+Math.abs(c-o%C))};e+=w*b}}return e*s}
const tick=()=>{if(!(++nodes&127)&&performance.now()>end)stop=1};
function order(L,s,ply){const n=L.length,k=new Int32Array(n);for(let i=0;i<n;i++){const m=L[i],c=g[m&16383];k[i]=c?1e7+V[Math.abs(c)]*16-V[Math.abs(g[m>>14])]:m==kill[ply]?9e6:Math.min(8e6,hh[(g[m>>14]+7)*N+(m&16383)])}return k}
function pick(L,k,i){if(i>10)return L[i];let b=i;for(let j=i+1;j<L.length;j++)if(k[j]>k[b])b=j;const m=L[b],q=k[b];L[b]=L[i];k[b]=k[i];L[i]=m;k[i]=q;return m}
function quiet(s,a,b,ply,d){
  tick();const e=evalu(s);if(e>=b)return e;if(e>a)a=e;if(!d||stop)return a;
  const L=gen(s,true),k=order(L,s,ply);
  for(let i=0;i<L.length;i++){const m=pick(L,k,i),c=Math.abs(g[m&16383]);if(c&&c!=6&&e+V[c]+200<a)continue;
    make(m);const v=lost(-s)?WIN-ply:-quiet(-s,-b,-a,ply+1,d-1);undo();if(v>a){a=v;if(a>=b)break}}
  return a}
function search(s,d,a,b,ply){
  if(d<=0)return quiet(s,a,b,ply,6);tick();if(stop)return a;
  const L=gen(s,false);if(!L.length)return-search(-s,d-1,-b,-a,ply+1);
  const k=order(L,s,ply),e=evalu(s);let best=-2e6;
  for(let i=0;i<L.length;i++){const m=pick(L,k,i),t=m&16383,f=m>>14,c=g[t],p=g[f];
    if(d==1&&!c&&best>-WIN/2&&e+(T[p+7][t]-T[p+7][f])*s+110<=a){if(best<a-1)best=a-1;continue}
    make(m);const v=lost(-s)?WIN-ply:-search(-s,d-1,-b,-a,ply+1);undo();if(stop)return Math.max(best,a);
    if(v>best){best=v;if(v>a)a=v;if(a>=b){if(!c){kill[ply]=m;hh[(p+7)*N+t]+=d*d}break}}}
  return best}
/* distancia de cada casilla a la pieza rival más cercana */
function distMap(s){const d=new Int16Array(N).fill(99),q=[];for(let i=0;i<N;i++)if(g[i]*s<0){d[i]=0;q.push(i)}
  for(let h=0;h<q.length;h++){const i=q[h],r=i/C|0,c=i%C;for(const[y,x]of D8){const a=r+y,b=c+x;if(a<0||b<0||a>=R||b>=C)continue;const j=a*C+b;if(d[j]==99){d[j]=d[i]+1;q.push(j)}}}return d}
/* nivel 1 fácil, 2 normal, 3 experta */
function think(s,lv,ms,seen){
  let L=legal(s);if(!L.length)return 0;
  nodes=0;stop=0;end=Infinity;hh=new Int32Array(15*N);kill=new Int32Array(64);
  const B=new Map(),X=new Map(),few=cnt[ix(-s)]<=6&&mate(-s),DM=distMap(s),K0=new Map();
  for(const m of L){const f=m>>14,t=m&16383,p=Math.abs(g[f]);K0.set(m,(T[g[f]+7][t]-T[g[f]+7][f]-T[g[t]+7][t])*s+Math.random()*8);let b=Math.random()*(lv==1?160:5);
    if(!mop&&p!=1&&p!=7&&p!=6)b+=2*Math.max(-4,Math.min(4,DM[f]-DM[t]));
    make(m);if(sc*s>-50&&seen)b-=45*(seen[hash+':'+-s]||0);
    if(few&&!lost(-s)&&!legal(-s).length)X.set(m,check(-s)?WIN-1:0);undo();B.set(m,b)}
  L.sort((x,y)=>K0.get(y)-K0.get(x));let best=L[0];const t0=performance.now();end=t0+Math.max(250,ms*2);const max=lv==1?1:lv==2?2:20;
  for(let d=1;d<=max;d++){let top=-3e6,bm=0;const res=new Map();
    for(const m of L){const bo=B.get(m);let v;
      if(X.has(m))v=X.get(m);else{make(m);v=lost(-s)?WIN:-search(-s,d-1,-2e6,-(top-bo),1);undo()}
      if(stop)break;v+=bo;res.set(m,v);if(v>top){top=v;bm=m}}
    if(bm)best=bm;if(stop||top>WIN/2)break;
    end=t0+ms;if(performance.now()-t0>ms*.5)break;
    L.sort((x,y)=>(y==best)-(x==best)||res.get(y)-res.get(x))}
  return best}
return{load,make,status,legal,think,get g(){return g},get cnt(){return cnt},get hash(){return hash}}}
