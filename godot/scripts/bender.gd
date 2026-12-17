extends Node3D

const COLORS := {"air":Color("9ee8d5"),"water":Color("53c6ee"),"earth":Color("c0b57c"),"fire":Color("f28d60")}
var element: String = "air"
var animator: AnimationPlayer
var model: Node3D
var destination := Vector3.ZERO
var current_clip: String = ""
var initialized: bool = false
var data: Dictionary = {}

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
			var mat := StandardMaterial3D.new()
			var key: String = original.resource_name if original else "cloth"
			mat.albedo_color = COLORS.get(element,Color.WHITE).darkened(0.48)
			mat.roughness=0.8
			if key == "armor" or key == "cloth":
				mat.albedo_color=COLORS.get(element,Color.WHITE).darkened(0.35)
			if key == "mask":
				mat.albedo_color=Color("d4d5bd")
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
	elif float(snapshot.get("attack",0))>0.1:
		play("cast")
	elif float(snapshot.get("y",0))>0.15:
		play("jump")
	elif Vector2(position.x-destination.x,position.z-destination.z).length()>0.025:
		play("run")
	else:
		play("idle")

func _process(delta: float) -> void:
	position=position.lerp(destination,1-exp(-delta*18))
	rotation.z=lerp(rotation.z,0.0 if data.get("alive",true) else PI/2,1-exp(-delta*6))
