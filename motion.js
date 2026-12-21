// A shallow, articulated relief. Coordinates and pivots are in portrait space.
const setPose=(()=>{
  const box=document.querySelector('.portrait');
  const pictures=[box.querySelector('img'),...document.querySelectorAll('figure:not(:first-child) img')];
  const still=pictures[0], initial=still.src;
  const sources=pictures.map(img=>img.src);
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  let phase=0,progress=0,visible=false,ready=false,raf=0,previous=-100;
  const active=matchMedia('(prefers-reduced-motion:no-preference) and (min-height:580px)');
  const fallback=()=>{ready=false;canvas.remove();still.style.opacity='';still.src=sources[active.matches?phase:0]};
  let draw;
  function updateFrame(ms){
    raf=0;
    if(!ready||!visible||!active.matches||document.hidden)return;
    if(ms-previous>=1000/32){
      draw(ms*.001,phase,progress);
      previous=ms;
    }
    raf=requestAnimationFrame(updateFrame);
  }
  function resume(){if(!raf)raf=requestAnimationFrame(updateFrame)}
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()}).observe(box);
  active.addEventListener('change',()=>{
    canvas.hidden=!active.matches;
    still.style.opacity=active.matches&&ready?'0':'';
    if(!active.matches)still.src=initial;
    resume();
  });
  document.addEventListener('visibilitychange',resume);
  async function start(){
    if(!active.matches)return;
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
      float weight(vec2 c,vec2 r,float core){
        return 1.-smoothstep(core,1.,length((pos-c)/r));
      }
      mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      vec3 joint(vec3 v,vec3 pivot,vec3 angles,float w){
        vec3 q=v-pivot;
        q.yz=rot(angles.x)*q.yz;
        q.xz=rot(angles.y)*q.xz;
        q.xy=rot(angles.z)*q.xy;
        return mix(v,q+pivot,w);
      }
      void main(){
        uv=pos;
        float time=clock.x, phase=clock.y, progress=clock.z;
        float breath=sin(time*1.54+progress*13.);
        float wave=sin(time*1.93+progress*9.);
        float chest=weight(vec2(.50,.43),vec2(.285,.38),.36);
        float head=weight(vec2(.55,.17),vec2(.235,.24),.68);
        float belly=weight(vec2(.49,.55),vec2(.20,.18),.15);
        vec3 v=vec3(pos,.08*chest+.07*head+.13*belly);
        if(phase<.5){
          float reach=weight(vec2(.52,.14),vec2(.44,.42),.64);
          v=joint(v,vec3(.47,.63,.05),vec3(.044*breath,.052*wave,.080*breath),reach);
          v=joint(v,vec3(.41,.24,.06),vec3(.035*wave,0.,.055*wave),weight(vec2(.59,.04),vec2(.31,.19),.58));
          v.y-=.008*chest*breath;
        }else if(phase<1.5){
          float body=weight(vec2(.51,.25),vec2(.31,.58),.52);
          v=joint(v,vec3(.50,.65,.09),vec3(.052*breath,.04*wave,.043*wave),body);
          v=joint(v,vec3(.54,.275,.11),vec3(.069*breath,0.,.044*breath),head);
          v.y-=.012*breath*chest;
          v.z+=.019*belly*breath;
          float palm=weight(vec2(.52,.51),vec2(.135,.078),.48);
          v.x+=palm*.009*wave;
          v.y+=palm*.008*breath;
        }else{
          float cradle=weight(vec2(.494,.504),vec2(.324,.22),.64);
          v.z+=.12*cradle;
          v=joint(v,vec3(.49,.71,.12),vec3(.04*wave,.065*wave,.105*wave),cradle);
          v.y-=.013*cradle*breath;
          v=joint(v,vec3(.50,.34,.09),vec3(.07*breath,.06*wave,.07*wave),head);
          v=joint(v,vec3(.47,.69,.08),vec3(.018*breath,0.,.038*wave),chest);
        }
        v.xz=rot(.022*sin(time*.84)+.026*sin(progress*17.))*vec2(v.x-.5,v.z);
        v.x+=.5;
        vec2 xy=(v.xy-.5)*vec2(2.,-2.);
        gl_Position=vec4(xy*.947,-v.z,1.-.12*v.z);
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
    const vertices=[],indices=[],n=88;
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
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D,textures[index]);
      gl.uniform3f(clock,t,index,p);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    };
    canvas.addEventListener('webglcontextlost',fallback);
    draw(performance.now()/1000,phase,progress);
    box.append(canvas);
    ready=true;
    still.style.opacity='0';
    resume();
  }
  start().catch(error=>{console.warn(error);fallback()});
  return (index,p)=>{
    progress=p;
    if(index===phase)return;
    phase=index;
    if(!ready)still.src=sources[index];else previous=-100;
  };
})();
