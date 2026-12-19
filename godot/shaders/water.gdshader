shader_type spatial;
varying vec3 world_pos;
void vertex() {
 world_pos=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz;
 VERTEX.y+=sin(VERTEX.x*2.5+TIME*0.8)*0.012+cos(VERTEX.z*3.1-TIME*0.7)*0.01;
}
void fragment() {
 vec2 p=world_pos.xz;
 float wave=sin(p.x*4.0+p.y*2.4+TIME*0.8)*0.5+cos(p.y*5.2-p.x*1.2-TIME*0.7)*0.5;
 float fine=sin(p.x*11.2-p.y*7.6+TIME*1.3);
 float shore=smoothstep(3.25,3.67,length(p));
 float caustic=pow(max(0.0,1.0-abs(wave+fine*0.12)),14.0);
 ALBEDO=mix(vec3(0.008,0.055,0.062),vec3(0.055,0.13,0.12),shore);
 ALBEDO+=vec3(0.012,0.025,0.022)*caustic;
 EMISSION=vec3(0.004,0.009,0.007)*caustic;
 METALLIC=0.25; ROUGHNESS=0.16; SPECULAR=0.8;
 NORMAL_MAP=normalize(vec3(sin(p.x*4.0+p.y*2.4+TIME)*0.11,cos(p.y*5.2-p.x+TIME*0.8)*0.11,1.0))*0.5+0.5;
}
