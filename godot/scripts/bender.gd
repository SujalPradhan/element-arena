extends Node3D

const COLORS := {"air":Color("9ee8d5"),"water":Color("53c6ee"),"earth":Color("c0b57c"),"fire":Color("f28d60")}
const CLOTH := {"air":Color("19373b"),"water":Color("102f49"),"earth":Color("303822"),"fire":Color("471d27")}
var element: String = "air"
var animator: AnimationPlayer
var model: Node3D
var destination := Vector3.ZERO
var current_clip: String = ""
var initialized: bool = false
var data: Dictionary = {}
var hit_time: float=0
var dodge_time: float=0
var action_clip: String="cast"
var guard_visual: MeshInstance3D

func _ready() -> void:
	model = load("res://assets/bender.glb").instantiate()
	model.rotation.y = -PI/2
	model.scale = Vector3.ONE*1.2
	add_child(model)
	animator = _find_type(model,"AnimationPlayer") as AnimationPlayer
	var skeleton := _find_type(model,"Skeleton3D") as Skeleton3D
	var costume: Node3D = load("res://assets/bender-costume.glb").instantiate()
	if skeleton:
		for part in ["hood","mask","eyes","crest"]:
			_attach(costume,skeleton,part,"head")
		for part in ["belt","buckle","tabard","tabard_trim"]:
			_attach(costume,skeleton,part,"pelvis")
		for side in ["L","R"]:
			for part in ["shoulder","shoulder_trim"]:
				_attach(costume,skeleton,part,"upper_arm_"+side)
			for part in ["bracer","bracer_rings"]:
				_attach(costume,skeleton,part,"forearm_"+side)
			for part in ["greave","greave_trim"]:
				_attach(costume,skeleton,part,"shin_"+side)
	costume.free()
	_recolor(model)
	guard_visual=MeshInstance3D.new()
	var guard_mesh:=TorusMesh.new()
	guard_mesh.inner_radius=0.67
	guard_mesh.outer_radius=0.7
	guard_mesh.rings=40
	guard_mesh.ring_segments=6
	guard_visual.mesh=guard_mesh
	var guard_material:=StandardMaterial3D.new()
	guard_material.albedo_color=COLORS[element]
	guard_material.emission_enabled=true
	guard_material.emission=COLORS[element]
	guard_material.emission_energy_multiplier=0.5
	guard_visual.material_override=guard_material
	guard_visual.rotation.x=PI/2
	guard_visual.position=Vector3(0,1,1.1)
	guard_visual.visible=false
	add_child(guard_visual)
	if animator:
		for animation_name in animator.get_animation_list():
			var animation := animator.get_animation(animation_name)
			if animation_name.ends_with("idle") or animation_name.ends_with("run"):
				animation.loop_mode=Animation.LOOP_LINEAR
		play("idle")

func _find_type(root: Node, type_name: String) -> Node:
	if root.is_class(type_name):
		return root
	for child in root.get_children():
		var found := _find_type(child,type_name)
		if found:
			return found
	return null

func _find_part(root: Node, part: String) -> Node:
	if str(root.name).to_lower() == part:
		return root
	for child in root.get_children():
		var found := _find_part(child,part)
		if found:
			return found
	return null

func _attach(costume: Node3D, skeleton: Skeleton3D, part: String, bone: String) -> void:
	var original := _find_part(costume,part)
	var bone_index: int = skeleton.find_bone(bone)
	if not original or bone_index < 0:
		push_error("Missing costume attachment: "+part+"/"+bone)
		return
	var attachment := BoneAttachment3D.new()
	attachment.bone_name=bone
	skeleton.add_child(attachment)
	attachment.add_child(original.duplicate())

func _recolor(node: Node) -> void:
	if node is MeshInstance3D:
		for i in node.mesh.get_surface_count():
			var original: Material = node.get_active_material(i)
			var key: String = original.resource_name if original else "cloth"
			if not key in ["armor","gold","ceramic","eye_glow","leather"]:
				var fabric:=ShaderMaterial.new()
				fabric.shader=load("res://shaders/cloth.gdshader")
				fabric.set_shader_parameter("tint",CLOTH[element])
				node.set_surface_override_material(i,fabric)
				continue
			var mat := StandardMaterial3D.new()
			mat.albedo_color=COLORS[element].darkened(0.62)
			mat.roughness=0.45
			if key=="armor": mat.metallic=0.65
			if key=="gold":
				mat.albedo_color=Color("b58c43")
				mat.metallic=0.82
				mat.roughness=0.3
			if key=="ceramic": mat.albedo_color=Color("c9ccba")
			if key=="leather": mat.albedo_color=Color("241d18")
			if key == "eye_glow":
				mat.albedo_color=COLORS[element]
				mat.emission_enabled=true
				mat.emission=COLORS[element]
				mat.emission_energy_multiplier=2
			mat.cull_mode=BaseMaterial3D.CULL_DISABLED if str(node.name).contains("mantle") else BaseMaterial3D.CULL_BACK
			node.set_surface_override_material(i,mat)
	for child in node.get_children():
		_recolor(child)

func play(clip: String) -> void:
	if not animator or clip == current_clip:
		return
	for animation_name in animator.get_animation_list():
		if animation_name == clip or animation_name.ends_with("/"+clip):
			animator.play(animation_name,0.16)
			current_clip=clip
			return

func update_player(snapshot: Dictionary) -> void:
	data = snapshot
	destination=Vector3(snapshot.x,snapshot.get("y",0),snapshot.z)
	if not initialized or position.distance_to(destination)>5:
		position=destination
		initialized=true
	rotation.y=lerp_angle(rotation.y,float(snapshot.aim),0.4)
	if not snapshot.get("alive",true):
		play("defeat")
	elif hit_time>0:
		play("hit")
	elif dodge_time>0:
		play("dodge")
	elif float(snapshot.get("attack",0))>0.1:
		play(action_clip)
	elif float(snapshot.get("y",0))>0.15:
		play("jump")
	elif Vector2(position.x-destination.x,position.z-destination.z).length()>0.025:
		play("run")
	else:
		play("idle")
	guard_visual.visible=snapshot.get("blocking",false) and snapshot.get("alive",true)

func react_hit() -> void:
	hit_time=0.32
	play("hit")

func react_action(action: String) -> void:
	if action=="dash":
		dodge_time=0.4
		play("dodge")
	else:
		action_clip="cast_left" if action in ["skill","heavy"] else "cast"
		if action in ["primary","heavy","skill","ultimate"]:
			current_clip=""
			play(action_clip)

func _process(delta: float) -> void:
	hit_time=maxf(0,hit_time-delta)
	dodge_time=maxf(0,dodge_time-delta)
	position=position.lerp(destination,1-exp(-delta*18))
	rotation.z=lerp(rotation.z,0.0 if data.get("alive",true) else PI/2,1-exp(-delta*6))
