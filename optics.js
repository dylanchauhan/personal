const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D sky,gas,grain,hull,lander,rays,nearHull;
uniform vec2 size,center;
uniform float clock,width,angle,dive,fade,descent,onboard,radius,closeup;
const float PI=3.14159265;
mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

// Equatorial disk. Filaments ride the orbit, faster toward the inner edge.
// Higher-order images are the far side, lifted over and under the shadow.
vec4 disk(float u,vec2 dir,float azimuth,float order){
  if(u<=.068 || u>=.405) return vec4(0);
  float r=1./u;
  float edge=smoothstep(2.55,3.05,r)*(1.-smoothstep(5.6,9.4,r));
  float inner=smoothstep(2.55,3.4,r)*(1.-smoothstep(3.4,5.2,r));
  float k=pow(3./r,1.5);
  float phase=azimuth+order*.5+clock*(.155*k+.012);
  vec2 st=vec2(phase*1.35, log(r)*1.15);
  float swirl=textureLod(gas,st+vec2(.03*sin(r*2.7),0.),0.).r;
  float fine=textureLod(gas,st*vec2(2.7,1.6)+vec2(swirl*.08,clock*.01),0.).g;
  float grit=textureLod(gas,st*vec2(6.2,3.4),0.).b;
  float threads=smoothstep(.18,.86,swirl)*(.35+.65*fine);
  float density=.18+1.15*threads+.55*grit;
  float doppler=pow(clamp(1.-.28*dir.x*sqrt(3./r),.35,1.55),1.8);
  float power=edge*pow(k,1.05)*density*doppler*.62*mix(1.,.46,dive)*mix(1.,.38,smoothstep(4.2,8.2,r));
  power*=mix(1.,1.08,order>0.5?1.:0.);
  vec3 cool=vec3(1.,.48,.16);
  vec3 hot=vec3(1.,.94,.78);
  vec3 tint=mix(cool,hot,clamp(power*.62+inner*.22,0.,1.));
  return vec4(power*tint*1.15, edge*smoothstep(.08,.42,density)*mix(1.,.55,smoothstep(4.5,8.5,r)));
}

vec3 flightDeck(vec3 background,vec2 pt,float light){
  float bank=.018*sin(clock*.33)+.04*dive;
  vec2 q=spin(bank)*(pt-.5)+.5;
  // Distant station: lander at the left, torn hull at the upper right.
  vec2 left=vec2((q.x+.03)/.50,(q.y-.46)/.70);
  vec2 right=vec2((q.x-.66)/.38,(q.y+.01)/.46);
  left+=vec2(.006*sin(clock*.27),.004*cos(clock*.23));
  right+=vec2(.005*sin(clock*.31),.006*cos(clock*.26));
  vec4 a=textureLod(lander,clamp(left,0.,1.),0.);
  vec4 b=textureLod(hull,clamp(right,0.,1.),0.);
  a.a*=step(0.,left.x)*step(left.x,1.)*step(0.,left.y)*step(left.y,1.);
  b.a*=step(0.,right.x)*step(right.x,1.)*step(0.,right.y)*step(right.y,1.);
  vec4 farShip=mix(a,b,b.a);
  vec3 bounce=vec3(1.,.62,.28)*light;
  vec3 deck=background;
  float farA=max(a.a,b.a)*(1.-closeup)*onboard;
  vec3 farLit=farShip.rgb*(vec3(.74,.77,.84)+bounce*.5)+bounce*.035;
  deck=mix(deck,farLit,farA);
  // Close pass: the horizon hull, kept opaque so the disk cannot show through.
  vec2 nq=q+vec2(.01*sin(clock*.2),.008*dive);
  vec4 nearShip=textureLod(nearHull,clamp(nq,0.,1.),0.);
  float nearA=nearShip.a*closeup*onboard;
  deck=mix(deck,nearShip.rgb*vec3(.9,.88,.84),nearA);
  return deck;
}

void main(){
  if(fade<.002){color=vec4(0,0,0,1);return;}
  vec2 p=spin(angle)*((uv*size-center)/width);
  float dist=max(length(p),.00001);
  vec2 dir=p/dist;
  float alpha=atan(dist);
  float ray=alpha*(2./PI);
  float escape=textureLod(rays,vec2(ray,145.5/146.),0.).r;
  float critical=asin(clamp(2.598076*sqrt(max(0.,1.-1./radius))/radius,0.,1.));
  float gap=abs(alpha-critical);
  float orbit=clock*.09+dive*1.7;
  float inclination=.062+.018*sin(orbit)-.028*dive;
  float phi=atan(sin(inclination),-dir.y*cos(inclination));
  float row=(phi*48./PI+.5)/146.;
  float d0=textureLod(rays,vec2(ray,row),0.).r;
  float d1=textureLod(rays,vec2(ray,row+48./146.),0.).r;
  float d2=textureLod(rays,vec2(ray,row+96./146.),0.).r;
  float azimuth=atan(sin(phi)*dir.x,cos(phi))/(2.*PI)+orbit/(2.*PI);
  vec4 direct=disk(d0,dir,azimuth,0.);
  vec4 secondary=disk(d1,dir,azimuth,1.);
  vec4 tertiary=disk(d2,dir,azimuth,2.);

  // escape is the angle from the outward radial. The camera looks inward,
  // so the sky direction is pi minus that angle. A flipped cosine streaks the stars.
  vec3 view=vec3(dir*sin(escape),-cos(escape));
  view.xz=spin(orbit)*view.xz;
  vec2 skyUV=vec2(atan(view.x,view.z)/(2.*PI)+.83, asin(clamp(view.y,-1.,1.))/PI+.5);
  vec3 stars=texture(sky,skyUV).rgb*.28;
  vec2 cell=skyUV*vec2(1680.,940.);
  vec2 seed=textureLod(grain,(floor(cell)+.5)/512.,0.).rg;
  vec2 delta=fract(cell)-(.28+.44*seed);
  stars+=vec3(.82,.88,1.)*smoothstep(.965,1.,seed.x)*max(0.,1.-dot(delta,delta)*90.);
  float skyMask=smoothstep(critical-.002,critical+.01,alpha)*step(.02,escape);
  stars*=skyMask;

  vec3 plasma=direct.rgb+(1.-direct.a)*(secondary.rgb+(1.-secondary.a)*tertiary.rgb);
  float sharp=max(.00022,.55/width);
  float ring=(1.05+.08*sin(clock*1.7))*exp(-gap/sharp)+.2*exp(-gap*180.);
  vec3 glow=vec3(1.,.82,.52)*ring;
  glow+=vec3(.34,.2,.1)*exp(-abs(alpha-critical*1.16)*16.);
  vec3 col=plasma+stars*(1.-direct.a)+glow;
  // Soft scatter along the disk plane, kept off the shadow.
  col+=vec3(.018,.008,.003)*exp(-abs(p.y)*70.-abs(p.x)*2.4)*skyMask;
  float flare=exp(-abs(radius-3.55)*1.4);
  col+=vec3(1.,.78,.48)*flare*.05;
  col=1.-exp(-col*1.02);
  if(onboard>0.) col=flightDeck(col,uv,.62+.16*sin(orbit*2.)+flare);
  color=vec4(col*fade,1.);
}`;
