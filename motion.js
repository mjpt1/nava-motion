// Portrait-space joint masks. Keep each background, face and torso locked.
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
    if(!active.matches)phase=0;
    showFrame(active.matches&&ready?-1:phase);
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
      mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      void main(){
        uv=pos;
        float time=clock.x, phase=clock.y;
        vec3 v=vec3(pos,0.);
        if(phase<.5){
          // The dividing line follows the transparent gap above the bun.
          float boundary=.15+.88*max(.56-pos.x,0.)-.062*smoothstep(.50,.65,pos.x)
                        +.055*smoothstep(.76,.83,pos.x);
          float arm=(1.-smoothstep(boundary-.026,boundary,pos.y))
                    *(1.-smoothstep(.12,.27,pos.y))*smoothstep(.31,.365,pos.x);
          vec2 shoulder=vec2(.414,.256);
          vec2 raised=shoulder+rot(.019*sin(time*1.28))*(pos-shoulder);
          v.xy=mix(pos,raised,arm);
        }else if(phase<1.5){
          // A small stroke of the upper hand. No movement of the abdomen or ball.
          vec2 bounds=abs(rot(.13)*(pos-vec2(.529,.504)));
          float hand=(1.-smoothstep(.077,.116,bounds.x))*
                     (1.-smoothstep(.037,.067,bounds.y));
          v.xy+=vec2(.004*sin(time*1.31),.0015*cos(time*1.31))*hand;
        }else{
          // Keep the illustration in its original plane. Only the bundle and
          // supporting hands move together; feather the motion into the sleeves.
          vec2 local=rot(.32)*(pos-vec2(.519,.511));
          vec2 edge=abs(local)-vec2(.132,.046);
          float d=length(max(edge,vec2(0.)));
          float cradle=(1.-smoothstep(.066,.129,d))
            *smoothstep(.267,.354,pos.x)*(1.-smoothstep(.682,.735,pos.x))
            *smoothstep(.329,.398,pos.y)*(1.-smoothstep(.616,.678,pos.y));
          float rock=sin(time*1.32);
          vec2 pivot=vec2(.52,.575);
          vec2 arms=pivot+rot(.017*rock)*(pos-pivot);
          arms+=vec2(.003*rock,-.0025*cos(time*1.32));
          v=vec3(mix(pos,arms,cradle),0.);
        }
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
    const vertices=[],indices=[],n=144;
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
