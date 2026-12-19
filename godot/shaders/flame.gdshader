shader_type spatial;
render_mode unshaded,blend_mix,cull_disabled,depth_draw_never,shadows_disabled;
uniform vec3 tint : source_color = vec3(0.95,0.18,0.025);
varying vec3 local_pos;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p) {
 vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.0),f.x),f.y);
}
void vertex() {
 local_pos=VERTEX;
 float tip=clamp(VERTEX.y+0.5,0.0,1.0);
 float taper=1.0-tip*0.55;
 VERTEX.xz*=taper;
 VERTEX.x+=sin(VERTEX.y*11.0+TIME*6.0)*0.10*tip;
 VERTEX.z+=cos(VERTEX.y*9.0-TIME*5.0)*0.07*tip;
}
void fragment() {
 vec2 p=vec2(UV.x*9.0,UV.y*5.0+TIME*2.0);
 float turbulent=noise(p)*0.7+noise(p*2.1)*0.3;
 float edge=pow(max(0.0,dot(NORMAL,VIEW)),1.2);
 float base=smoothstep(-0.45,-0.23,local_pos.y);
 float tip=1.0-smoothstep(0.05,0.48,local_pos.y);
 float core=smoothstep(0.35,0.78,turbulent)*tip;
 vec3 fire=mix(tint,vec3(1.0,0.64,0.12),core);
 ALBEDO=fire;
 EMISSION=fire*(0.55+core*0.7);
 ALPHA=edge*base*tip*smoothstep(0.20,0.64,turbulent)*0.78;
}
