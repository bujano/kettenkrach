const E=require('./engine.js');
let L=[],W={},crash=0;
for(let s=1;s<=150;s++){const n=2+s%5;const g={seed:s*7919,map:s%6,tm:s%3==0&&n>3,seats:Array.from({length:n},(_,i)=>({lv:s%20+1,u:[s%6,i%6,(s+i)%6,i%5,s%5]}))};
 const A=E.create(g),log=[];let maxT=0;
 while(A.phase!=='over'){const a=E.think(A,s%3);log.push(a);W[a.split(',')[0]]=(W[a.split(',')[0]]||0)+1;E.act(A,a);while(A.phase==='run'){E.step(A);maxT=Math.max(maxT,A.t)}A.ev=[];
  for(const T of A.tanks)if(!Number.isFinite(T.x+T.y+T.hp))throw 'nan '+s;}
 const B=E.create(g);for(const a of log){E.act(B,a);E.finish(B)}
 if(JSON.stringify(A)!==JSON.stringify(B))crash++;
 L.push([n,A.turn,A.round,maxT,log.join(';').length]);}
console.log('mismatch',crash,'weapons',W);
for(let n=2;n<7;n++){const q=L.filter(l=>l[0]==n);console.log(n,'avg turns',q.reduce((a,b)=>a+b[1],0)/q.length,'max turns',Math.max(...q.map(x=>x[1])),'maxsteps',Math.max(...q.map(x=>x[3])),'loglen',Math.max(...q.map(x=>x[4])))}
// every weapon solo
for(let w=0;w<E.WEAPONS.length;w++){const S=E.create({seed:5,map:0,seats:[{lv:30},{lv:30}]});E.act(S,`${w},${S.tanks[0].ang},70,${Math.round(S.tanks[0].x)}`);let t=0,ev={};while(S.phase=='run'){E.step(S);t++;for(const e of S.ev)ev[e.e]=(ev[e.e]||0)+1;S.ev=[]}console.log(E.WEAPONS[w].name,t,JSON.stringify(ev),S.tanks.map(t=>t.hp))}
