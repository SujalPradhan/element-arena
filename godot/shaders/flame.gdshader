shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never,shadows_disabled;
uniform vec3 tint : source_color = vec3(1.0,0.22,0.035);
varying vec3 local_pos;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p) {
 vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.0),f.x),f.y);
}
void vertex() {
 local_pos=VERTEX;
 float tip=clamp(VERTEX.y+0.5,0.0,1.0);
 VERTEX.x+=sin(VERTEX.y*12.0+TIME*9.0)*0.12*tip;
 VERTEX.z+=cos(VERTEX.y*10.0-TIME*7.0)*0.08*tip;
}
void fragment() {
 vec2 p=vec2(UV.x*7.0,UV.y*4.0+TIME*2.2);
 float turbulent=noise(p)+noise(p*2.3)*0.35;
 float edge=pow(max(0.0,dot(NORMAL,VIEW)),0.6);
 float heat=clamp(1.0-UV.y,0.0,1.0);
 vec3 fire=mix(tint,vec3(1.0,0.75,0.2),smoothstep(0.25,0.8,turbulent)*heat);
 ALBEDO=fire; EMISSION=fire*1.5;
 ALPHA=edge*smoothstep(0.22,0.75,turbulent)*0.72;
}
