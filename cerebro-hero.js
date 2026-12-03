/* ICON — cérebro low-poly procedural. Malha única, faces invisíveis. */
(() => {
  'use strict';
  const hero=document.querySelector('.hero'), holder=document.querySelector('#brain-model');
  if(!hero||!holder||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let THREE,renderer,scene,camera,brain,observer,resizeObserver,frame=0,visible=false,started=false,dead=false;
  const pointer={x:0,y:0,active:false}, smooth={x:0,y:0};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  function geometry(){
    // Superfície fundida: hemisférios, região temporal, cerebelo e tronco.
    const nx=16,ny=10,nz=13,lo=[-1.65,-1.62,-1.95],hi=[1.65,1.36,1.90];
    const steps=[(hi[0]-lo[0])/nx,(hi[1]-lo[1])/ny,(hi[2]-lo[2])/nz];
    const oval=(x,y,z,cx,cy,cz,rx,ry,rz)=>
      (Math.hypot((x-cx)/rx,(y-cy)/ry,(z-cz)/rz)-1)*Math.min(rx,ry,rz);
    const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
    const field=(x,y,z)=>{
      let d=smin(
        oval(x,y,z,-.49,.16,.04,.77,.91,1.52),
        oval(x,y,z,.49,.16,.04,.77,.91,1.52),.17);
      d=smin(d,oval(x,y,z,-.47,.43,-.04,.70,.70,1.27),.34);
      d=smin(d,oval(x,y,z,.47,.43,-.04,.70,.70,1.27),.34);
      d=smin(d,oval(x,y,z,-.74,-.40,.37,.44,.35,.72),.21);
      d=smin(d,oval(x,y,z,.74,-.40,.37,.44,.35,.72),.21);
      d=smin(d,oval(x,y,z,0,-.81,-.94,.70,.33,.48),.32);
      d=smin(d,oval(x,y,z,0,-.88,-.62,.32,.33,.43),.32);
      d=smin(d,oval(x,y,z,0,-1.23,-.46,.16,.34,.20),.20);
      const mask=clamp((y+.62)*2.2,0,1);
      // Fissura longitudinal real: subtrai uma fenda estreita da porção
      // superior do volume, mantendo conexão orgânica na base.
      const fissureWidth=.040+.016*clamp((y+.06)*1.15,0,1);
      const fissure=Math.max(Math.abs(x)-fissureWidth,-.10-y,Math.abs(z)-1.38);
      d=Math.max(d,-fissure);
      // Suaviza visualmente os lábios da fissura nos dois hemisférios.
      const groove=Math.exp(-x*x/.030)*clamp((y+.03)*2.1,0,1)*.022;
      const folds=(Math.sin(z*12+y*10+Math.sin(x*5)*1.8)*Math.cos(x*12-y*6)*.025+
          Math.sin(z*20-x*7+y*3)*.012+Math.cos(x*17+z*8-y*11)*.011)*mask;
      return d+groove+folds+Math.sin(y*33+z*3)*.010*(1-mask)*clamp((-z-.34)*2.8,0,1);
    };
    const gx=nx+1,gy=ny+1,gz=nz+1;
    const id=(i,j,k)=>(k*gy+j)*gx+i, vals=new Float32Array(gx*gy*gz);
    for(let k=0;k<gz;k++)for(let j=0;j<gy;j++)for(let i=0;i<gx;i++)
      vals[id(i,j,k)]=field(lo[0]+i*steps[0],lo[1]+j*steps[1],lo[2]+k*steps[2]);
    const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
    const tets=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
    const verts=[],indices=[],lookup=new Map();
    const add=p=>{
      const key=p.map(v=>Math.round(v*100000)).join(',');
      let v=lookup.get(key);
      if(v===undefined){v=verts.length/3;lookup.set(key,v);verts.push(...p);}
      return v;
    };
    const vertex=(a,b,va,vb)=>{
      const t=clamp(va/(va-vb),0,1);
      return a.map((v,i)=>v+(b[i]-v)*t);
    };
    const triangle=(a,b,c)=>indices.push(add(a),add(b),add(c));
    for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const pts=corners.map(([a,b,c])=>[lo[0]+(i+a)*steps[0],lo[1]+(j+b)*steps[1],lo[2]+(k+c)*steps[2]]);
      const v=corners.map(([a,b,c])=>vals[id(i+a,j+b,k+c)]);
      for(const tet of tets){
        const inside=tet.filter(n=>v[n]<0),outside=tet.filter(n=>v[n]>=0);
        if(!inside.length||!outside.length)continue;
        const cross=(a,b)=>vertex(pts[a],pts[b],v[a],v[b]);
        if(inside.length===1){const a=inside[0];triangle(cross(a,outside[0]),cross(a,outside[1]),cross(a,outside[2]));}
        else if(inside.length===3){const a=outside[0];triangle(cross(a,inside[0]),cross(a,inside[2]),cross(a,inside[1]));}
        else{
          const [a,b]=inside,[c,d]=outside;
          const ac=cross(a,c),ad=cross(a,d),bc=cross(b,c),bd=cross(b,d);
          triangle(ac,ad,bc);triangle(bc,ad,bd);
        }
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    g.setIndex(indices);
    g.computeBoundingBox();
    // Mantém o cérebro inteiro centralizado, incluindo o tronco.
    const center=g.boundingBox.getCenter(new THREE.Vector3());
    g.translate(-center.x,-center.y,-center.z);
    g.computeBoundingSphere();
    return g;
  }
  function resize(){
    if(!renderer||!camera)return;
    const w=holder.clientWidth,h=holder.clientHeight;if(w<2||h<2)return;
    const r=brain.userData.radius||2;
    const aspect=w/h,halfHeight=Math.max(r*1.32,r*1.32/aspect);
    camera.left=-halfHeight*aspect;camera.right=halfHeight*aspect;
    camera.top=halfHeight;camera.bottom=-halfHeight;
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  let last=0;
  function tick(now){
    frame=0;
    if(!visible||document.hidden||dead)return;
    const dt=Math.min((now-last)/1000||.016,.05);last=now;
    const k=1-Math.exp(-3*dt);
    smooth.x+=( (pointer.active?pointer.x:0)-smooth.x)*k;
    smooth.y+=( (pointer.active?pointer.y:0)-smooth.y)*k;
    brain.rotation.y+=(-.28+smooth.x*.30-brain.rotation.y)*k;
    brain.rotation.x+=(.08-smooth.y*.19-brain.rotation.x)*k;
    brain.position.y=Math.sin(now*.0007)*.025;
    renderer.render(scene,camera);
    holder.classList.add('is-webgl-ready');
    frame=requestAnimationFrame(tick);
  }
  function start(){if(started&&visible&&!document.hidden&&!frame&&!dead){last=0;frame=requestAnimationFrame(tick);}}
  function stop(){if(frame)cancelAnimationFrame(frame);frame=0;}
  function move(e){
    if(e.pointerType==='touch')return;
    const r=hero.getBoundingClientRect();
    pointer.x=clamp((e.clientX-r.left)/r.width*2-1,-1,1);
    pointer.y=clamp((e.clientY-r.top)/r.height*2-1,-1,1);
    pointer.active=true;
  }
  function leave(){pointer.active=false;}
  async function init(){
    if(started||dead)return;
    started=true;
    try{
      THREE=await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
      if(dead||!holder.isConnected)return;
      renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
      renderer.setClearColor(0x000000,0);
      const canvas=renderer.domElement;
      canvas.setAttribute('aria-hidden','true');
      canvas.style.pointerEvents='none';
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();holder.classList.remove('is-webgl-ready');});
      canvas.addEventListener('webglcontextrestored',()=>{resize();start();});
      holder.appendChild(canvas);
      scene=new THREE.Scene();brain=new THREE.Group();scene.add(brain);
      const g=geometry();
      const lineMaterial=new THREE.LineBasicMaterial({color:0xaeefff,transparent:true,opacity:.49,depthWrite:false});
      const pointMaterial=new THREE.PointsMaterial({color:0xd6ffff,size:.033,sizeAttenuation:true,transparent:true,opacity:.94});
      brain.add(new THREE.LineSegments(new THREE.WireframeGeometry(g),lineMaterial),new THREE.Points(g,pointMaterial));
      brain.userData.radius=g.boundingSphere.radius;
      camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,30);
      camera.position.set(0,0,8);camera.lookAt(0,0,0);
      resize();
      resizeObserver=new ResizeObserver(resize);resizeObserver.observe(holder);
      hero.addEventListener('pointermove',move,{passive:true});
      hero.addEventListener('pointerleave',leave);
      document.addEventListener('visibilitychange',visibility);
      start();
    }catch(err){console.warn('[ICON] Cérebro 3D indisponível; fallback SVG.',err);holder.classList.remove('is-webgl-ready');}
  }
  function visibility(){if(document.hidden)stop();else start();}
  function cleanup(){
    dead=true;stop();observer?.disconnect();resizeObserver?.disconnect();
    hero.removeEventListener('pointermove',move);hero.removeEventListener('pointerleave',leave);
    document.removeEventListener('visibilitychange',visibility);
    brain?.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    renderer?.dispose();
  }
  observer=new IntersectionObserver(entries=>{
    visible=entries.some(e=>e.isIntersecting);
    if(visible){if(!started)init();else start();}else stop();
  },{rootMargin:'100px 0px',threshold:0});
  observer.observe(hero);
  window.addEventListener('pagehide',cleanup,{once:true});
})();