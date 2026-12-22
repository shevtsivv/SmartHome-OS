// Orthographic projection. Y is height, positive Z faces the viewer.
const canvas=document.querySelector('#model'),ctx=canvas.getContext('2d')
let yaw=-.52, pitch=.36, hits=[], drag=null
function turn(dir){
  if(dir) yaw+=dir*Math.PI/4
  else {yaw=-.52;pitch=.36}
  drawHome()
}
function drawHome(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w)return
 const d=Math.min(devicePixelRatio,3)
 canvas.width=w*d;canvas.height=h*d
 ctx.scale(d,d)
 const c=Math.cos(yaw),s=Math.sin(yaw),a=level?1.12:pitch
 const k=Math.min(w/14,h/(level?10:9.8))
 const faces=[]
 function project([x,y,z]){
   const q=z*c-x*s
   return [w/2+k*(x*c+z*s),h*.51+k*(q*Math.sin(a)-(y-(level?.28:2.15))*Math.cos(a)),q*Math.cos(a)+y*Math.sin(a)]
 }
 function face(points,color,id=-1){
   const p=points.map(project)
   faces.push({p,color,id,depth:p.reduce((sum,v)=>sum+v[2],0)/p.length})
 }
 function wall(x,z,dx,dz,b,t,color,id){
   face([[x,b,z],[x+dx,b,z+dz],[x+dx,t,z+dz],[x,t,z]],color,id)
 }
 function top(x,z,y,W,D,color,id){
   face([[x,y,z],[x+W,y,z],[x+W,y,z+D],[x,y,z+D]],color,id)
 }
 hits=[]
 ctx.save();ctx.translate(w/2,h*.51+k*(level?.2:2.15*Math.cos(a)));ctx.scale(1,.4)
 let shadow=ctx.createRadialGradient(0,0,0,0,0,6.8*k)
 shadow.addColorStop(0,'#13274877');shadow.addColorStop(1,'#15295000')
 ctx.fillStyle=shadow;ctx.fillRect(-7*k,-7*k,14*k,14*k);ctx.restore()
 if(!level){
   // Snow terrace and entrance paving, behind the building.
   const slab=(x,z,w,d,color)=>{
     ctx.beginPath()
     for(const [u,v] of [[x,z],[x+w,z],[x+w,z+d],[x,z+d]]){
       const [px,py]=project([u,-.03,v]);ctx.lineTo(px,py)
     }
     ctx.closePath();ctx.fillStyle=color;ctx.fill()
   }
   slab(-5.25,-4,10.5,8,'#ecf3fd')
   for(let j=0;j<4;j++)slab(-1.1,3+j*.24,2.2,.2,'#acb9c7')
   for(const [x,z,H] of [[-4.55,2,2.5],[-4.65,.6,1.9],[4.62,-2.5,2.9],[4.6,-1,1.5]]){
     for(let i=0;i<4;i++){
       const r=.62-i*.105,y=i*H*.2
       for(let j=0;j<10;j++){
         const edge=n=>[x+r*Math.sin(n*Math.PI/5),y,z+r*Math.cos(n*Math.PI/5)]
         face([edge(j),edge(j+1),[x,y+H*.4,z]],i===3?'#bcd4d8':j%2?'#285052':'#376460')
       }
     }
   }
 }
 const labels=[]
 for(let i=0;i<8;i++){
   if(level&&Math.floor(i/4)!==level-1)continue
   const x=i%2?0:-4,z=i%4<2?0:-3,y=level?0:Math.floor(i/4)*2
   const on=state.lights[i],glass=on?'#ffcb79':'#395877'
   if(level){
     top(x,z,0,4,3,on?'#ffdfa4':'#c7d7e9',i)
     wall(x,z,4,0,0,.3,'#748699',i);wall(x,z,0,3,0,.3,'#627891',i)
     labels.push([project([x+2,.15,z+1.5]),i])
     continue
   }
   function facade(X,Z,dx,dz){
     function strip(l,r,b,t,color){wall(X+l*dx,Z+l*dz,(r-l)*dx,(r-l)*dz,y+b,y+t,color,i)}
     strip(0,1,0,.22,'#f3efe9');strip(0,1,1.75,2,'#e8edf2')
     for(let j=0;j<6;j++){
       let l=j/6,r=(j+1)/6
       if(j===0||j===5){strip(l,r,.22,1.75,j?'#a47755':'#e4dbce');continue}
       strip(l,l+.019,.22,1.75,'#253748')
       strip(l+.019,r,.22,.46,on?'#de934e':'#284053')
       strip(l+.019,r,.46,1.5,glass)
       strip(l+.019,r,.46,.49,'#657684')
       strip(l+.019,r,1.5,1.75,on?'#fff0bd':'#62819b')
     }
   }
   if((z===0)===(c>0))facade(x,z===0?3:-3,4,0)
   if((x===0)===(s<0))facade(x===0?4:-4,z,0,3)
 }
 if(!level){
   const edge=s<0?4:-4
   face([[edge,4,-3],[edge,5.6,0],[edge,4,3]],'#ad8061')
   for(const sign of [-1,1]){
     if(Math.sin(a)+sign*c*.53*Math.cos(a)<0)continue
     const roof=(x,t)=>[x,5.68-t*1.68,sign*t*3.25]
     for(let j=0;j<14;j++)for(let b=0;b<5;b++){
       const x=-4.2+j*.6,t=b/5
       face([roof(x,t),roof(x+.6,t),roof(x+.6,t+.2),roof(x,t+.2)],j>2&&j<11&&b>0&&b<4?'#244b77':'#384659')
     }
   }
 }
 faces.sort((u,v)=>u.depth-v.depth)
 for(const {p,color,id} of faces){
   const path=new Path2D()
   p.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath()
   ctx.fillStyle=color;ctx.fill(path);ctx.strokeStyle='#162e472b';ctx.lineWidth=.8;ctx.stroke(path)
   hits.push([path,id])
 }
 ctx.textAlign='center';ctx.font='600 '+Math.min(17,w/27)+'px system-ui'
 for(const [[x,y],id] of labels){
   ctx.fillStyle='#152039';ctx.fillText(rooms[id],x,y,k*3)
   ctx.fillText(state.lights[id]?'☀':'○',x,y+20)
 }
}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false}
}
canvas.onpointermove=e=>{
 if(!drag)return
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>5)drag.moved=true
 if(!drag.moved)return
 yaw=drag.yaw+dx*5/canvas.clientWidth
 pitch=Math.max(.12,Math.min(.83,drag.pitch+dy*.006))
 drawHome()
}
canvas.onpointercancel=()=>drag=null
canvas.onpointerup=e=>{
 const tap=drag&&!drag.moved;drag=null
 if(!tap)return
 const r=canvas.getBoundingClientRect()
 const hit=hits.slice().reverse().find(([path])=>ctx.isPointInPath(path,(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height))
 if(hit&&hit[1]>=0)flip(hit[1])
}
window.addEventListener('resize',drawHome)
