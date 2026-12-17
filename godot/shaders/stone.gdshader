shader_type spatial;
uniform vec3 tint : source_color = vec3(0.19,0.23,0.22);
uniform float tiling = 0.85;
uniform bool masonry = true;
varying vec3 world_pos;
varying vec3 world_normal;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p) {
 vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.0),f.x),f.y);
}
void vertex() { world_pos=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz; world_normal=normalize(MODEL_NORMAL_MATRIX*NORMAL); }
void fragment() {
 vec3 n=normalize(world_normal);
 vec2 p=abs(n.y)>0.55?world_pos.xz:vec2(abs(n.x)>0.5?world_pos.z:world_pos.x,world_pos.y);
 p*=tiling;
 vec2 tile_p=p; tile_p.x+=mod(floor(tile_p.y),2.0)*0.5;
 vec2 edge=min(fract(tile_p),1.0-fract(tile_p));
 float rim=min(edge.x,edge.y);
 float seam=1.0-smoothstep(0.008,0.028,rim);
 float broad=noise(p*4.2),grain=noise(p*48.0);
 float wear=noise(p*2.1+noise(p*12.0)*0.2);
 float variation=hash(floor(tile_p));
 float crack=1.0-smoothstep(0.005,0.015,abs(noise(p*9.0)-0.5));
 float height=grain*0.005+broad*0.018+(masonry?smoothstep(0.0,0.04,rim)*0.045:0.0);
 ALBEDO=tint*(0.82+variation*0.19+broad*0.12)*(1.0-(masonry?seam*0.46:0.0));
 ALBEDO=mix(ALBEDO,ALBEDO*vec3(0.62,0.78,0.47),smoothstep(0.67,0.86,wear)*0.5);
 ALBEDO*=1.0-crack*0.055;
 ROUGHNESS=clamp(0.72+grain*0.2,0.0,1.0);
 vec3 dpdx=dFdx(world_pos),dpdy=dFdy(world_pos);
 vec3 r1=cross(dpdy,n),r2=cross(n,dpdx);
 float determinant=dot(dpdx,r1);
 vec3 gradient=(r1*dFdx(height)+r2*dFdy(height))*sign(determinant)/max(abs(determinant),0.000001);
 NORMAL=normalize((VIEW_MATRIX*vec4(normalize(n-gradient),0.0)).xyz);
}
