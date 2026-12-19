shader_type spatial;
render_mode unshaded,blend_mix,cull_disabled,depth_draw_never,shadows_disabled;
uniform vec3 tint : source_color = vec3(0.7,0.85,0.9);
void fragment() {
 float edge=pow(max(0.0,sin(UV.y*3.14159265)),1.5);
 float ends=sin(UV.x*3.14159265);
 ALBEDO=tint;
 EMISSION=tint*0.3;
 ALPHA=edge*ends*COLOR.a*0.46;
}
