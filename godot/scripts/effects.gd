extends Node3D

const COLORS := {"air":Color("d2e6e2"),"water":Color("53c6ee"),"earth":Color("aa9d72"),"fire":Color("ff7c36")}
var arena: Node3D
var objects: Dictionary={}
var elapsed: float=0.0
var high_quality: bool=false
var max_objects: int=64
var gestures: Array[Node3D]=[]

func _mat(color: Color, glow: float=1.0) -> StandardMaterial3D:
	var mat:=StandardMaterial3D.new()
	mat.albedo_color=color
	mat.emission_enabled=glow>0
	mat.emission=color
	mat.emission_energy_multiplier=glow
	mat.roughness=0.3
	return mat

func _mesh(root: Node3D, mesh: Mesh, mat: Material, at: Vector3=Vector3.ZERO, scale_value: Vector3=Vector3.ONE) -> MeshInstance3D:
	var visual:=MeshInstance3D.new()
	visual.mesh=mesh
	visual.material_override=mat
	visual.position=at
	visual.scale=scale_value
	visual.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(visual)
	return visual

func _ring(root: Node3D, radius: float, mat: Material, at: Vector3=Vector3.ZERO) -> MeshInstance3D:
	var torus:=TorusMesh.new()
	torus.inner_radius=maxf(0.02,radius-0.035)
	torus.outer_radius=radius+0.035
	torus.rings=48
	torus.ring_segments=6
	return _mesh(root,torus,mat,at)

func _ribbon(root: Node3D, radius: float, height: float, turns: float, color: Color, phase: float=0) -> void:
	var tool:=SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in 65:
		var t: float=i/64.0
		var angle: float=t*TAU*turns+phase
		var r: float=radius*(0.5+t*0.5)
		for side in 2:
			tool.set_uv(Vector2(t,side))
			tool.set_normal(Vector3.UP)
			var offset: float=(side-0.5)*0.13
			tool.add_vertex(Vector3(sin(angle)*(r+offset),height*(t-0.5),cos(angle)*(r+offset)))
	var mat:=ShaderMaterial.new()
	mat.shader=load("res://shaders/wind.gdshader")
	mat.set_shader_parameter("tint",color)
	_mesh(root,tool.commit(),mat)

func _flame(root: Node3D, at: Vector3, size_value: float=1) -> void:
	var sphere:=SphereMesh.new()
	sphere.radius=0.35
	sphere.height=0.9
	sphere.radial_segments=12
	sphere.rings=8
	var mat:=ShaderMaterial.new()
	mat.shader=load("res://shaders/flame.gdshader")
	_mesh(root,sphere,mat,at,Vector3(0.8,2.2,0.8)*size_value)

func _particles(root: Node3D, color: Color, smoke: bool=false, burst: bool=false) -> void:
	if DisplayServer.get_name()=="headless": return
	var particles:=GPUParticles3D.new()
	particles.amount=32 if high_quality else 16
	particles.lifetime=0.75 if smoke else 0.4
	particles.one_shot=burst
	particles.explosiveness=0.9 if burst else 0.0
	particles.visibility_aabb=AABB(Vector3(-12,-8,-12),Vector3(24,20,24))
	var process:=ParticleProcessMaterial.new()
	process.direction=Vector3.UP
	process.spread=100 if burst else 35
	process.initial_velocity_min=1.2 if burst else 0.3
	process.initial_velocity_max=3.0 if burst else 1.4
	process.gravity=Vector3(0,0.5 if smoke else -0.6,0)
	process.scale_min=0.12 if smoke else 0.025
	process.scale_max=0.3 if smoke else 0.07
	var gradient:=Gradient.new()
	gradient.set_color(0,Color(color,0.3 if smoke else 1.0))
	gradient.set_color(1,Color(color,0))
	var ramp:=GradientTexture1D.new()
	ramp.gradient=gradient
	process.color_ramp=ramp
	particles.process_material=process
	var quad:=QuadMesh.new()
	quad.size=Vector2.ONE
	var mat:=_mat(color,0 if smoke else 0.35)
	mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.vertex_color_use_as_albedo=true
	mat.albedo_color=Color.WHITE
	mat.billboard_mode=BaseMaterial3D.BILLBOARD_PARTICLES
	mat.billboard_keep_scale=true
	mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	var fade:=Gradient.new()
	fade.set_color(0,Color.WHITE)
	fade.set_color(1,Color(1,1,1,0))
	var soft:=GradientTexture2D.new()
	soft.gradient=fade
	soft.fill=GradientTexture2D.FILL_RADIAL
	soft.fill_from=Vector2(0.5,0.5)
	soft.fill_to=Vector2(1,0.5)
	soft.width=32
	soft.height=32
	mat.albedo_texture=soft
	quad.material=mat
	particles.draw_pass_1=quad
	root.add_child(particles)

func _bolt(root: Node3D, start: Vector3, finish: Vector3, radius: float=0.03) -> void:
	var previous:=start
	var tool:=SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(1,13):
		var point: Vector3=start.lerp(finish,i/12.0)
		if i<12: point+=Vector3(sin(i*17.3)*0.17,cos(i*8.2)*0.17,sin(i*9.7)*0.15)
		var rotation:=Quaternion(Vector3.UP,(point-previous).normalized())
		for side in 5:
			var a:=rotation*Vector3(cos(side*TAU/5)*radius,0,sin(side*TAU/5)*radius)
			var b:=rotation*Vector3(cos((side+1)*TAU/5)*radius,0,sin((side+1)*TAU/5)*radius)
			for vertex in [previous+a,point+a,point+b,previous+a,point+b,previous+b]:
				tool.add_vertex(vertex)
		previous=point
	tool.generate_normals()
	_mesh(root,tool.commit(),_mat(Color("c6d9ff"),1.8))

func _add_trail(root: Node3D, element: String) -> void:
	var material:=ShaderMaterial.new()
	material.shader=load("res://shaders/motion_trail.gdshader")
	material.set_shader_parameter("tint",COLORS.get(element,Color.WHITE))
	var trail:=_mesh(root,ImmediateMesh.new(),material)
	trail.name="MotionTrail"
	root.set_meta("trail",trail)
	root.set_meta("trail_points",[])

func _draw_trail(root: Node3D, emitting: bool) -> void:
	var points: Array=root.get_meta("trail_points",[])
	if emitting:
		if not points.is_empty() and Vector3(points.back().at).distance_to(root.global_position)>6:
			points.clear()
		if points.is_empty() or Vector3(points.back().at).distance_to(root.global_position)>0.025:
			points.append({"at":root.global_position,"time":elapsed})
	while not points.is_empty() and (elapsed-float(points.front().time)>0.20 or points.size()>12): points.pop_front()
	root.set_meta("trail_points",points)
	var trail: MeshInstance3D=root.get_meta("trail")
	var mesh: ImmediateMesh=trail.mesh
	mesh.clear_surfaces()
	var camera: Camera3D=get_viewport().get_camera_3d()
	if points.size()<2 or not camera: return
	mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in points.size():
		var at: Vector3=points[i].at
		var previous: Vector3=points[maxi(0,i-1)].at
		var next: Vector3=points[mini(points.size()-1,i+1)].at
		var side: Vector3=(next-previous).cross(camera.global_position-at).normalized()
		if side.length_squared()<0.001: side=Vector3.RIGHT
		var fade: float=clampf(1-(elapsed-float(points[i].time))/0.20,0,1)
		for edge in 2:
			mesh.surface_set_uv(Vector2(float(i)/(points.size()-1),edge))
			mesh.surface_set_color(Color(1,1,1,fade))
			mesh.surface_add_vertex(trail.to_local(at+side*(edge-0.5)*0.16*fade))
	mesh.surface_end()

func gesture(actor: Node3D, action: String) -> void:
	if action not in ["primary","heavy","skill","ultimate"]: return
	var skeleton: Skeleton3D=actor._find_type(actor.model,"Skeleton3D")
	if not skeleton: return
	var names: Array=["LeftFoot" if actor.action_clip=="cast_alternate" else "RightFoot"] if actor.element=="air" else ["RightHand"]
	if actor.element!="air" and action in ["heavy","skill","ultimate"]: names=["LeftHand","RightHand"]
	for name in names:
		while gestures.size()>=8:
			gestures.pop_front().queue_free()
		var node:=Node3D.new()
		add_child(node)
		node.set_meta("skeleton",skeleton)
		node.set_meta("bone",skeleton.find_bone(name))
		node.set_meta("remaining",actor.animator.get_animation(actor.action_clip).length/1.25)
		_add_trail(node,actor.element)
		gestures.append(node)

func _create(kind: String, element: String, data: Dictionary) -> Node3D:
	var root:=Node3D.new()
	add_child(root)
	var color: Color=COLORS.get(element,Color.WHITE)
	var mat:=_mat(Color(color,0.18),0.15)
	mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	if kind=="wall":
		_mesh(root,arena.assets["earth-wall"],null)
		_particles(root,Color("867b63"),true,true)
	elif kind=="ice":
		var ice:=_mat(Color("65acc3"),0.2)
		ice.metallic=0.25
		ice.roughness=0.12
		_mesh(root,arena.assets["ice-lance"],ice)
		_particles(root,Color("c6f2ff"))
	elif element=="earth" and kind in ["primary","rock"]:
		_mesh(root,arena.assets.boulder,null)
		_particles(root,Color("75634d"),true)
	elif kind=="lightning":
		var finish:=Vector3(data.get("tx",data.x)-data.x,1.1,data.get("tz",data.z)-data.z)
		_bolt(root,Vector3(0,1.2,0),finish)
		for i in 2:
			var branch: Vector3=finish*(0.3+i*0.25)
			_bolt(root,branch+Vector3(0,1.2,0),branch+Vector3(2.0-i*4.0,2.5,-1.5),0.016)
		var light:=OmniLight3D.new()
		light.light_color=Color("b8d2ff")
		light.light_energy=2.0
		light.omni_range=5
		light.position.y=1.5
		root.add_child(light)
	elif kind in ["nova","ultimate","zone","flame","eruption"]:
		var radius: float=data.get("radius",4)
		var plane:=PlaneMesh.new()
		plane.size=Vector2.ONE*radius*2.2
		var ground:=ShaderMaterial.new()
		ground.shader=load("res://shaders/spell_ground.gdshader")
		ground.set_shader_parameter("tint",color)
		_mesh(root,plane,ground,Vector3(0,0.08,0))
		if element=="fire":
			for i in 6:
				var angle: float=i*TAU/6
				_flame(root,Vector3(sin(angle)*radius,0.4,cos(angle)*radius),0.55)
			_particles(root,Color("ffad53"))
		elif element=="air":
			for i in 3: _ribbon(root,radius*(0.45+i*0.15),2.5,1.4,color,i*TAU/3)
		elif element=="earth":
			_particles(root,Color("a69775"),true,true)
		else:
			for i in 3: _ribbon(root,radius*(0.5+i*0.2),0.5,0.85,color,i*TAU/3)
	elif kind in ["hit","block","defeat"]:
		_ring(root,0.35,mat,Vector3(0,1,0))
		_particles(root,color,false,true)
	elif kind=="cyclone" or element=="air":
		for i in 3: _ribbon(root,0.9 if kind=="cyclone" else 0.45,2.6 if kind=="cyclone" else 0.45,1.8,color,i*TAU/3)
	elif element=="fire":
		_flame(root,Vector3.ZERO,0.8)
		_particles(root,Color("ff9b39"))
		if high_quality: _particles(root,Color("423e3b"),true)
	else:
		var drop:=SphereMesh.new()
		drop.radius=0.16
		drop.height=0.32
		drop.radial_segments=20
		drop.rings=12
		var water:=ShaderMaterial.new()
		water.shader=load("res://shaders/water_spell.gdshader")
		_mesh(root,drop,water,Vector3.ZERO,Vector3(0.9,0.9,3.5))
		for i in 2: _ribbon(root,0.4,0.22,0.7,Color("b8dce4"),i*PI)
		_particles(root,Color("b4d9df"))
	return root

func update_state(state: Dictionary) -> void:
	var keep: Dictionary={}
	for category in ["walls","zones","effects","projectiles"]:
		for data in state.get(category,[]):
			var key: String=category+str(data.id)
			keep[key]=true
			var kind: String=data.get("kind",data.get("type","primary"))
			if category=="walls": kind="wall"
			if category=="zones": kind="zone"
			if objects.has(key) and objects[key].has_meta("retiring"):
				objects[key].queue_free()
				objects.erase(key)
			if not objects.has(key):
				if objects.size()>=max_objects:
					for retired_key in objects.keys():
						if objects[retired_key].has_meta("retiring"):
							objects[retired_key].queue_free()
							objects.erase(retired_key)
							break
				if objects.size()>=max_objects: continue
				objects[key]=_create(kind,data.get("element","earth"),data)
				if category=="projectiles": _add_trail(objects[key],data.get("element","earth"))
			var root: Node3D=objects[key]
			var target:=Vector3(data.x,data.get("y",0.0),data.z)
			if not root.has_meta("target"):
				root.position=target
				root.set_meta("age",0.0)
			root.set_meta("target",target)
			root.set_meta("sample_age",0.0)
			root.set_meta("velocity",Vector3(data.get("vx",0),0,data.get("vz",0)))
			if category=="projectiles": root.set_meta("yaw",atan2(float(data.get("vx",0)),float(data.get("vz",1))))
			elif category=="walls":
				root.rotation.y=data.get("aim",0)
				root.set_meta("wall",true)
			elif category=="effects" and kind!="lightning":
				var ratio: float=1.0-float(data.life)/float(data.get("maxLife",1))
				root.set_meta("size",maxf(0.05,0.5+ratio*1.4))
	for key in objects.keys():
		if not keep.has(key) and not objects[key].has_meta("retiring"):
			var root: Node3D=objects[key]
			if root.has_meta("trail"):
				root.set_meta("retiring",0.20)
				for child in root.get_children():
					if child!=root.get_meta("trail"): child.queue_free()
			else:
				root.queue_free()
				objects.erase(key)

func clear() -> void:
	for gesture_node in gestures: gesture_node.queue_free()
	gestures.clear()
	for key in objects: objects[key].queue_free()
	objects.clear()

func set_quality(high: bool) -> void:
	high_quality=high
	max_objects=96 if high else 64
	while objects.size()>max_objects:
		var key: String=objects.keys().back()
		objects[key].queue_free()
		objects.erase(key)
	for root in objects.values():
		for child in root.get_children():
			if child is GPUParticles3D: child.amount=32 if high else 16

func _process(delta: float) -> void:
	elapsed+=delta
	for node in gestures.duplicate():
		var skeleton: Variant=node.get_meta("skeleton")
		var remaining: float=float(node.get_meta("remaining"))-delta
		if not is_instance_valid(skeleton) or remaining<=-0.20:
			node.queue_free()
			gestures.erase(node)
			continue
		node.set_meta("remaining",remaining)
		if remaining>0: node.global_position=skeleton.global_transform*skeleton.get_bone_global_pose(int(node.get_meta("bone"))).origin
		_draw_trail(node,remaining>0)
	for key in objects.keys():
		var root: Node3D=objects[key]
		if root.has_meta("retiring"):
			var remaining: float=float(root.get_meta("retiring"))-delta
			root.set_meta("retiring",remaining)
			_draw_trail(root,false)
			if remaining<=0:
				root.queue_free()
				objects.erase(key)
			continue
		var age: float=float(root.get_meta("age",0))+delta
		var sample_age: float=minf(float(root.get_meta("sample_age",0))+delta,0.05)
		root.set_meta("age",age)
		root.set_meta("sample_age",sample_age)
		var target: Vector3=root.get_meta("target",root.position)
		if str(key).begins_with("projectiles"):
			target+=Vector3(root.get_meta("velocity",Vector3.ZERO))*sample_age
			root.rotation.y=lerp_angle(root.rotation.y,float(root.get_meta("yaw",0)),1-exp(-delta*25))
			for child in root.get_children():
				if child is MeshInstance3D and child.name!="MotionTrail": child.rotation.y+=delta*1.8
		root.position=root.position.lerp(target,1-exp(-delta*35))
		if root.has_meta("trail"): _draw_trail(root,true)
		if root.get_meta("wall",false):
			root.scale.y=maxf(0.02,smoothstep(0,0.24,age))
		elif root.has_meta("size"):
			root.scale=root.scale.lerp(Vector3.ONE*float(root.get_meta("size")),1-exp(-delta*16))
