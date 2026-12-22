// Portrait-space joint masks. Scroll drives each pose; only breathing follows wall time.
const setPose=(()=>{
  const box=document.querySelector('.portrait');
  const pictures=Array.from(document.querySelectorAll('.film > figure > img'));
  const still=box.querySelector('.mother');
  // Keep the opening artwork immutable, even during slow downloads.
  const frames=[still,...pictures.slice(1).map(img=>{
    const copy=img.cloneNode();
    copy.className='mother';
    copy.alt='';
    copy.hidden=true;
    box.append(copy);
    return copy;
  })];
  function showFrame(index){
    frames.forEach((img,i)=>{img.hidden=i!==index});
  }

  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  let phase=0,progress=0,visible=false,ready=false,raf=0,previous=-100;
  const active=matchMedia('(prefers-reduced-motion:no-preference) and (min-height:580px)');
  const fallback=()=>{ready=false;canvas.remove();showFrame(active.matches?phase:0)};
  let draw,rendered=-1;
  function updateFrame(ms){
    raf=0;
    if(!ready||!visible||!active.matches||document.hidden)return;
    if(progress!==rendered || ms-previous>=1000/30){
      draw(ms*.001,phase,progress);
      previous=ms;
    }
    raf=requestAnimationFrame(updateFrame);
  }
  function resume(){if(!raf)raf=requestAnimationFrame(updateFrame)}
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()}).observe(box);
  active.addEventListener('change',()=>{
    canvas.hidden=!active.matches;
    if(!active.matches)phase=0;
    showFrame(active.matches&&ready?-1:phase);
    resume();
  });
  document.addEventListener('visibilitychange',resume);
  async function start(){

    await Promise.all(pictures.map(img=>img.decode()));
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true});
    if(!gl)return;
    const side=Math.min(1200,Math.round(Math.max(650,Math.min(innerHeight,innerWidth)*Math.min(devicePixelRatio,2))));
    canvas.width=canvas.height=side;
    gl.viewport(0,0,side,side);
    const program=gl.createProgram();
    function compile(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    compile(gl.VERTEX_SHADER,`#version 300 es
      precision highp float;
      layout(location=0) in vec2 pos;
      out vec2 uv;
      uniform vec3 clock;
      mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      // Joint coordinates are authored in a 320-unit square, y down.
      vec2 joint(vec2 p, vec2 origin, float angle, float weight){
        return mix(p,origin+rot(angle)*(p-origin),weight);
      }
      float band(float x,float a,float b,float feather){
        return smoothstep(a-feather,a,x)*(1.-smoothstep(b,b+feather,x));
      }
      float arc(float p,float a,float b,float c){
        return smoothstep(a,b,p)*(1.-smoothstep(b,c,p));
      }
      void main(){
        uv=pos;
        vec2 q=320.*pos, v=q;
        float x=q.x,y=q.y,p=clock.z;
        float breath=sin(clock.x*1.42);
        if(clock.y<.5){
          // Distal to proximal: the wrist inherits elbow and shoulder motion.
          float gap=max(23.,205.-x)+.32*max(x-225.,0.)+.38*max(x-240.,0.);
          float arm=(1.-smoothstep(gap-1.6,gap+1.6,y))*smoothstep(104.,114.,x);
          float reach=arc(p,0.,.115,.295)+.58*arc(p,.285,.355,.43);
          float lift=reach+.065*breath;
          v=joint(v,vec2(217,9),-.115*lift,arm*smoothstep(205.,225.,x));
          v=joint(v,vec2(158,33),-.072*lift,arm*smoothstep(143.,175.,x));
          v=joint(v,vec2(131,112),-.077*lift,arm*(1.-smoothstep(88.,132.,y)));
          float neck=(1.-arm)*smoothstep(145.,163.,x)*(1.-smoothstep(88.,128.,y));
          v=joint(v,vec2(174,105),-.045*lift,neck);
          float spine=band(x,120.,199.,13.)*(1.-smoothstep(124.,178.,y));
          v.y-=(1.6*reach+.65*breath)*max(arm,spine);
        }else if(clock.y<1.5){
          float load=arc(p,.44,.535,.63)+.72*arc(p,.615,.684,.74);
          float sway=arc(p,.43,.51,.59)-arc(p,.59,.662,.735);
          // Pelvis settles into the ball. Shoes, monitor and midwife stay planted.
          float trunk=band(x,126.,207.,18.);
          float seat=band(x,112.,214.,28.)*smoothstep(155.,207.,y);
          float weight=max(trunk,seat)*(1.-smoothstep(205.,303.,y));
          float palm=band(x,148.,190.,18.)*band(y,151.,172.,15.);
          v=joint(v,vec2(216,161),.13*sway,palm);
          v.x-=4.*load*palm;
          float head=band(x,137.,222.,10.)*(1.-smoothstep(75.,106.,y));
          v=joint(v,vec2(162,87),.083*sway-.04*load,head);
          v=joint(v,vec2(160,204),.028*sway,weight*smoothstep(80.,125.,x));
          v.y+=weight*(6.*load-.9*breath);
        }else{
          // Keep the infant rigid in the cradle of both forearms.
          float cuddle=smoothstep(.755,.92,p);
          float rock=arc(p,.742,.815,.887)-arc(p,.887,.955,1.)+.12*breath;
          float top=158.-.36*(x-110.)+max(x-222.,0.);
          float bundle=band(x,111.,219.,17.)*smoothstep(top-22.,top,y)
                      *(1.-smoothstep(197.,225.,y));
          v=joint(v,vec2(157,185),.05*rock-.022*cuddle,bundle);
          v+=bundle*vec2(3.8*rock-2.*cuddle,-4.5*cuddle-.7*breath);
          float head=band(x,140.,222.,14.)*(1.-smoothstep(96.,122.,y));
          v=joint(v,vec2(162,104),.105*cuddle+.023*rock,head);
          v.y+=head*2.5*cuddle;
        }
        gl_Position=vec4((v/320.-.5)*vec2(2.,-2.)/1.24,0.,1.);
      }`);
    compile(gl.FRAGMENT_SHADER,`#version 300 es
      precision highp float;
      in vec2 uv;
      out vec4 color;
      uniform sampler2D tex;
      uniform vec3 clock;
      void main(){
        color=texture(tex,uv);
        if(clock.y==1. && uv.x>.77 && uv.x<.92 && uv.y>.21 && uv.y<.30){
          float pulse=exp(-pow(abs(uv.x-.77-.15*fract(clock.x*.65))*70.,2.));
          color.rgb+=vec3(.22,.48,.36)*pulse*max(0.,color.g-color.r);
        }
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const clock=gl.getUniformLocation(program,'clock');
    const vertices=[],indices=[],n=196;
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      vertices.push(i/n,j/n);
      const k=j*(n+1)+i;
      if(i<n&&j<n)indices.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);
    }
    function buffer(type,data){gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,data,gl.STATIC_DRAW)}
    buffer(gl.ARRAY_BUFFER,new Float32Array(vertices));
    buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    const textures=pictures.map(img=>{
      const tex=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      return tex;
    });
    draw=(t,index,p)=>{
      rendered=p;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D,textures[index]);
      gl.uniform3f(clock,t,index,p);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    };
    canvas.addEventListener('webglcontextlost',fallback);
    draw(performance.now()/1000,phase,progress);
    box.append(canvas);
    ready=true;
    canvas.hidden=!active.matches;
    showFrame(active.matches?-1:0);
    resume();
  }
  start().catch(error=>{console.warn(error);fallback()});
  return (index,p)=>{
    progress=p;
    if(index===phase)return;
    phase=index;
    if(!ready)showFrame(index);
    else{
      previous=performance.now();
      draw(previous/1000,index,p);
      resume();
    }
  };
})();
