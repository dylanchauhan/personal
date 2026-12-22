// Spherical symmetry puts every Schwarzschild light ray in a plane.
// Tabulate inverse radius u = Rs/r at fixed angular intervals, sharing
// the solution across all pixels at the same distance from the view axis.
function createRayTable(gl) {
  const count=2048, steps=144, delta=Math.PI/48;
  const values=new Float32Array(count*(steps+2));
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.R16F,count,steps+2);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  let lastRadius;
  return radius=>{
    if(radius===lastRadius) return;
    lastRadius=radius;
    const initial=1/radius;
    const lapse=Math.sqrt(1-initial);
    for(let i=0;i<count;i++) {
      const alpha=(i+.5)*Math.PI/(2*count);
      let u=initial, v=lapse*initial/Math.tan(alpha);
      let escape=0;
      values[i]=u;
      let step=1;
      // Leapfrog integration of u'' = 1.5u² - u. Substeps keep the
      // higher-order disk images stable near the critical impact angle.
      const dt=delta*.5;
      v+=.5*dt*u*(1.5*u-1);
      for(;step<=steps;step++) {
        u+=v*dt;
        v+=dt*u*(1.5*u-1);
        u+=v*dt;
        v+=dt*u*(1.5*u-1);
        if(u<=0 || u>=1) {
          if(u<=0) escape=step*delta-u/v;
          u=u<=0?0:1;
          break;
        }
        values[step*count+i]=u;
      }
      for(;step<=steps;step++) values[step*count+i]=u;
      values[(steps+1)*count+i]=escape;
    }
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,count,steps+2,gl.RED,gl.FLOAT,values);
  };
}
