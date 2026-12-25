import {Fresco,flow,type Dab,type Pigment} from '../../src/art/fresco'

// What the people of the lake painted on three walls, a thousand years ago: how
// she came, how she was sung to sleep, and what they built then. It is all true.
// Whoever reads it today takes it for bad drawing.
const wide=1.72
const person=(f:Fresco,x:number,y:number,s:number,robe:Pigment,arms:'up'|'carry'|'play'|'point'='up',turn=1)=>{
   f.shape([[x-.030*s,y],[x-.022*s,y-.062*s],[x,y-.085*s],[x+.022*s,y-.062*s],[x+.030*s,y]],robe,{sharp:true,thick:.006})
   const a=y-.066*s
   if(arms==='up')f.stroke([[x-.018*s,a],[x-.046*s,a-.045*s]],'soot',.008*s,true).stroke([[x+.018*s,a],[x+.046*s,a-.045*s]],'soot',.008*s,true)
   if(arms==='point')f.stroke([[x,a],[x+.062*s*turn,a-.030*s]],'soot',.008*s,true)
   if(arms==='play')f.stroke([[x,a],[x+.050*s*turn,a+.012*s]],'soot',.008*s,true).stroke([[x,a],[x+.045*s*turn,a-.020*s]],'soot',.008*s,true)
   if(arms==='carry'){f.stroke([[x-.018*s,a],[x-.022*s,a-.05*s]],'soot',.008*s,true).stroke([[x+.018*s,a],[x+.022*s,a-.05*s]],'soot',.008*s,true);f.shape([[x-.040*s,a-.050*s],[x-.040*s,a-.095*s],[x+.040*s,a-.095*s],[x+.040*s,a-.050*s]],'sand',{sharp:true,thick:.006})}
   f.dot(x,y-.108*s,.021*s,'rose','soot',.006)
}
const tree=(f:Fresco,x:number,y:number,s:number)=>{f.stroke([[x,y],[x+.006,y-.09*s]],'rust',.018*s);for(const [a,b,r] of [[-.045,-.12,.045],[.045,-.125,.042],[0,-.165,.052]] as const)f.dot(x+a*s,y+b*s,r*s,'grape','plum',.006)}
const note=(f:Fresco,x:number,y:number,s=1)=>{f.dot(x,y,.013*s,'rust','',0);f.stroke([[x+.012*s,y],[x+.013*s,y-.055*s],[x+.036*s,y-.044*s]],'rust',.007*s,true)}
const crest=(f:Fresco,x:number,y:number,s:number,lean=0)=>{for(const [a,l] of [[-.9,.10],[-.45,.13],[0,.145],[.45,.13],[.9,.10]] as const){const b=a+lean,c=Math.sin(b),d=-Math.cos(b);f.shape([[x,y],[x+(c*.5-d*.16)*l*s,y+(d*.5+c*.16)*l*s],[x+c*l*s,y+d*l*s],[x+(c*.5+d*.16)*l*s,y+(d*.5-c*.16)*l*s]],'leaf',{thick:.006})}for(const [a,b] of [[-.03,.0],[.02,.012],[-.005,.03]] as const)f.dot(x+a*s,y+b*s,.022*s,'plum','soot',.005)}
const lake=(f:Fresco,y:number,h:number)=>{f.shape([[0,y],[wide,y],[wide,y+h],[0,y+h]],'lake',{sharp:true,edge:''});for(let j=0;j<3;j++)f.stroke(Array.from({length:19},(_,i)=>[i*wide/18,y+h*(.2+.3*j)+.012*Math.sin(i*2.2+j)] as Dab),j%2?'chalk':'night',.006)}

/** She comes over the hills. Whoever is small runs to see. */
export function arrival(){
   const f=new Fresco(wide)
   f.dot(1.50,.26,.095,'ochre','rust',.012);for(let i=0;i<14;i++){const a=i/14*Math.PI*2;f.stroke([[1.50+Math.cos(a)*.12,.26+Math.sin(a)*.12],[1.50+Math.cos(a)*.16,.26+Math.sin(a)*.16]],'rust',.010,true)}
   f.shape([[0,.80],[.3,.74],[.62,.79],[1.0,.73],[1.36,.79],[wide,.75],[wide,.88],[0,.88]],'ochre',{edge:'rust'})
   for(const [x,s] of [[.30,.8],[.72,1],[.98,.75]] as const)tree(f,x,.82,s)
   // Tail, belly, neck: all one line, and four legs like columns.
   for(const [x,far] of [[.46,1],[.92,1],[.36,0],[.84,0]] as const)f.shape([[x-.045,.50],[x-.050,.70],[x-.058,.835],[x+.058,.835],[x+.048,.70],[x+.050,.50]],far?'#54683a':'leaf',{sharp:true})
   f.shape([[.03,.64],[.10,.62],[.20,.50],[.32,.38],[.56,.31],[.80,.34],[.95,.30],[1.04,.20],[1.12,.145],[1.24,.15],[1.31,.20],[1.30,.245],[1.18,.26],[1.10,.30],[1.05,.42],[.94,.54],[.74,.61],[.46,.60],[.28,.60],[.16,.68],[.07,.685]],'grape')
   f.shape([[.34,.56],[.56,.52],[.78,.54],[.94,.50],[.74,.602],[.46,.594]],'#c7c06a',{edge:''})
   for(let i=0;i<9;i++){const x=.26+i*.068;f.stroke([[x,.47+.02*Math.sin(i*2)],[x+.022,.455+.02*Math.sin(i*2)],[x+.040,.475+.02*Math.sin(i*2)]],'plum',.007)}
   crest(f,1.10,.185,.72,-.35);f.dot(1.175,.185,.020,'chalk','soot',.006);f.dot(1.180,.187,.007,'soot','',0);f.stroke([[1.20,.232],[1.26,.225],[1.305,.215]],'soot',.007)
   for(const [x,r,a,t] of [[1.24,'rust','point',-1],[1.36,'night','up',1],[1.47,'plum','point',-1],[1.56,'leaf','up',1]] as const)person(f,x,.835,1.05,r,a,t)
   return f.border(.02,.055,'rust','step').border(.92,.055,'plum','tooth')
}
/** She lies down in the water, and they beat a drum until she sleeps. */
export function lullaby(){
   const f=new Fresco(wide)
   f.shape([[1.30,.10],[1.40,.12],[1.46,.20],[1.44,.30],[1.34,.35],[1.40,.27],[1.40,.18]],'chalk',{edge:'night'})
   for(const [x,y] of [[.16,.16],[.36,.24],[.62,.13],[.96,.20],[1.16,.12],[1.58,.42]] as const)for(const a of [0,1.05,2.1])f.stroke([[x-Math.cos(a)*.020,y-Math.sin(a)*.020],[x+Math.cos(a)*.020,y+Math.sin(a)*.020]],'night',.005,true)
   lake(f,.66,.22)
   // A hill with a face. Grass has begun to grow on it.
   f.shape([[.20,.72],[.30,.52],[.46,.38],[.64,.35],[.82,.40],[.96,.54],[1.04,.61],[1.18,.585],[1.30,.60],[1.36,.65],[1.34,.70],[1.10,.715],[.70,.73],[.40,.73]],'grape')
   f.shape([[.27,.58],[.36,.455],[.47,.375],[.64,.345],[.82,.395],[.90,.47],[.80,.455],[.70,.50],[.60,.44],[.50,.51],[.40,.485]],'leaf',{thick:.007})
   for(const x of [.42,.55,.68,.78])f.stroke([[x-.018,.365+Math.abs(x-.63)*.16],[x-.006,.315+Math.abs(x-.63)*.16]],'leaf',.007,true).stroke([[x,.365+Math.abs(x-.63)*.16],[x+.016,.32+Math.abs(x-.63)*.16]],'leaf',.007,true)
   f.stroke([[.20,.72],[.12,.70],[.075,.64],[.10,.585],[.14,.60]],'soot',.040);f.stroke([[.20,.72],[.12,.70],[.075,.64],[.10,.585],[.14,.60]],'grape',.026)
   crest(f,1.075,.585,.8,-.5);f.stroke([[1.15,.625],[1.175,.640],[1.20,.625]],'soot',.008);f.stroke([[1.28,.632],[1.30,.625]],'soot',.007)
   for(const [x,y,s] of [[1.33,.53,1.1],[1.40,.46,.9],[1.46,.40,.7]] as const)f.stroke([[x-.014*s,y-.014*s],[x+.014*s,y-.014*s],[x-.014*s,y+.014*s],[x+.014*s,y+.014*s]],'night',.006*s,true)
   f.shape([[0,.86],[.4,.83],[.9,.85],[1.4,.83],[wide,.86],[wide,.92],[0,.92]],'ochre',{edge:'rust'})
   // The drum, and those who play it.
   f.shape([[.735,.80],[.75,.875],[.93,.875],[.945,.80]],'rust',{sharp:true});f.shape([[.735,.80],[.79,.782],[.89,.782],[.945,.80],[.89,.818],[.79,.818]],'chalk')
   for(const x of [.78,.84,.90])f.stroke([[x-.02,.825],[x,.868],[x+.02,.825]],'chalk',.006,true)
   person(f,.67,.885,1.1,'night','play');person(f,1.01,.885,1.1,'plum','play',-1);person(f,.50,.88,1,'leaf','up');person(f,1.19,.88,1,'rust','up')
   for(const [x,y,s] of [[.60,.76,1],[.86,.72,1.1],[1.05,.76,.9],[.36,.80,.8],[1.36,.78,.9]] as const)note(f,x,y,s)
   return f.border(.02,.055,'night','wave').border(.935,.045,'rust','step')
}
/** And then they built her a house, because she had been good to them. */
export function temple(){
   const f=new Fresco(wide)
   for(let i=0;i<11;i++){const a=Math.PI*(1+i/10);f.stroke([[.80+Math.cos(a)*.36,.34+Math.sin(a)*.24],[.80+Math.cos(a)*.50,.34+Math.sin(a)*.34]],'ochre',.016)}
   lake(f,.70,.20)
   f.shape([[.26,.80],[.36,.60],[.52,.47],[.80,.42],[1.08,.47],[1.24,.60],[1.34,.80]],'leaf')
   // Cut open, so that one sees what is inside.
   f.shape([[.46,.80],[.52,.64],[.66,.565],[.80,.55],[.94,.565],[1.08,.64],[1.14,.80]],'plum',{edge:'night'})
   f.shape([[.80,.785],[.715,.70],[.72,.645],[.765,.632],[.80,.665],[.835,.632],[.88,.645],[.885,.70]],'rust',{edge:'soot'});for(const k of [1.35,1.75])f.stroke(flow([[.80-.10*k,.64],[.80-.115*k,.70],[.80-.085*k,.76]]),'rose',.007,true).stroke(flow([[.80+.10*k,.64],[.80+.115*k,.70],[.80+.085*k,.76]]),'rose',.007,true)
   // A tail on the left, a head on the right, and bubbles over it.
   f.stroke([[.29,.80],[.20,.82],[.11,.79],[.075,.73],[.10,.685]],'soot',.046);f.stroke([[.29,.80],[.20,.82],[.11,.79],[.075,.73],[.10,.685]],'grape',.031)
   f.shape([[1.29,.80],[1.35,.735],[1.44,.715],[1.56,.74],[1.60,.785],[1.55,.83],[1.40,.845]],'grape');crest(f,1.40,.725,.62,-.35);f.stroke([[1.45,.765],[1.47,.777],[1.49,.765]],'soot',.008)
   for(const [x,y,r] of [[1.60,.70,.012],[1.625,.645,.016],[1.60,.585,.010]] as const)f.dot(x,y,r,'chalk','night',.005)
   // The house, four fires before it, and a stair.
   for(const [w,a,b] of [[.21,.43,.345],[.155,.345,.275],[.10,.275,.215]] as const)f.shape([[.80-w,a],[.80-w*.96,b],[.80+w*.96,b],[.80+w,a]],'chalk',{sharp:true})
   f.shape([[.762,.43],[.765,.36],[.835,.36],[.838,.43]],'night',{sharp:true});tree(f,.80,.222,.72)
   for(const x of [.63,.70,.90,.97])f.stroke([[x,.425],[x,.395]],'soot',.010,true).shape([[x-.014,.39],[x-.004,.35],[x+.004,.365],[x+.014,.39],[x,.402]],'ochre',{edge:'rust',thick:.005})
   for(let i=0;i<6;i++)f.stroke([[1.02+i*.040,.47+i*.055],[1.055+i*.040,.47+i*.055]],'chalk',.012,true)
   for(const [x,y,r] of [[1.10,.515,'rust'],[1.19,.625,'night'],[.50,.485,'rust'],[.40,.575,'plum']] as const)person(f,x,y,.95,r,'carry')
   return f.border(.02,.055,'plum','tooth').border(.925,.05,'rust','wave')
}
export const frescoes=[arrival,lullaby,temple] as const
export {wide}
