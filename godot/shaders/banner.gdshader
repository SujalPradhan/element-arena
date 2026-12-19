shader_type spatial;
render_mode cull_disabled;
void vertex() {
 float free_edge=pow(UV.y,1.7);
 float gust=sin(TIME*1.8+VERTEX.x*2.3)+sin(TIME*3.1-VERTEX.z*3.8)*0.3;
 VERTEX.y+=gust*0.16*free_edge;
 VERTEX.x+=sin(TIME*2.2+UV.y*7.0)*0.025*free_edge;
}
void fragment() {
 float grain=sin(UV.x*1000.0)*sin(UV.y*1500.0);
 float border=smoothstep(0.025,0.04,UV.x)*(1.0-smoothstep(0.96,0.975,UV.x));
 border*=1.0-smoothstep(0.94,0.96,UV.y);
 ALBEDO=mix(vec3(0.37,0.28,0.13),vec3(0.06,0.14,0.15),border)*(1.0+grain*0.025);
 ROUGHNESS=0.92;
 SPECULAR=0.18;
}
