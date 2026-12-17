extends Node3D

var assets: Dictionary = {}
var sun: DirectionalLight3D
var environment: Environment
var stone: ShaderMaterial
var flags: Array[MeshInstance3D] = []
var flames: Array[MeshInstance3D] = []
var elapsed: float = 0.0

func _ready() -> void:
	stone = ShaderMaterial.new()
	stone.shader = load("res://shaders/stone.gdshader")
	_build_lighting()
	for asset in ["island", "pillar", "gateway", "brazier", "boulder", "earth-wall", "ice-lance"]:
		assets[asset] = _merge_asset(asset)
	_build_temple()

func material(color: Color, metal: float = 0.0, emission: float = 0.0) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.metallic = metal
	mat.roughness = 0.65
	if emission > 0:
		mat.emission_enabled = true
		mat.emission = color
		mat.emission_energy_multiplier = emission
	return mat

func _merge_asset(asset: String) -> ArrayMesh:
	var source: Node3D = load("res://assets/" + asset + ".glb").instantiate()
	var groups: Dictionary = {}
	_collect(source, Transform3D.IDENTITY, groups)
	var result := ArrayMesh.new()
	for key in groups:
		var group: Dictionary = groups[key]
		group.tool.commit(result)
		var mat: Material = group.material
		if str(key).contains("stone") or str(key)=="earth":
			var rock_material:=stone.duplicate() as ShaderMaterial
			rock_material.set_shader_parameter("tiling",1.3)
			rock_material.set_shader_parameter("tint",Color("65716b") if str(key)!="earth" else Color("75654a"))
			rock_material.set_shader_parameter("masonry",str(key)!="earth")
			mat=rock_material
		result.surface_set_material(result.get_surface_count()-1, mat)
	source.free()
	return result

func _collect(node: Node, parent_transform: Transform3D, groups: Dictionary) -> void:
	var transform := parent_transform
	if node is Node3D:
		transform *= node.transform
	if node is MeshInstance3D:
		for surface in node.mesh.get_surface_count():
			var mat: Material = node.get_active_material(surface)
			var key: String = mat.resource_name if mat else "stone"
			if not groups.has(key):
				var tool := SurfaceTool.new()
				tool.begin(Mesh.PRIMITIVE_TRIANGLES)
				groups[key] = {"tool":tool,"material":mat}
			groups[key].tool.append_from(node.mesh, surface, transform)
	for child in node.get_children():
		_collect(child, transform, groups)

func model(asset: String, at: Vector3 = Vector3.ZERO, scale_value: Vector3 = Vector3.ONE) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	instance.mesh = assets[asset]
	instance.position = at
	instance.scale = scale_value
	add_child(instance)
	return instance

func shape(mesh: Mesh, mat: Material, at: Vector3, scale_value: Vector3 = Vector3.ONE) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.material_override = mat
	instance.position = at
	instance.scale = scale_value
	add_child(instance)
	return instance

func ring(radius: float, width: float, at: Vector3, mat: Material) -> MeshInstance3D:
	var torus := TorusMesh.new()
	torus.inner_radius = radius-width
	torus.outer_radius = radius+width
	torus.rings = 64
	torus.ring_segments = 8
	return shape(torus, mat, at)

func _build_lighting() -> void:
	environment = Environment.new()
	environment.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ShaderMaterial.new()
	sky_mat.shader=load("res://shaders/sky.gdshader")
	sky.sky_material = sky_mat
	sky.process_mode=Sky.PROCESS_MODE_QUALITY
	sky.radiance_size=Sky.RADIANCE_SIZE_256
	environment.sky = sky
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.ambient_light_energy = 0.55
	environment.tonemap_mode = Environment.TONE_MAPPER_ACES
	environment.fog_enabled = true
	environment.fog_light_color = Color("7b969d")
	environment.fog_density = 0.003
	environment.glow_enabled = true
	environment.glow_intensity = 0.5
	var world := WorldEnvironment.new()
	world.environment = environment
	add_child(world)
	sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48,-32,0)
	sun.light_color = Color("fff0ca")
	sun.light_energy = 1.25
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 55
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	add_child(sun)
	var fill:=DirectionalLight3D.new()
	fill.rotation_degrees=Vector3(-28,145,0)
	fill.light_color=Color("b7d0dc")
	fill.light_energy=0.3
	add_child(fill)
	var reflection:=ReflectionProbe.new()
	reflection.position=Vector3(0,4,0)
	reflection.size=Vector3(38,18,38)
	reflection.box_projection=true
	reflection.intensity=0.7
	add_child(reflection)

func _build_temple() -> void:
	model("island")
	var floor_mesh := CylinderMesh.new()
	floor_mesh.top_radius = 16.83
	floor_mesh.bottom_radius = 16.83
	floor_mesh.height = 0.08
	floor_mesh.radial_segments = 96
	shape(floor_mesh,stone,Vector3(0,-0.03,0))
	var gold := material(Color("b9a46b"),0.7)
	for radius in [4.2,4.45,12.2,15.85,16.25]:
		ring(radius,0.025,Vector3(0,0.04,0),gold)
	var pool := CylinderMesh.new()
	pool.top_radius = 3.65
	pool.bottom_radius = 3.65
	pool.height = 0.025
	pool.radial_segments = 64
	var water := ShaderMaterial.new()
	water.shader = load("res://shaders/water.gdshader")
	shape(pool,water,Vector3(0,0.035,0))
	for i in 8:
		var angle: float = i * TAU/8
		var pillar := model("pillar",Vector3(sin(angle)*14.5,0,cos(angle)*14.5))
		pillar.rotation.y = angle
		pillar.scale.y = 1.12 if i%3 == 0 else 0.92
		if i%2 == 1:
			var banner := PlaneMesh.new()
			banner.size = Vector2(1.6,2.6)
			var flag := shape(banner,material(Color("284d53")),pillar.position+Vector3(0,5.0,0))
			flag.rotation_degrees.x = 90
			flag.rotation.y = angle
			flags.append(flag)
	model("gateway",Vector3(0,0,-23.5))
	var terrace := CylinderMesh.new()
	terrace.top_radius=7
	terrace.bottom_radius=6
	terrace.height=1
	shape(terrace,material(Color("657a77")),Vector3(0,-0.55,-23.5))
	for i in 5:
		var step_mesh := BoxMesh.new()
		step_mesh.size=Vector3(4.7,0.24,1.2)
		shape(step_mesh,material(Color("657a77")),Vector3(0,-0.1-i*0.025,-17-i*1.05))
	for at in [Vector3(-6,0,-16.2),Vector3(6,0,-16.2),Vector3(-12,0,11),Vector3(12,0,11)]:
		model("brazier",at)
		var flame_mesh := SphereMesh.new()
		flame_mesh.radius=0.18
		flame_mesh.height=0.9
		var flame_material:=ShaderMaterial.new()
		flame_material.shader=load("res://shaders/flame.gdshader")
		var flame := shape(flame_mesh,flame_material,at+Vector3(0,1.9,0))
		flames.append(flame)
	for i in 18:
		var angle: float = i*2.399
		var radius: float = 65+(i%5)*14
		var rock := SphereMesh.new()
		rock.radial_segments=5
		rock.rings=3
		var mountain := shape(rock,material(Color("3a656c")),Vector3(sin(angle)*radius,-18,cos(angle)*radius),Vector3(9,22+i%7,8))
		mountain.rotation.z = sin(angle)*0.3
	for at in [Vector3(-12,0,-10),Vector3(11,0,-10),Vector3(-5,0,-25),Vector3(7,0,-26)]:
		var trunk := CylinderMesh.new()
		trunk.top_radius=0.12
		trunk.bottom_radius=0.35
		trunk.height=3.3
		shape(trunk,material(Color("4a4234")),at+Vector3(0,1.65,0))
		for i in 5:
			var leaf := SphereMesh.new()
			leaf.radial_segments=7
			leaf.rings=4
			shape(leaf,material(Color("467664")),at+Vector3(sin(i*2.4)*1.2,3+i*0.22,cos(i*2.4)),Vector3(2.5,0.7,1.8))

func _process(delta: float) -> void:
	elapsed += delta
	for i in flags.size():
		flags[i].rotation.z = sin(elapsed*1.8+i)*0.07
	for i in flames.size():
		flames[i].scale = Vector3(1+sin(elapsed*14+i)*0.12,1+sin(elapsed*9+i)*0.2,1)

func set_quality(high: bool) -> void:
	sun.shadow_enabled = true
	environment.glow_enabled = high
	get_viewport().msaa_3d = Viewport.MSAA_2X if high else Viewport.MSAA_DISABLED
