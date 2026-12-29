{
const $=i=>document.getElementById(i),NAME=['','Peones','Caballos','Alfiles','Torres','Damas','Reyes'],ORD=[5,4,3,2,6,1],GL=['','♟','♞','♝','♜','♛','♚'].map(x=>x&&x+'\uFE0E');
const LV=[['0','La mueves tú'],['1','IA fácil'],['2','IA normal'],['3','IA experta']];
/* ejército: [_,peones,caballos,alfiles,torres,damas,reyes] */
const MAX=3000;/* piezas por bando */
const PRE=[
['4 damas vs 256 peones',[0,0,0,0,0,4,0],[0,256,0,0,0,0,0],'queen',0],
['3 damas y 2 peones vs 500 peones',[0,2,0,0,0,3,0],[0,500,0,0,0,0,0],'queen',0],
['Ajedrez clásico',[0,8,2,2,2,1,1],[0,8,2,2,2,1,1],'queen',1],
['1 dama vs 24 peones',[0,0,0,0,0,1,0],[0,24,0,0,0,0,0],'queen',0],
['16 caballos vs 16 alfiles',[0,0,16,0,0,0,0],[0,0,0,16,0,0,0],'queen',0],
['9 torres vs 5 damas',[0,0,0,0,9,0,0],[0,0,0,0,0,5,0],'queen',0],
['100 peones por lado',[0,100,0,0,0,0,0],[0,100,0,0,0,0,0],'queen',0],
['20 caballos vs 128 peones',[0,0,20,0,0,0,0],[0,128,0,0,0,0,0],'queen',0],
['Guerra total',[0,40,8,8,8,4,1],[0,40,8,8,8,4,1],'queen',1]];
let cfg={a:[PRE[0][1].slice(),PRE[0][2].slice()],who:['3','3'],auto:1,cols:24,rows:24,first:1,promo:'queen',dbl:0,speed:300,view:3,v:2};
const E=Engine();let C=8,R=8,start,g,turn,hist,seen,plies,mvs,quietN,had,over,moves=[],playing=false,sel=-1,last=null,anim=null,editing=false,brush=5,custom=null,job=0,busy=false,once=false,lastT=0,dirty=true;

/* ===== 2. TABLERO: tamaño adecuado y acomodo ===== */
const sum=a=>a.reduce((x,y)=>x+y,0);
function layout(a,cols,w){const P=a[1],H=sum(a)-P;return{h:Math.ceil(H/w),p:Math.ceil(P/w),H,P,w}}
function widthFor(a,s,full){const n=sum(a);return full||n<=2*s?s:Math.min(s,Math.ceil(Math.sqrt(n)))}
function fits(C,R,full,gap){const l=cfg.a.map(a=>layout(a,C,widthFor(a,C,full)));return l[0].h+l[0].p+l[1].h+l[1].p+gap<=R?l:null}
function autoSize(){for(let s=8;s<=100;s++){const w=Math.max(...cfg.a.map(a=>widthFor(a,s,false)));if(w<s&&s<1.5*w)continue;if(fits(s,s,false,Math.max(4,s>>2)))return s}for(let s=40;s<100;s++)if(fits(s,s,true,s>>2))return s;return 100}
function place(){
  if(cfg.auto)C=R=autoSize();else{C=cfg.cols;R=cfg.rows}
  let l=fits(C,R,false,cfg.auto?4:2)||fits(C,R,true,1),bad=false;
  if(!l){bad=true;C=R=autoSize();l=fits(C,R,false,4)||fits(C,R,true,1)}
  const G=new Int8Array(C*R);
  l.forEach((q,s)=>{const sg=s?-1:1,put=(r,c,p)=>G[(s?R-1-r:r)*C+c]=p*sg,x0=(C-q.w)>>1,heavy=[];
    for(const p of[5,6,3,2,4])for(let i=0;i<cfg.a[s][p];i++)heavy.push(p);
    for(let r=0;r<q.h;r++){const row=heavy.slice(r*q.w,(r+1)*q.w),n=row.length;
      if(n<=q.w/2)row.forEach((p,i)=>put(r,Math.floor((i+.5)*C/n),p));
      else{const m=x0+((q.w-1)>>1);row.forEach((p,i)=>put(r,m+(i&1?(i+1)>>1:-(i>>1)),p))}}
    for(let r=0;r<q.p;r++){const n=Math.min(q.w,q.P-r*q.w),x=(C-n)>>1,few=q.P<=q.w/4;for(let i=0;i<n;i++)put(q.h+r,few?Math.floor((i+.5)*C/n):x+i,cfg.dbl?7:1)}});
  $('note').className=bad?'bad':'';$('note').textContent=(bad?'No caben en ese tamaño; usé ':'Tablero de ')+C+' × '+R+(cfg.auto?', calculado para dejar espacio entre los bandos.':'.');
  return G}

/* ===== 3. PARTIDA ===== */
const load=()=>E.load({C,R,g,promo:cfg.promo,had});
function newGame(keep){
  start=keep||place();g=Int8Array.from(start);had=[g.includes(6),g.includes(-6)];turn=cfg.first;hist=[];seen={};plies=0;mvs=[0,0];quietN=0;over=null;last=null;anim=null;sel=-1;playing=false;job++;busy=false;lastT=0;
  load();judge();if(R3)R3.board();fit2();ui()}
function judge(){
  moves=[];if(!plies&&![1,-1].every(s=>g.some(p=>p*s>0))){over={over:1,win:0,why:'vacio'};return}
  const st=E.status(turn);if(st.over)over=st;else if(st.pass){turn=-turn;moves=E.status(turn).moves||[]}else moves=st.moves;
  const k=E.hash+':'+turn;seen[k]=(seen[k]||0)+1;
  const kings=had[0]||had[1];if(!over&&kings&&seen[k]>=3)over={win:0,why:'rep'};if(!over&&quietN>=(kings?100:300))over={win:0,why:'100'}}
function apply(m){
  const f=m>>14,t=m&16383,p=g[f],c=g[t];hist.push({g:g.slice(),turn,mvs:mvs.slice(),quietN,last});
  E.make(m);g=E.g.slice();load();mvs[turn>0?0:1]++;plies++;quietN=c||Math.abs(p)==1||Math.abs(p)==7?0:quietN+1;last=[f,t];sel=-1;if(!quietN)seen={};if(hist.length>Math.max(200,8e6/g.length))hist.shift();
  const winPawn=cfg.promo=='win'&&Math.abs(g[t])==1&&(t/C|0)==(g[t]>0?R-1:0);
  const dur=matchMedia('(prefers-reduced-motion:reduce)').matches?0:Math.min(260,cfg.speed*.8);anim=dur?{f,t,p,c,t0:performance.now(),dur}:null;
  turn=-turn;if(winPawn){over={win:-turn,why:'peon'};moves=[]}else judge();
  if(over)playing=false;lastT=performance.now();ui()}
function back(){if(!hist.length)return;job++;busy=false;playing=false;const k=E.hash+':'+turn;if(seen[k])seen[k]--;const h=hist.pop();({turn,mvs,quietN,last}=h);g=h.g;plies--;over=null;anim=null;sel=-1;load();const st=E.status(turn);moves=st.moves||[];ui()}
const human=()=>cfg.who[turn>0?0:1]=='0';

/* ===== 4. IA en segundo plano (si el Worker falla, corre aquí mismo) ===== */
let W=null;
const reply=(id,m)=>{if(id!=job)return;const wait=Math.max(0,lastT+cfg.speed-performance.now());setTimeout(()=>{if(id!=job)return;busy=false;if(m&&!over&&(playing||once)){once=false;apply(m)}},wait)};
try{W=new Worker(URL.createObjectURL(new Blob([Engine+';const E=Engine();onmessage=e=>{const d=e.data;E.load(d.s);postMessage([d.id,E.think(d.turn,d.lv,d.ms,d.seen)])}'],{type:'text/javascript'})));
  W.onmessage=e=>reply(...e.data);W.onerror=()=>{W=null;busy=false}}catch(e){W=null}
function drive(){
  if(busy||over||human()||editing||!(playing||once)||!moves.length)return;busy=true;const id=++job,lv=+cfg.who[turn>0?0:1],ms=Math.max(40,Math.min(350,cfg.speed));
  if(W)W.postMessage({id,turn,lv,ms,seen,s:{C,R,g,promo:cfg.promo,had}});
  else setTimeout(()=>{if(id!=job)return;load();const m=E.think(turn,lv,Math.min(ms,80),seen);load();reply(id,m)})}

/* ===== 5. VISTA 2D ===== */
const stage=$('stage'),c2=$('c2'),x2=c2.getContext('2d');let z2=1,px=0,py=0,SP={},spS=0;
function fit2(){z2=1;px=py=0;dirty=true}
const geo2=()=>{const w=stage.clientWidth,h=stage.clientHeight,s=Math.min((w-20)/C,(h-20)/R)*z2;return{w,h,s,x:w/2-C*s/2+px,y:h/2-R*s/2+py}};
function sprite(p,s,d){const k=Math.ceil(s*d);if(spS!=k){SP={};spS=k}if(SP[p])return SP[p];const o=document.createElement('canvas');o.width=o.height=k;const x=o.getContext('2d');x.font=`${k*.86}px "DejaVu Sans","Apple Symbols","Segoe UI Symbol","Noto Sans Symbols2",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=k*.09;x.strokeStyle=p>0?'#17383b':'#f1dcf8';x.fillStyle=p>0?'#fffaf0':'#3a1d49';const t=GL[Math.abs(p)==7?1:Math.abs(p)];x.strokeText(t,k/2,k*.54);x.fillText(t,k/2,k*.54);return SP[p]=o}
function draw2(now){
  const d=Math.min(devicePixelRatio||1,2),{w,h,s,x:ox,y:oy}=geo2();if(c2.width!=w*d||c2.height!=h*d){c2.width=w*d;c2.height=h*d}
  const X=x2;X.setTransform(d,0,0,d,0,0);X.clearRect(0,0,w,h);X.fillStyle='#e8bf6a';X.fillRect(ox-3,oy-3,C*s+6,R*s+6);
  const at=i=>[ox+i%C*s,oy+(R-1-(i/C|0))*s];
  for(let i=0;i<C*R;i++){const[a,b]=at(i);X.fillStyle=cellCol(i);X.fillRect(a,b,s+.5,s+.5)}
  const hl=(i,c)=>{const[a,b]=at(i);X.fillStyle=c;X.fillRect(a,b,s,s)};if(last&&!editing)last.forEach(i=>hl(i,'#e8bf6acc'));
  if(sel>=0){hl(sel,'#ff7352');for(const m of moves)if(m>>14==sel){const[a,b]=at(m&16383);X.fillStyle='#ff7352';X.beginPath();X.arc(a+s/2,b+s/2,s*(g[m&16383]?.45:.18),0,7);X.fill()}}
  const k=anim?ease(now):1;
  for(let i=0;i<C*R;i++){const p=g[i];if(!p||(anim&&i==anim.t))continue;const[a,b]=at(i);X.drawImage(sprite(p,s,d),a,b,s,s)}
  if(anim){const[a,b]=at(anim.f),[e,f]=at(anim.t);if(anim.c&&k<.8)X.drawImage(sprite(anim.c,s,d),e,f,s,s);X.drawImage(sprite(anim.p,s,d),a+(e-a)*k,b+(f-b)*k,s,s)}}
function cellCol(i){const r=i/C|0,l=(r+i%C)&1,goal=cfg.promo=='win'&&((r==0&&hasP[1])||(r==R-1&&hasP[0]));return goal?(l?'#ff9a80':'#d9492b'):l?'#efe3cb':'#2f7e82'}
let hasP=[0,0];const ease=n=>{const t=Math.min(1,(n-anim.t0)/anim.dur);return t*t*(3-2*t)};

/* ===== 6. VISTA 3D (si no carga, la 2D sigue funcionando) ===== */
let R3=null;
function init3(){
  const c=$('c3'),ren=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true});ren.outputEncoding=THREE.sRGBEncoding;ren.setPixelRatio(Math.min(devicePixelRatio||1,2));
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.1,500);sc.add(new THREE.HemisphereLight(0xfff4e0,0x24585c,.85));const L=new THREE.DirectionalLight(0xfff0d8,.85);L.position.set(-6,12,7);sc.add(L);
  var o={th:.1,ph:.62,zoom:1,tx:0,tz:0};let grp=null,tex=null,seg=14;
  const lathe=a=>new THREE.LatheGeometry(a.map(q=>new THREE.Vector2(q[0],q[1])),seg);
  const mv=(q,x,y,z)=>{q.translate(x,y,z);return q};
  function merge(parts){const P=[],Nn=[],K=[];for(const[q,col]of parts){const n=q.index?q.toNonIndexed():q,a=n.attributes,cc=new THREE.Color(col).convertSRGBToLinear();P.push(...a.position.array);Nn.push(...a.normal.array);for(let i=0;i<a.position.count;i++)K.push(cc.r,cc.g,cc.b)}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));G.setAttribute('color',new THREE.Float32BufferAttribute(K,3));return G}
  function shape(p,s){const b=s>0?'#f6ead2':'#43235a',a=s>0?'#dfa63a':'#d98bb0',base=(h,w)=>[[0,0],[.36,0],[.36,.08],[.28,.14],[.17,.24],[w,h]];
    if(p==1)return merge([[lathe([...base(.5,.1),[.19,.53],[.19,.57],[.08,.59]]),b],[mv(new THREE.SphereGeometry(.18,seg<14?7:12,seg<14?5:8),0,.7,0),b]]);
    if(p==4){const q=[[lathe([...base(.66,.19),[.28,.7],[.28,.86],[0,.86]]),b]];for(let i=0;i<5;i++){const t=i*Math.PI*.4;q.push([mv(new THREE.BoxGeometry(.13,.13,.13),Math.cos(t)*.21,.92,Math.sin(t)*.21),a])}return merge(q)}
    if(p==3)return merge([[lathe([...base(.72,.1),[.21,.75],[.2,.8],[.1,.82],[.19,.95],[.15,1.1],[0,1.24]]),b],[mv(new THREE.SphereGeometry(.07,8,6),0,1.27,0),a]]);
    if(p==5){const q=[[lathe([...base(.95,.12),[.23,.98],[.2,1.03]]),b],[lathe([[.15,1.02],[.29,1.25],[.2,1.22],[0,1.27]]),a],[mv(new THREE.SphereGeometry(.08,8,6),0,1.33,0),a]];for(let i=0;i<7;i++){const t=i*Math.PI*2/7;q.push([mv(new THREE.SphereGeometry(.055,6,5),Math.cos(t)*.28,1.29,Math.sin(t)*.28),a])}return merge(q)}
    if(p==6)return merge([[lathe([...base(1.02,.13),[.24,1.05],[.2,1.1],[.27,1.32],[0,1.4]]),b],[mv(new THREE.BoxGeometry(.08,.32,.08),0,1.54,0),a],[mv(new THREE.BoxGeometry(.24,.08,.08),0,1.57,0),a]]);
    const h=new THREE.Shape();h.moveTo(-.2,0);h.lineTo(.2,0);h.quadraticCurveTo(.3,.4,.12,.68);h.lineTo(.08,.82);h.lineTo(0,.68);h.quadraticCurveTo(-.2,.62,-.36,.4);h.lineTo(-.3,.28);h.lineTo(-.1,.36);h.quadraticCurveTo(-.02,.25,-.2,0);
    const x=new THREE.ExtrudeGeometry(h,{depth:.16,bevelEnabled:true,bevelSize:.03,bevelThickness:.04,bevelSegments:1,curveSegments:5});x.translate(0,.2,-.08);x.rotateY(s>0?-Math.PI*.32:Math.PI*.68);return merge([[lathe([[0,0],[.36,0],[.36,.08],[.28,.15],[.25,.22],[0,.22]]),b],[x,b]])}
  const mat=new THREE.MeshPhongMaterial({vertexColors:true,shininess:55,specular:0x333333}),M={},dummy=new THREE.Matrix4();let sh=null;
  const im=(q,m,n)=>{const i=new THREE.InstancedMesh(q,m,n);i.frustumCulled=false;i.count=0;sc.add(i);return i};
    const flat=(q,col,op,n,y)=>{q.rotateX(-Math.PI/2);q.translate(0,y,0);return im(q,new THREE.MeshBasicMaterial({color:new THREE.Color(col).convertSRGBToLinear(),transparent:true,opacity:op,depthWrite:false}),n)};
  const hi=flat(new THREE.PlaneGeometry(1,1),'#e8bf6a',.8,2,.01),se=flat(new THREE.PlaneGeometry(1,1),'#ff7352',.95,1,.013),dots=flat(new THREE.CircleGeometry(.2,14),'#ff7352',1,400,.016),caps=flat(new THREE.PlaneGeometry(1,1),'#ff7352',.7,400,.014);
  /* reserva solo lo que esta batalla puede llegar a usar (un peón puede volverse dama) */
  function meshes(){for(const k in M){sc.remove(M[k]);M[k].geometry.dispose();M[k].dispose();delete M[k]}if(sh){sc.remove(sh);sh.geometry.dispose();sh.material.dispose();sh.dispose()}
    const n={};let all=0;for(let p of start)if(p){all++;if(Math.abs(p)==7)p=Math.sign(p);n[p]=(n[p]||0)+1}seg=all>1000?7:14;
    for(const s of[1,-1])for(let p=1;p<7;p++){const q=(n[p*s]||0)+(p==5?n[s]||0:0);if(q)M[p*s]=im(shape(p,s),mat,q+1)}
    sh=flat(new THREE.CircleGeometry(.44,seg),'#04191b',.42,all+2,.02)}
  const X=i=>i%C-C/2+.5,Zz=i=>R/2-.5-(i/C|0);
  const add=(m,x,y,z)=>{dummy.makeTranslation(x,y,z);m.setMatrixAt(m.count++,dummy)};
  function board(){meshes();if(grp){sc.remove(grp);grp.children.forEach(q=>{q.geometry.dispose();q.material.dispose()});tex.dispose()}
    grp=new THREE.Group();const u=Math.max(16,Math.floor(1024/Math.max(C,R))),k=document.createElement('canvas');k.width=C*u;k.height=R*u;const x=k.getContext('2d');for(let i=0;i<C*R;i++){x.fillStyle=cellCol(i);x.fillRect(i%C*u,(R-1-(i/C|0))*u,u,u)}
    tex=new THREE.CanvasTexture(k);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;const pl=new THREE.Mesh(new THREE.PlaneGeometry(C,R),new THREE.MeshBasicMaterial({map:tex}));pl.rotation.x=-Math.PI/2;
    const fr=new THREE.Mesh(new THREE.BoxGeometry(C+.7,.6,R+.7),new THREE.MeshPhongMaterial({color:new THREE.Color('#b9853a').convertSRGBToLinear()}));fr.position.y=-.32;grp.add(fr,pl);sc.add(grp);o.tx=o.tz=0}
  function draw(now){
    const w=stage.clientWidth,h=stage.clientHeight;if(c.dataset.s!=w+'x'+h){c.dataset.s=w+'x'+h;ren.setSize(w,h,false)}cam.aspect=w/h;
    for(const k in M)M[k].count=0;hi.count=se.count=dots.count=caps.count=sh.count=0;const e=anim?ease(now):1,put=(p,x,y,z)=>{const a=Math.abs(p);add(M[a==7?Math.sign(p):p],x,y,z);add(sh,x,0,z)};
    for(let i=0;i<C*R;i++)if(g[i]&&!(anim&&i==anim.t))put(g[i],X(i),0,Zz(i));
    if(anim){if(anim.c&&e<.8)put(anim.c,X(anim.t),0,Zz(anim.t));put(anim.p,X(anim.f)+(X(anim.t)-X(anim.f))*e,Math.sin(e*Math.PI)*.7,Zz(anim.f)+(Zz(anim.t)-Zz(anim.f))*e)}
    if(last&&!editing)last.forEach(i=>add(hi,X(i),0,Zz(i)));if(sel>=0){add(se,X(sel),0,Zz(sel));for(const m of moves)if(m>>14==sel){const t=m&16383;add(g[t]?caps:dots,X(t),0,Zz(t))}}
    for(const q of[...Object.values(M),hi,se,dots,caps,sh]){q.instanceMatrix.updateRange.count=q.count*16;q.instanceMatrix.needsUpdate=q.count>0}
    const f=Math.tan(cam.fov*Math.PI/360),D=Math.max((C+1.5)/2/(f*cam.aspect)*1.06,(R+1)/2/f*(.62+.38*Math.cos(o.ph)))*1.08/o.zoom+R*.2*Math.sin(o.ph);
    cam.position.set(o.tx+D*Math.sin(o.ph)*Math.sin(o.th),D*Math.cos(o.ph),o.tz+D*Math.sin(o.ph)*Math.cos(o.th));cam.lookAt(o.tx,0,o.tz);cam.updateProjectionMatrix();ren.render(sc,cam)}
  const ray=new THREE.Raycaster(),pln=new THREE.Plane(new THREE.Vector3(0,1,0),0),v=new THREE.Vector3();
  R3={o,board,draw,pick(x,y){ray.setFromCamera({x:x/stage.clientWidth*2-1,y:1-y/stage.clientHeight*2},cam);if(!ray.ray.intersectPlane(pln,v))return-1;const cc=Math.floor(v.x+C/2),r=Math.floor(R/2-v.z);return cc<0||r<0||cc>=C||r>=R?-1:r*C+cc}};
  c.addEventListener('webglcontextlost',()=>{R3=null;$('v3').disabled=true;view(2)});
  board();$('v3').disabled=false;if(cfg.view==3)view(3)}
{const s=document.createElement('script');s.src='libs/three.min.js';s.onload=()=>{try{init3()}catch(e){R3=null;view(2,1)}};document.head.append(s)}
function view(v,soft){if(v==3&&!R3)return;if(!soft)cfg.view=v;$('c3').classList.toggle('hide',v!=3);$('c2').classList.toggle('hide',v==3);$('v3').setAttribute('aria-pressed',v==3);$('v2').setAttribute('aria-pressed',v!=3);dirty=true;save()}
const is3=()=>R3&&!$('c3').classList.contains('hide');
function loop(now){if(anim&&now-anim.t0>=anim.dur){anim=null;dirty=true}if(dirty||anim){dirty=false;if(is3())R3.draw(now);else draw2(now)}drive();requestAnimationFrame(loop)}
new ResizeObserver(()=>dirty=true).observe(stage);

/* ===== 7. TOQUES ===== */
const pts=new Map();let moved=0,pd=0;
const zoom=k=>{if(is3())R3.o.zoom=Math.max(.6,Math.min(6,R3.o.zoom*k));else z2=Math.max(1,Math.min(8,z2*k));dirty=true};
stage.addEventListener('pointerdown',e=>{stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size==1)moved=0;else moved=99;pd=0});
stage.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);if(moved<9)return;
  if(pts.size==2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)zoom(d/pd);pd=d;if(is3()){const o=R3.o,k=Math.max(C,R)/stage.clientWidth/o.zoom*.6,c=Math.cos(o.th),s=Math.sin(o.th);o.tx=Math.max(-C/2,Math.min(C/2,o.tx-(dx*c+dy*s)*k));o.tz=Math.max(-R/2,Math.min(R/2,o.tz-(dy*c-dx*s)*k))}else{px+=dx/2;py+=dy/2}}
  else if(is3()){R3.o.th-=dx*.008;R3.o.ph=Math.max(.05,Math.min(1.35,R3.o.ph-dy*.006))}else if(z2>1){px+=dx;py+=dy}dirty=true});
const up=e=>{if(!pts.delete(e.pointerId))return;if(e.type=='pointerup'&&moved<9&&!pts.size){const b=stage.getBoundingClientRect();tap(e.clientX-b.left,e.clientY-b.top)}};
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
stage.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015))},{passive:false});
function tap(x,y){let i;if(is3())i=R3.pick(x,y);else{const q=geo2(),c=Math.floor((x-q.x)/q.s),r=R-1-Math.floor((y-q.y)/q.s);i=c<0||r<0||c>=C||r>=R?-1:r*C+c}
  if(i<0)return;
  if(editing){const b=Math.abs(brush)==1&&cfg.dbl?brush*7:brush;start[i]=start[i]==b?0:b;custom=start.slice();newGame(start.slice());return}
  if(over||!human())return;const m=moves.find(m=>m>>14==sel&&(m&16383)==i);if(m!==undefined){playing=true;apply(m);return}
  sel=g[i]*turn>0&&moves.some(m=>m>>14==i)?i:-1;dirty=true}

/* ===== 8. CONTROLES ===== */
const WHY={todo:'capturaron todas las piezas rivales',mate:'jaque mate',rey:'capturaron al rey',peon:'un peón llegó al final'},DRAW={ahogado:'rey ahogado',bloqueo:'nadie puede mover',rep:'posición repetida tres veces','100':'demasiados turnos sin capturas',vacio:''};
function ui(){
  const n=[0,0],hp=[0,0];for(const p of g)if(p){n[p>0?0:1]++;const a=Math.abs(p);if(a==1||a==7)hp[p>0?0:1]=1}
  $('nw').textContent=n[0];$('nb').textContent=n[1];$('mv').textContent=mvs[0]+mvs[1];
  $('turn').textContent=over||!plies?'movimientos':'turno: '+(turn>0?'claras':'oscuras');
  const m=$('msg');let t='';if(over)t=over.why=='vacio'?'Faltan piezas: cada bando necesita al menos una.':over.win?`Ganan las ${over.win>0?'claras':'oscuras'} en ${mvs[over.win>0?0:1]} movimientos: ${WHY[over.why]}.`:`Empate: ${DRAW[over.why]}.`;
  else if(editing)t='Toca una casilla para poner o quitar la pieza elegida.';else if(human()&&sel<0&&plies<2)t='Te toca: elige una pieza y luego su destino.';
  m.textContent=t;m.classList.toggle('hide',!t);
  $('play').textContent=editing?'Terminar':over&&over.why!='vacio'?'Repetir':playing?'Pausar':plies?'Continuar':'Iniciar';$('play').disabled=!editing&&over?.why=='vacio';$('step').disabled=!!over||editing||human();$('back').disabled=!hist.length;dirty=true;save()}
function form(){
  $('armies').innerHTML=[0,1].map(s=>`<div class="army"><h3>${s?'Oscuras':'Claras'}</h3>${ORD.map(p=>`<div class="pc"><label for="n${s}${p}">${NAME[p]}</label><input id="n${s}${p}" type="number" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" min="0" placeholder="0" autocomplete="off" data-s="${s}" data-p="${p}"></div>`).join('')}<label for="w${s}" class="hide">Quién juega</label><select id="w${s}" aria-label="Quién juega ${s?'oscuras':'claras'}">${LV.map(l=>`<option value="${l[0]}">${l[1]}</option>`).join('')}</select></div>`).join('');
  $('presets').innerHTML=PRE.map((p,i)=>`<button data-i="${i}">${p[0]}</button>`).join('');
  $('pal').innerHTML=[1,-1].map(s=>ORD.map(p=>`<button class="${s>0?'l':'d'}" data-b="${p*s}" aria-label="${NAME[p]} ${s>0?'claras':'oscuras'}">${GL[p]}</button>`).join('')+(s>0?'<button data-b="0" aria-label="Borrar" style="font:500 14px Rubik,sans-serif">Borrar</button>':'')).join('')}
function sync(){for(const s of[0,1]){for(const p of ORD){const n=$('n'+s+p),v=cfg.a[s][p];if(n!=document.activeElement||+n.value>v)n.value=v||''}$('w'+s).value=cfg.who[s]}for(const k of['cols','rows','first','promo','dbl','speed'])$(k).value=cfg[k];$('auto').value=cfg.auto?1:0;document.querySelectorAll('.man').forEach(e=>e.classList.toggle('hide',!!cfg.auto));
  document.querySelectorAll('#presets button').forEach((b,i)=>b.setAttribute('aria-pressed',!custom&&''+PRE[i][1]+PRE[i][2]==''+cfg.a[0]+cfg.a[1]));document.querySelectorAll('#pal button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.b==brush))}
function pawns(){hasP=[0,1].map(s=>+start.some(p=>{p*=s?-1:1;return p==1||p==7}))}
const baseNew=newGame;newGame=function(k){start=k||place();pawns();baseNew(start)};
function rebuild(){custom=null;newGame();sync()}
const LIM='Toca una casilla y escribe la cantidad con el teclado.';
function setN(s,p,v){const a=cfg.a[s],rest=sum(a)-a[p];const q=Math.floor(+v)||0;a[p]=Math.max(0,Math.min(MAX-rest,q));rebuild();if(q>MAX-rest){$('lim').textContent=`Máximo ${MAX.toLocaleString('es-MX')} piezas por bando; dejé las que caben.`}else $('lim').textContent=LIM}
form();
for(const k of['focusin','click'])$('armies').addEventListener(k,e=>{if(e.target.tagName=='INPUT')e.target.select()});
$('clear').addEventListener('click',()=>{cfg.a=[[0,0,0,0,0,0,0],[0,0,0,0,0,0,0]];rebuild()});
/* se aplica mientras escribes, para que Iniciar use siempre lo último */
$('armies').addEventListener('input',e=>{const t=e.target;if(t.tagName=='INPUT')setN(+t.dataset.s,+t.dataset.p,t.value)});
$('armies').addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.tagName=='INPUT')e.target.blur()});
$('armies').addEventListener('change',e=>{const t=e.target;if(t.tagName=='SELECT'){cfg.who[+t.id[1]]=t.value;job++;busy=false;sel=-1;ui()}else sync()});
$('presets').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const p=PRE[b.dataset.i];cfg.a=[p[1].slice(),p[2].slice()];cfg.promo=p[3];cfg.dbl=p[4];cfg.auto=1;edit(false);rebuild();stage.scrollIntoView({block:'nearest'})});
$('auto').addEventListener('change',e=>{cfg.auto=+e.target.value;cfg.cols=C;cfg.rows=R;rebuild()});
for(const k of['cols','rows'])$(k).addEventListener('change',e=>{cfg[k]=Math.max(6,Math.min(100,Math.floor(+e.target.value)||8));rebuild()});
$('first').addEventListener('change',e=>{cfg.first=+e.target.value;newGame(start.slice())});
$('promo').addEventListener('change',e=>{cfg.promo=e.target.value;newGame(start.slice())});
$('dbl').addEventListener('change',e=>{cfg.dbl=+e.target.value;newGame(start.map(p=>Math.abs(p)==1||Math.abs(p)==7?Math.sign(p)*(cfg.dbl?7:1):p))});
$('speed').addEventListener('change',e=>{cfg.speed=+e.target.value;save()});
$('pal').addEventListener('click',e=>{const b=e.target.closest('button');if(b){brush=+b.dataset.b;sync()}});
function edit(v){editing=v;$('edit').setAttribute('aria-pressed',v);$('edit').textContent=v?'Terminar edición':'Editar tablero';$('pal').classList.toggle('hide',!v)}
$('edit').addEventListener('click',()=>{edit(!editing);if(editing)newGame(start.slice());else ui();stage.scrollIntoView({block:'nearest'})});
$('play').addEventListener('click',()=>{if(editing){edit(false);ui();return}if(over)newGame(start.slice());playing=!playing;if(!playing){job++;busy=false}ui()});
$('step').addEventListener('click',()=>{playing=false;job++;busy=false;once=true;ui()});
$('back').addEventListener('click',()=>{back();while(hist.length&&!human()&&cfg.who.includes('0'))back()});
$('reset').addEventListener('click',()=>newGame(start.slice()));
$('v3').addEventListener('click',()=>view(3));$('v2').addEventListener('click',()=>view(2));

/* ===== 9. GUARDADO ===== */
const state=()=>({cfg,C,R,start:[...start],custom:custom?1:0,g:[...g],turn,mvs,plies});
let sT=0;function save(){clearTimeout(sT);sT=setTimeout(()=>{try{localStorage.setItem('batallas1',JSON.stringify(state()))}catch(e){}},400)}
function boot(d){let s=d&&d.cfg?d:null;if(!s)try{s=JSON.parse(localStorage.getItem('batallas1'))}catch(e){}
  try{if(s?.cfg){const old=!s.cfg.v;Object.assign(cfg,s.cfg);if(old)cfg.promo='queen';if(s.custom)custom=s.start;newGame();if(s.start.length==s.C*s.R){C=s.C;R=s.R;newGame(Int8Array.from(s.start));if(s.plies){g=Int8Array.from(s.g);turn=s.turn;mvs=s.mvs;plies=s.plies;seen={};over=null;load();judge();ui()}}}else newGame()}catch(e){newGame()}
  sync();if(R3&&cfg.view==3)view(3);requestAnimationFrame(loop)}
const hot=window.claude?.hot;hot?.snapshot?.(state);if(hot?.ready)hot.ready(boot);else boot(hot?.data);
}
