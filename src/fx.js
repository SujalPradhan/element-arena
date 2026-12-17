import * as THREE from "three";
export class ParticleField {
  constructor(scene, count = 2000, smoke = false) {
    this.count = count;
    this.next = 0;
    this.time = 0;
    this.geometry = new THREE.BufferGeometry();
    const attrs = {
      position: 3,
      velocity: 3,
      tint: 3,
      birth: 1,
      life: 1,
      particleSize: 1,
    };
    for (const [key, n] of Object.entries(attrs)) {
      const data = new Float32Array(count * n);
      if (key === "birth") data.fill(-100);
      this.geometry.setAttribute(
        key,
        new THREE.BufferAttribute(data, n).setUsage(THREE.DynamicDrawUsage),
      );
    }
    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: smoke ? THREE.NormalBlending : THREE.AdditiveBlending,
      uniforms: {
        time: { value: 0 },
        pixelRatio: { value: 1 },
        smoke: { value: smoke ? 1 : 0 },
      },
      vertexShader: `attribute vec3 velocity;attribute vec3 tint;attribute float birth;attribute float life;attribute float particleSize;uniform float time;uniform float pixelRatio;varying vec3 vTint;varying float vLife;void main(){float age=time-birth;float visibleParticle=step(0.,age)*step(age,life);float t=clamp(age/life,0.,1.);vLife=visibleParticle*sin(t*3.14159);vTint=tint;vec3 p=position+velocity*max(0.,age)+vec3(0.,-.65,0.)*age*age;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=visibleParticle*min(180.,particleSize*pixelRatio*320./max(1.,-mv.z))*(1.+t);}`,
      fragmentShader: `uniform float smoke;varying vec3 vTint;varying float vLife;void main(){float d=length(gl_PointCoord-.5)*2.;float soft=pow(max(0.,1.-d),mix(2.2,.8,smoke));float a=soft*vLife;gl_FragColor=vec4(vTint*mix(1.7,.55,smoke),a*mix(.8,.22,smoke));}`,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }
  emit(position, element, count = 8, speed = 2, life = 0.7) {
    const palette = {
        air: "#a7e9dc",
        water: "#54c9f1",
        earth: "#a8946b",
        fire: "#ff7933",
      },
      color = new THREE.Color(palette[element] ?? element);
    const a = this.geometry.attributes;
    for (let i = 0; i < count; i++) {
      const n = this.next++ % this.count;
      a.position.setXYZ(
        n,
        position.x + (Math.random() - 0.5) * 0.25,
        position.y + (Math.random() - 0.5) * 0.25,
        position.z + (Math.random() - 0.5) * 0.25,
      );
      a.velocity.setXYZ(
        n,
        (Math.random() - 0.5) * speed,
        Math.random() * speed * 0.8,
        (Math.random() - 0.5) * speed,
      );
      a.tint.setXYZ(n, color.r, color.g, color.b);
      a.birth.setX(n, this.time);
      a.life.setX(n, life * (0.7 + Math.random() * 0.7));
      a.particleSize.setX(
        n,
        element === "earth" ? 0.12 : element === "fire" ? 0.18 : 0.11,
      );
    }
    for (const attr of Object.values(a)) attr.needsUpdate = true;
  }
  update(time, pixelRatio) {
    this.time = time;
    this.material.uniforms.time.value = time;
    this.material.uniforms.pixelRatio.value = pixelRatio;
  }
}
export function ribbon(radius, height, turns, color) {
  const points = [];
  for (let i = 0; i < 80; i++) {
    const t = i / 79,
      angle = t * Math.PI * 2 * turns;
    points.push(
      new THREE.Vector3(
        Math.cos(angle) * radius * (0.4 + t * 0.6),
        t * height,
        Math.sin(angle) * radius * (0.4 + t * 0.6),
      ),
    );
  }
  return new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points),
      90,
      0.035,
      5,
      false,
    ),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
}
export function flameMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      time: { value: 0 },
      tint: { value: new THREE.Color("#ff7832") },
    },
    vertexShader:
      "varying vec2 vUv;void main(){vUv=uv;vec3 p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}",
    fragmentShader: `varying vec2 vUv;uniform float time;uniform vec3 tint;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}void main(){vec2 uv=vUv;float n=noise(uv*vec2(7.,5.)-vec2(time*.4,time*3.))+noise(uv*vec2(13.,9.)-vec2(-time,time*4.))*.5;float width=(1.-uv.y)*.5;float center=uv.x-.5+sin(uv.y*9.-time*5.)*.04;float a=smoothstep(width,width-.14,abs(center)+n*.1)*smoothstep(0.,.15,uv.y)*pow(1.-uv.y,.45);vec3 c=mix(vec3(2.5,1.6,.35),tint*1.5,uv.y);gl_FragColor=vec4(c,a*.8);}`,
  });
}
export function cloudSky() {
  return new THREE.Mesh(
    new THREE.SphereGeometry(230, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { time: { value: 0 }, cloudSteps: { value: 10 } },
      vertexShader:
        "varying vec3 vWorld;void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 vWorld;uniform float time;uniform int cloudSteps;float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);}float fbm(vec3 p){return n(p)*.55+n(p*2.02)*.3+n(p*4.03)*.15;}void main(){vec3 ray=normalize(vWorld-cameraPosition);float h=ray.y;vec3 color=mix(vec3(.36,.48,.5),vec3(.055,.14,.22),smoothstep(-.1,.65,h));vec3 sun=normalize(vec3(-.45,.3,-.75));float sundot=max(0.,dot(ray,sun));color+=vec3(1.1,.51,.18)*pow(sundot,18.)*.7+vec3(3.,1.8,.65)*pow(sundot,400.);if(h<.18){float start=max(8.,(-12.-cameraPosition.y)/min(-.03,ray.y));float trans=1.;vec3 cloud=vec3(0.);for(int i=0;i<16;i++){if(i>=cloudSteps)break;float dist=start+float(i)*8.;vec3 p=cameraPosition+ray*dist;float band=smoothstep(-36.,-22.,p.y)*(1.-smoothstep(-15.,-8.,p.y));float density=max(0.,fbm(p*.035+vec3(time*.006,0.,0.))-.34)*band;float light=fbm(p*.035+vec3(-.25,.45,-.3));float alpha=1.-exp(-density*1.3);cloud+=trans*alpha*mix(vec3(.17,.28,.32),vec3(.69,.72,.65),light);trans*=1.-alpha;}color=color*trans+cloud;}float upper=fbm(ray*7.+vec3(time*.002,0.,0.));color=mix(color,vec3(.55,.61,.61),max(0.,upper-.6)*.3);gl_FragColor=vec4(color,1.);}`,
    }),
  );
}
