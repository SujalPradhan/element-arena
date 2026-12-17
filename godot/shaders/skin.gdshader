shader_type spatial;
uniform vec3 tint : source_color = vec3(0.56,0.34,0.23);
varying vec3 local_pos;
void vertex() { local_pos=VERTEX; }
void fragment() {
 float pores=sin(local_pos.x*1700.0)*sin(local_pos.y*1900.0)*sin(local_pos.z*1800.0);
 float visibility=1.0-smoothstep(0.7,2.0,length(fwidth(local_pos))*1800.0);
 float lips=exp(-pow((local_pos.y-0.031)/0.008,2.0)-pow(local_pos.z/0.026,2.0))*smoothstep(0.13,0.15,local_pos.x);
 ALBEDO=mix(tint,tint*vec3(0.88,0.66,0.63),lips*0.7)*(0.985+pores*visibility*0.015);
 ROUGHNESS=0.62+pores*visibility*0.035;
 SPECULAR=0.28;
}
