shader_type sky;
render_mode disable_fog;
uniform vec3 sun_direction=vec3(-0.58,0.62,0.53);
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p) {
 vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.0),f.x),f.y);
}
float cloud(vec2 p) { return noise(p)*0.53+noise(p*2.03+7.1)*0.27+noise(p*4.1+17.3)*0.13+noise(p*8.2)*0.07; }
void sky() {
 if (!AT_CUBEMAP_PASS) { COLOR=texture(RADIANCE,EYEDIR).rgb; }
 else {
  vec3 d=normalize(EYEDIR);
  float elevation=max(d.y,0.0);
  vec3 color=mix(vec3(0.32,0.43,0.47),vec3(0.025,0.09,0.18),pow(elevation,0.45));
  vec3 sun_dir=normalize(sun_direction);
  float sun=max(dot(d,sun_dir),0.0);
  color+=vec3(0.9,0.57,0.22)*pow(sun,18.0)*0.32+vec3(2.4,1.6,0.8)*pow(sun,1800.0);
  vec2 p=d.xz/(abs(d.y)+0.16)*2.1;
  float density=smoothstep(0.48,0.69,cloud(p));
  float shade=cloud(p+vec2(0.2,0.1));
  vec3 cloud_color=mix(vec3(0.24,0.35,0.41),vec3(0.87,0.81,0.66),smoothstep(0.35,0.7,shade));
  color=mix(color,cloud_color,density*smoothstep(-0.05,0.2,d.y));
  if(d.y<0.0) {
   float banks=cloud(d.xz/(0.35-d.y)*7.0);
   color=mix(vec3(0.17,0.29,0.33),vec3(0.62,0.68,0.63),smoothstep(0.32,0.7,banks));
   color=mix(vec3(0.32,0.43,0.47),color,smoothstep(0.0,0.25,-d.y));
  }
  COLOR=color;
 }
}
