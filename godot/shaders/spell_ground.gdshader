shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never,shadows_disabled;
uniform vec3 tint : source_color = vec3(0.6,0.8,0.8);
void fragment() {
 float radius=length(UV-0.5)*2.0;
 float ripple=sin(radius*35.0-TIME*5.0)*0.5+0.5;
 float band=exp(-pow((radius-0.87)*24.0,2.0));
 float inner=smoothstep(0.25,0.65,radius)*(1.0-smoothstep(0.82,1.0,radius));
 ALBEDO=tint;
 EMISSION=tint*0.25;
 ALPHA=band*0.18+inner*ripple*0.07;
}
