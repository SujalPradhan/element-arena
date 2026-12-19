shader_type spatial;
render_mode blend_mix,cull_disabled,shadows_disabled;
void vertex() {
 VERTEX.x+=sin(UV.y*11.0+TIME*6.0)*0.018;
 VERTEX.y+=cos(UV.y*9.0-TIME*5.0)*0.015;
}
void fragment() {
 float fresnel=pow(1.0-max(0.0,dot(NORMAL,VIEW)),2.3);
 float streak=pow(max(0.0,sin(UV.y*27.0+UV.x*8.0-TIME*7.0)),12.0);
 ALBEDO=mix(vec3(0.025,0.16,0.20),vec3(0.43,0.72,0.78),fresnel);
 EMISSION=vec3(0.09,0.16,0.17)*streak;
 METALLIC=0.16;
 SPECULAR=0.8;
 ROUGHNESS=0.1;
 ALPHA=0.55+fresnel*0.35;
}
