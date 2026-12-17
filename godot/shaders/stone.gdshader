shader_type spatial;
uniform vec3 tint : source_color = vec3(0.23,0.29,0.27);
uniform float tiling = 1.0;
varying vec3 world_pos;
void vertex() { world_pos = (MODEL_MATRIX * vec4(VERTEX,1.0)).xyz; }
void fragment() {
 vec2 p = world_pos.xz * tiling;
 p.x += mod(floor(p.y),2.0)*0.5;
 vec2 edge = abs(fract(p)-0.5);
 float mortar = smoothstep(0.47,0.49,max(edge.x,edge.y));
 float grain = fract(sin(dot(floor(p*120.0),vec2(12.9898,78.233)))*43758.5453);
 float tile = fract(sin(dot(floor(p),vec2(25.7,69.3)))*1782.23);
 ALBEDO = tint * (0.86+tile*0.18+grain*0.1) * (1.0-mortar*0.32);
 ROUGHNESS = 0.88;
 NORMAL_MAP = vec3(0.5+sin(p.x*130.0)*0.015,0.5+sin(p.y*113.0)*0.015,1.0);
}
