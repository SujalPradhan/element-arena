shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never,shadows_disabled;
uniform vec3 tint : source_color = vec3(0.75,0.87,0.85);
void vertex() { VERTEX.x+=sin(UV.x*20.0+TIME*4.0)*0.04; }
void fragment() {
 float edge=sin(UV.y*3.14159265);
 float streak=0.35+0.65*pow(max(0.0,sin(UV.x*19.0-TIME*7.0)),2.0);
 float end=smoothstep(0.0,0.12,UV.x)*(1.0-smoothstep(0.8,1.0,UV.x));
 ALBEDO=tint; EMISSION=tint*0.25; ALPHA=edge*streak*end*0.45;
}
