/* Dependency-free WebGL studio. All geometry is generated locally. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  function mul(a,b){const o=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o}
  const tr=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
  const sc=(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
  const rx=a=>[1,0,0,0,0,Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1];
  const ry=a=>[Math.cos(a),0,-Math.sin(a),0,0,1,0,0,Math.sin(a),0,Math.cos(a),0,0,0,0,1];
  const rz=a=>[Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1,0,0,0,0,1];
  function mesh(param,uCount,vCount){const v=[],n=[];for(let u=0;u<uCount;u++)for(let j=0;j<vCount;j++){
    const coords=[[u,j],[u+1,j],[u+1,j+1],[u,j],[u+1,j+1],[u,j+1]];
    for(const [a,b]of coords){const q=param(a/uCount,b/vCount);v.push(...q.p);n.push(...q.n)}
  }return {v,n}}
  const sphere=mesh((u,v)=>{const a=u*Math.PI*2,b=v*Math.PI;const p=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)];return{p,n:p}},36,20);
  const torus=mesh((u,v)=>{const a=u*Math.PI*2,b=v*Math.PI*2,r=1+.028*Math.cos(b);return{p:[r*Math.cos(a),.028*Math.sin(b),r*Math.sin(a)],n:[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)]}},100,8);
  const cube={v:[],n:[]};
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const points=[];for(const [a,b]of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){const p=[0,0,0],n=[0,0,0];p[axis]=sign*.5;p[(axis+1)%3]=a*.5;p[(axis+2)%3]=b*.5;n[axis]=sign;cube.v.push(...p);cube.n.push(...n)}}
  const steel=[.18,.27,.34],lightSteel=[.48,.64,.72],dark=[.025,.065,.09],cyan=[.15,.83,1],violet=[.57,.32,1],white=[.7,.95,1];
  let mouse={x:0,y:0};window.addEventListener('pointermove',e=>{mouse={x:e.clientX/innerWidth-.5,y:e.clientY/innerHeight-.5}},{passive:true});
  let scroll=0;window.addEventListener('scroll',()=>{scroll=window.scrollY},{passive:true});
  function createScene(canvas,type){
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});if(!gl){canvas.classList.add('no-webgl');if(type!=='hero')canvas.insertAdjacentHTML('afterend',projectsSVG[type]);return null}
    const vertex=`attribute vec3 pos;attribute vec3 norm;uniform mat4 model;uniform mat4 vp;varying vec3 N;varying vec3 P;void main(){vec4 w=model*vec4(pos,1.);P=w.xyz;N=normalize(mat3(model)*norm);gl_Position=vp*w;}`;
    const fragment=`precision mediump float;varying vec3 N;varying vec3 P;uniform vec3 color;uniform float emission;uniform vec3 eye;void main(){vec3 n=normalize(N);vec3 v=normalize(eye-P);vec3 l=normalize(vec3(-3.,5.,5.)-P);float diffuse=max(dot(n,l),0.);float spec=pow(max(dot(reflect(-l,n),v),0.),55.);float rim=pow(1.-abs(dot(n,v)),3.);vec3 c=color*(.16+diffuse*.75)+vec3(.27,.64,.85)*rim*.75+vec3(.75,.88,1.)*spec*.9+color*emission;float purple=max(dot(n,normalize(vec3(4.,1.,-3.))),0.);c+=vec3(.32,.12,.5)*purple*.24;gl_FragColor=vec4(c,1.);}`;
    function shader(source,type){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
    const p=gl.createProgram();gl.attachShader(p,shader(vertex,gl.VERTEX_SHADER));gl.attachShader(p,shader(fragment,gl.FRAGMENT_SHADER));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
    const loc={};for(const k of ['model','vp','color','emission','eye'])loc[k]=gl.getUniformLocation(p,k);const pos=gl.getAttribLocation(p,'pos'),norm=gl.getAttribLocation(p,'norm');
    const buffers=new Map();for(const m of [sphere,torus,cube]){const b=[];for(const data of [m.v,m.n]){const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);b.push(buf)}buffers.set(m,b)}
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);let visible=true;new IntersectionObserver(entries=>{visible=entries[0].isIntersecting},{rootMargin:'200px'}).observe(canvas);
    function draw(m,matrix,color=steel,emission=0){const b=buffers.get(m);gl.bindBuffer(gl.ARRAY_BUFFER,b[0]);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,b[1]);gl.enableVertexAttribArray(norm);gl.vertexAttribPointer(norm,3,gl.FLOAT,false,0,0);gl.uniformMatrix4fv(loc.model,false,matrix);gl.uniform3fv(loc.color,color);gl.uniform1f(loc.emission,emission);gl.drawArrays(gl.TRIANGLES,0,m.v.length/3)}
    let root=identity();const object=(m,x,y,z,sx,sy,sz,color,rot=0,em=0)=>draw(m,mul(root,mul(tr(x,y,z),mul(ry(rot),sc(sx,sy,sz)))),color,em);
    function arm(x,y,z,t){
      const base=mul(root,tr(x,y,z));draw(cube,mul(base,sc(.8,.22,.8)),steel);draw(torus,mul(base,mul(tr(0,.17,0),sc(.3,.3,.3))),cyan,.8);
      const joint=mul(base,mul(tr(0,.35,0),rz(-.35+Math.sin(t)*.12)));draw(sphere,mul(joint,sc(.2,.2,.2)),lightSteel);draw(cube,mul(joint,mul(tr(0,.52,0),sc(.22,.9,.26))),lightSteel);
      const elbow=mul(joint,mul(tr(0,1,0),rz(-1.1+Math.sin(t*.7)*.16)));draw(sphere,mul(elbow,sc(.24,.24,.24)),dark);draw(torus,mul(elbow,mul(rx(Math.PI/2),sc(.24,.24,.24))),cyan,.9);draw(cube,mul(elbow,mul(tr(0,.44,0),sc(.18,.8,.21))),steel);
      const wrist=mul(elbow,mul(tr(0,.85,0),rz(.8)));draw(sphere,mul(wrist,sc(.14,.14,.14)),lightSteel);for(const sign of [-1,1])draw(cube,mul(wrist,mul(tr(sign*.12,.22,0),mul(rz(sign*.2),sc(.05,.36,.13)))),lightSteel);
    }
    function robot(x,y,z,t){
      object(cube,x,y,z,1.15,.55,.85,steel);object(cube,x,y+.37,z,.85,.25,.72,lightSteel);object(cube,x,y+.34,z+.37,.65,.12,.025,cyan,0,1);
      for(const a of [-1,1])for(const b of [-1,1])object(sphere,x+a*.57,y-.25,z+b*.35,.18,.23,.18,dark);
      object(cube,x,y+.65,z,.08,.4,.08,steel);object(sphere,x,y+.9,z,.18,.1,.18,cyan,t,1);
    }
    function tick(time){if(!visible||document.hidden)return;type=canvas.dataset.scene||type;const t=reduced?0:time*.00032;
      const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.6);const width=Math.round(rect.width*dpr),height=Math.round(rect.height*dpr);if(!width||!height)return;if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height)}
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(p);const aspect=width/height, f=1/Math.tan(.65/2),near=.1,far=80,proj=[f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0];
      const hero=type==='hero';const distance=hero?12:7.2;
      const view=mul(tr(0,0,-distance),rx(.16));gl.uniformMatrix4fv(loc.vp,false,mul(proj,view));gl.uniform3fv(loc.eye,[0,2,distance]);
      root=mul(tr(hero?(aspect>1.1?aspect*1.28:0):0,hero?-.1:0,0),mul(rx(mouse.y*.06),ry((hero?-.3:['farm','campus','blog','appointments','robot'].includes(type)?-.3+Math.sin(t*.7)*.16:t*.3)+mouse.x*.12)));
      if(hero){
        object(cube,0,-2,0,5.3,.16,4.3,dark);object(torus,0,-1.87,0,2.5,1,2.5,cyan,0,.7);object(torus,0,-1.85,0,1.85,1,1.85,steel);
        const core=mul(root,mul(tr(0,.4+Math.sin(t)*.09,0),mul(ry(t*.28+scroll*.0002),rx(.3))));
        draw(sphere,mul(core,sc(1.1,1.1,1.1)),dark);for(let i=0;i<7;i++)draw(torus,mul(core,mul(rx(i*Math.PI/7),sc(1.23,1.23,1.23))),i%3===0?cyan:steel,i%3===0?.6:0);
        for(let i=0;i<3;i++)draw(torus,mul(core,mul(rz(i*1.05+t*.2),mul(rx(.7+i*.4),sc(1.8+i*.2,1.8+i*.2,1.8+i*.2)))),i===1?violet:lightSteel,.1);
        object(cube,0,.45,0,.6,.6,.6,cyan,t,.6);
        arm(2,-1.8,.4,t);robot(-1.4,-1.48,1.2,t);
        for(let i=0;i<30;i++){const a=i*2.399+t*.15,r=2.3+(i%3)*.2;object(sphere,Math.cos(a)*r,Math.sin(i*4.1+t*.25)*1.9+.5,Math.sin(a)*r,.025,.025,.025,i%4?violet:cyan,0,1)}
        for(let i=0;i<6;i++){const a=i*1.047+t*.1;object(cube,Math.cos(a)*2.8,.8+Math.sin(a*2)*.65,Math.sin(a)*2,.35,.022,.22,steel,a);object(cube,Math.cos(a)*2.8,.82+Math.sin(a*2)*.65,Math.sin(a)*2,.24,.02,.15,cyan,a,.7)}
      }else{
        object(cube,0,-1.25,0,2.9,.1,2,dark);object(torus,0,-1.17,0,1.6,1,1.25,cyan,0,.7);
        if(type==='robot'){
          // A physical AMR and its operator console share the same moving route marker.
          const route=[[.19,-.24],[.83,-.24],[.83,.23],[.19,.23]];
          const progress=(t*.4)%4,index=Math.floor(progress),fraction=progress-index;
          const a=route[index],b=route[(index+1)%route.length];
          const position=[a[0]+(b[0]-a[0])*fraction,a[1]+(b[1]-a[1])*fraction];
          const botX=-1.03+(position[0]-.51)*.65,botZ=.3+(position[1]+.005)*.65;
          // Left: delivery hardware, cargo and sensor mast.
          object(cube,-1.03,-1.17,.3,1.65,.04,1.45,[.07,.14,.18]);
          for(let i=0;i<4;i++)object(cube,-1.56+i*.35,-1.14,.73,.18,.012,.02,cyan,0,.35);
          robot(botX,-.71,botZ,t);
          object(cube,botX,-.1,botZ-.1,.55,.3,.5,[.42,.45,.4]);
          object(cube,botX,-.1,botZ+.155,.21,.13,.012,lightSteel);
          // Right: operator application, floorplan, live route and telemetry widgets.
          object(cube,.88,.07,-.4,1.88,1.45,.12,steel);
          object(cube,.88,.07,-.327,1.74,1.31,.025,dark);
          object(cube,.88,.65,-.3,1.74,.14,.035,[.13,.3,.4]);
          for(let i=0;i<3;i++)object(sphere,.13+i*.1,.65,-.265,.025,.025,.018,i===0?violet:cyan,0,.3);
          object(cube,.99,.65,-.265,.96,.022,.018,lightSteel);
          object(cube,.51,.05,-.29,1.05,.95,.02,[.065,.15,.21]);
          // Interior walls on the operator's map.
          object(cube,.35,.43,-.266,.56,.025,.02,lightSteel);
          object(cube,.96,.07,-.266,.024,.73,.02,lightSteel);
          object(cube,.46,.14,-.266,.024,.23,.02,steel);
          object(cube,.6,-.4,-.266,.77,.024,.02,lightSteel);
          for(let i=0;i<route.length;i++){
            const from=route[i],to=route[(i+1)%route.length];
            object(cube,(from[0]+to[0])/2,(from[1]+to[1])/2,-.24,Math.max(.018,Math.abs(to[0]-from[0])),Math.max(.018,Math.abs(to[1]-from[1])),.012,[.16,.48,.59],0,.35);
          }
          object(sphere,position[0],position[1],-.21,.045,.045,.024,cyan,0,.8);
          object(sphere,.19,.23,-.21,.028,.028,.018,violet,0,.7);
          // Battery, connection and mission progress on the right of the screen.
          for(let i=0;i<3;i++){
            object(cube,1.43,.36-i*.23,-.29,.36,.17,.02,[.12,.22,.3]);
            const value=i===0?.24:i===1?.2:.08+(progress/4)*.2;
            object(cube,1.28+value/2,.36-i*.23,-.258,value,.035,.014,i===1?violet:cyan,0,.5);
          }
          object(cube,1.43,-.37,-.26,.31,.13,.025,[.12,.5,.46],0,.25);
          object(cube,.88,-.91,-.43,.12,.51,.2,steel);
          object(cube,.88,-1.15,-.4,.82,.08,.46,steel);
          // Bidirectional packets visually connect software control and bot telemetry.
          const packetAt=u=>[botX+.25+(.02-botX-.25)*u,-.04+.18*u+Math.sin(u*Math.PI)*.32,botZ+(-.25-botZ)*u];
          for(let i=0;i<16;i++){const p=packetAt(i/15);object(sphere,...p,.013,.013,.013,[.15,.38,.5],0,.25)}
          for(let i=0;i<2;i++){
            const u=(t*.6+i*.5)%1,p=packetAt(i===0?u:1-u);
            object(sphere,...p,.035,.035,.035,i===0?cyan:violet,0,.8);
          }
        }
        else if(type==='cobot'){robot(0,-.7,0,t);arm(0,-.15,0,t);object(torus,0,-1.1,0,1.35,1,1.35,violet,0,.4)}
        else if(type==='hardware')arm(-.2,-1.1,0,t);
        else if(type==='swarm'){for(let i=0;i<5;i++){const a=i*1.256+t*.3;robot(Math.cos(a)*1.1,-.5,Math.sin(a)*1.1,t); }root=identity()}
        else if(type==='blog'){
          // Layered writing cards and conversation tiles represent a blogging platform.
          for(let layer=0;layer<3;layer++){
            const x=(layer-1)*.65,y=Math.sin(t*1.4+layer)*.06,z=(layer===1?.45:-.15);
            object(cube,x,y,z,1.25,1.65,.075,layer===1?steel:dark);
            object(sphere,x-.38,y+.58,z+.07,.09,.09,.035,layer===1?cyan:violet,0,.3);
            object(cube,x+.1,y+.61,z+.07,.55,.035,.02,lightSteel);
            object(cube,x+.01,y+.49,z+.07,.38,.025,.02,steel);
            object(cube,x,y+.12,z+.07,1,.43,.025,layer===1?[.12,.35,.42]:[.2,.19,.36]);
            for(let row=0;row<4;row++)object(cube,x-.04,y-.23-row*.11,z+.075,.89-row*.09,.025,.018,lightSteel);
          }
          const y=-.5+Math.sin(t*2)*.07;
          object(cube,1.05,y,.8,.83,.47,.09,[.24,.19,.37]);
          for(let i=0;i<3;i++)object(sphere,.82+i*.22,y,.87,.04,.04,.025,i===1?cyan:violet,0,.5);
        }
        else if(type==='appointments'){
          // A calendar with a moving slot highlight and a booking confirmation tile.
          object(cube,0,0,0,2.25,1.7,.1,steel);
          object(cube,0,0,.065,2.1,1.54,.03,dark);
          object(cube,0,.61,.1,2.1,.27,.03,[.1,.29,.36]);
          for(const x of [-.7,.7])object(cube,x,.86,.03,.075,.25,.09,lightSteel);
          for(let column=0;column<5;column++)for(let row=0;row<3;row++){
            const active=column===(Math.floor(t*1.3)%5)&&row===1;
            object(cube,-.78+column*.39,.2-row*.33,.1,.3,.24,.025,active?cyan:[.11,.21,.29],0,active?.35:0);
            object(cube,-.78+column*.39,.2-row*.33,.125,.09,.025,.012,active?dark:lightSteel);
          }
          const y=-.22+Math.sin(t*1.7)*.055;
          object(cube,1,y,.55,.75,.82,.08,[.1,.33,.33]);
          object(cube,1,y+.06,.605,.36,.065,.025,cyan,0,.4);
          object(cube,1,y+.06,.605,.065,.36,.025,cyan,0,.4);
          object(cube,1,y-.24,.605,.43,.025,.02,lightSteel);
        }
        else if(type==='campus'){
          // An animated collaboration dashboard, study cards and a live-chat panel.
          object(cube,0,0,0,2.55,1.62,.12,steel);
          object(cube,0,0,.075,2.4,1.48,.025,dark);
          object(cube,0,.64,.11,2.4,.14,.035,lightSteel);
          for(let i=0;i<3;i++)object(sphere,-1.02+i*.13,.64,.15,.035,.035,.025,i===0?violet:cyan,0,.6);
          object(cube,-.9,-.04,.12,.45,1.12,.035,[.08,.17,.25]);
          for(let i=0;i<4;i++)object(cube,-.9,.38-i*.22,.15,.28,.035,.02,i===0?cyan:steel,0,i===0?.6:0);
          object(cube,.32,.28,.13,1.7,.4,.035,[.08,.2,.28]);
          object(cube,.2,.35,.16,1.2,.035,.02,cyan,0,.4);
          object(cube,.05,.21,.16,.9,.03,.02,lightSteel);
          for(let i=0;i<2;i++){
            object(cube,-.1+i*.9,-.3,.13,.76,.48,.035,i===0?[.11,.25,.29]:[.2,.16,.32]);
            object(cube,-.1+i*.9,-.22,.17,.48,.04,.02,i===0?cyan:violet,0,.4);
            object(cube,-.1+i*.9,-.37,.17,.39,.025,.02,lightSteel);
          }
          const bob=Math.sin(t*1.8)*.07;
          object(cube,1.05,-.1+bob,.55,.9,.66,.08,[.18,.23,.37]);
          for(let i=0;i<3;i++)object(cube,1.04,-.0-i*.14+bob,.6,.61-i*.09,.03,.02,i===1?cyan:lightSteel,0,.3);
          for(let i=0;i<3;i++)object(sphere,-1.05+i*.27,-.9,.45,.09,.09,.06,i===1?violet:cyan,0,.3);
          object(cube,0,-.88,0,.11,.24,.14,steel);
        }
        else if(type==='farm'){
          // Cultivated field plots, irrigation, farmhouse and a price-forecast board.
          root=mul(root,rx(.28));
          object(cube,0,-1.02,0,2.8,.23,1.95,[.21,.16,.1]);
          object(cube,0,-.88,0,2.7,.06,1.86,[.25,.29,.13]);
          for(let field=0;field<4;field++){
            const x=-1.01+field*.57;
            object(cube,x,-.83,.08,.46,.055,1.53,[.14,.24,.1]);
            for(let row=0;row<7;row++){
              const z=-.55+row*.2;
              object(cube,x,-.77+Math.sin(t+field+row)*.009,z,.43,.065,.09,row%2?[.3,.5,.16]:[.42,.57,.19]);
            }
            object(cube,x+.265,-.81,.08,.035,.02,1.62,[.08,.48,.6],0,.25);
          }
          object(cube,.91,-.54,-.58,.51,.55,.53,[.55,.4,.27]);
          draw(cube,mul(root,mul(tr(.76,-.22,-.58),mul(rz(.57),sc(.37,.05,.63)))) ,[.42,.17,.13]);
          draw(cube,mul(root,mul(tr(1.06,-.22,-.58),mul(rz(-.57),sc(.37,.05,.63)))) ,[.42,.17,.13]);
          object(cube,.92,-.62,-.3,.13,.28,.02,dark);
          object(cube,-.6,-.11,-.92,1.25,.7,.055,dark);
          object(cube,-.6,-.56,-.94,.055,.24,.055,steel);
          for(let i=0;i<6;i++){
            const value=.12+i*.045+Math.sin(t+i)*.025;
            object(cube,-1.07+i*.18,-.35+value/2,-.88,.1,value,.025,i%2?cyan:[.37,.66,.43],0,.35);
          }
          object(cube,-.13,-.72,-.65+((Math.sin(t)+1)/2)*1.35,2.13,.012,.015,cyan,0,.6);
        }
        else {robot(0,-.5,0,t);for(let i=0;i<3;i++)draw(torus,mul(root,mul(tr(0,-.1,0),mul(rx(.8+i),sc(1.4,1.4,1.4)))),i%2?violet:cyan,.5)}
      }
    }return tick;
  }
  const renders=[];
  window.initProjectScenes=()=>{document.querySelectorAll('.project-3d').forEach(canvas=>{if(canvas.dataset.ready)return;canvas.dataset.ready='true';const render=createScene(canvas,canvas.dataset.scene);if(render)renders.push(render)})};window.initProjectScenes();
  let lastTime=0,elapsed=0,paintTime=0;
  function animate(t){const delta=Math.min(t-lastTime,80);lastTime=t;if(!document.hidden)elapsed+=delta;if(t-paintTime>32){for(const render of renders)render(elapsed);paintTime=t}requestAnimationFrame(animate)}
  requestAnimationFrame(animate);
})();
