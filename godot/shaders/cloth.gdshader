shader_type spatial;
uniform vec3 tint : source_color = vec3(0.035,0.1,0.12);
varying vec3 local_pos;
void vertex() { local_pos=VERTEX; }
void fragment() {
 vec2 p=local_pos.xy*290.0;
 float weave=sin(p.x)*sin(p.y);
 float visible=1.0-smoothstep(0.8,2.5,max(fwidth(p.x),fwidth(p.y)));
 float folds=0.94+sin(local_pos.y*18.0+sin(local_pos.x*9.0))*0.06;
 ALBEDO=tint*folds*(1.0+weave*visible*0.12);
 ROUGHNESS=0.86;
 SPECULAR=0.24;
}
