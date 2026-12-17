shader_type spatial;
render_mode blend_mix,depth_draw_opaque;
varying vec3 world_pos;
void vertex() { world_pos=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz; VERTEX.y += sin(VERTEX.x*3.0+TIME)*0.018+cos(VERTEX.z*2.5-TIME*0.8)*0.014; }
void fragment() {
 float wave=sin(world_pos.x*3.0+TIME)+cos(world_pos.z*2.5-TIME*0.8);
 ALBEDO=mix(vec3(0.025,0.16,0.19),vec3(0.12,0.36,0.36),0.5+wave*0.15);
 METALLIC=0.45; ROUGHNESS=0.14;
 NORMAL_MAP=vec3(0.5+sin(world_pos.x*6.0+TIME)*0.12,0.5+cos(world_pos.z*5.0-TIME)*0.12,1.0);
}
