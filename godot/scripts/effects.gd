extends Node3D

const COLORS := {"air":Color("a7ffdf"),"water":Color("53c6ee"),"earth":Color("aa9d72"),"fire":Color("ff7c36")}
var arena: Node3D
var objects: Dictionary = {}
var seen_event: int = 0
var elapsed: float = 0.0

func _mat(color: Color, glow: float = 1.0) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color=color
	mat.emission_enabled=glow>0
	mat.emission=color
	mat.emission_energy_multiplier=glow
	mat.roughness=0.3
	return mat

func _mesh(root: Node3D, mesh: Mesh, mat: Material, at: Vector3 = Vector3.ZERO, scale_value: Vector3 = Vector3.ONE) -> MeshInstance3D:
	var visual := MeshInstance3D.new()
	visual.mesh=mesh
	visual.material_override=mat
	visual.position=at
	visual.scale=scale_value
	root.add_child(visual)
	return visual

func _ring(root: Node3D, radius: float, mat: Material, at: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var torus := TorusMesh.new()
	torus.inner_radius=maxf(0.02,radius-0.04)
	torus.outer_radius=radius+0.04
	torus.rings=40
	torus.ring_segments=6
	return _mesh(root,torus,mat,at)

func _particles(root: Node3D, color: Color) -> void:
	if DisplayServer.get_name()=="headless":
		return
	var particles := GPUParticles3D.new()
	particles.amount=36
	particles.lifetime=0.45
	particles.visibility_aabb=AABB(Vector3(-4,-4,-4),Vector3(8,8,8))
	var process := ParticleProcessMaterial.new()
	process.direction=Vector3(0,1,0)
	process.spread=100
	process.initial_velocity_min=0.4
	process.initial_velocity_max=1.8
	process.gravity=Vector3(0,0.6,0)
	process.scale_min=0.02
	process.scale_max=0.08
	process.color=color
	particles.process_material=process
	var quad := SphereMesh.new()
	quad.radius=0.6
	quad.height=1.2
	quad.radial_segments=5
	quad.rings=3
	quad.material=_mat(color,2.0)
	particles.draw_pass_1=quad
	root.add_child(particles)

func _create(kind: String, element: String, data: Dictionary) -> Node3D:
	var root := Node3D.new()
	add_child(root)
	var color: Color=COLORS.get(element,Color.WHITE)
	var mat := _mat(color,1.4)
	if kind=="wall":
		_mesh(root,arena.assets["earth-wall"],null)
	elif kind=="ice":
		_mesh(root,arena.assets["ice-lance"],_mat(color,0.7))
	elif element=="earth" and kind in ["primary","rock"]:
		var rock := SphereMesh.new()
		rock.radial_segments=6
		rock.rings=4
		_mesh(root,rock,_mat(color.darkened(0.3),0),Vector3.ZERO,Vector3.ONE*0.7)
	elif kind=="lightning":
		var finish:=Vector3(data.get("tx",data.x),1.1,data.get("tz",data.z))
		var start:=Vector3(data.x,1.2,data.z)
		var previous:=Vector3.ZERO
		for i in range(1,15):
			var point: Vector3=(finish-start)*i/14.0
			if i<14: point+=Vector3(sin(i*17.3)*0.35,cos(i*8.2)*0.32,sin(i*9.7)*0.3)
			var segment:=CylinderMesh.new()
			segment.top_radius=0.035
			segment.bottom_radius=0.035
			segment.height=point.distance_to(previous)
			var beam:=_mesh(root,segment,_mat(Color("cbd9ff"),5),(previous+point)/2)
			var direction: Vector3=(point-previous).normalized()
			beam.quaternion=Quaternion(Vector3.UP,direction)
			previous=point
	elif kind in ["nova","ultimate","zone","flame","eruption"]:
		var radius: float=data.get("radius",4)
		for i in 3:
			_ring(root,radius*(0.5+i*0.25),mat,Vector3(0,0.12+i*0.13,0))
		_particles(root,color)
	elif kind=="cyclone" or element=="air":
		for i in 5:
			var ribbon:=_ring(root,0.3+i*0.18,mat,Vector3(0,i*0.35-0.6,0))
			ribbon.rotation_degrees.z=12+i*8
	else:
		var sphere:=SphereMesh.new()
		sphere.radius=0.32
		sphere.height=0.64
		_mesh(root,sphere,mat,Vector3.ZERO,Vector3(1,1.4,1))
		_particles(root,color)
	return root

func update_state(state: Dictionary) -> void:
	var keep: Dictionary={}
	for category in ["projectiles","walls","zones","effects"]:
		for data in state.get(category,[]):
			var key: String=category+str(data.id)
			keep[key]=true
			var kind: String=data.get("kind",data.get("type","primary"))
			if category=="walls": kind="wall"
			if category=="zones": kind="zone"
			if not objects.has(key):
				objects[key]=_create(kind,data.get("element","earth"),data)
			var root: Node3D=objects[key]
			root.position=Vector3(data.x,data.get("y",0.0),data.z)
			if category=="projectiles":
				root.rotation.y=atan2(float(data.get("vx",0)),float(data.get("vz",1)))
			elif category=="walls":
				root.rotation.y=data.get("aim",0)
				root.scale.y=clampf((float(data.get("maxLife",6))-float(data.life))*5,0.02,1)
			elif category=="effects" and kind!="lightning":
				var ratio: float=1.0-float(data.life)/float(data.get("maxLife",1))
				root.scale=Vector3.ONE*maxf(0.05,0.5+ratio*1.4)
	for key in objects.keys():
		if not keep.has(key):
			objects[key].queue_free()
			objects.erase(key)

func clear() -> void:
	for key in objects:
		objects[key].queue_free()
	objects.clear()

func _process(delta: float) -> void:
	elapsed+=delta
	for key in objects:
		var root: Node3D=objects[key]
		if str(key).begins_with("projectiles"):
			for child in root.get_children():
				if child is MeshInstance3D:
					child.rotation.y+=delta*2.4
