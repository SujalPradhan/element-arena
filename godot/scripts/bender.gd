extends Node3D

const COLORS := {"air":Color("9ee8d5"),"water":Color("53c6ee"),"earth":Color("c0b57c"),"fire":Color("f28d60")}
const CLOTH := {"air":Color("315353"),"water":Color("244e70"),"earth":Color("4d5837"),"fire":Color("7d3235")}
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
var anticipation_time: float=0
var anticipated_action: String=""
var is_local: bool=false
var leg_animator: AnimationPlayer
var leg_clip: String=""
var alternate_cast: bool=false
var motion_speed: float=0
var garment: Node3D
var garment_sway:=Vector2.ZERO

func _ready() -> void:
	model = load("res://assets/bender-combat.glb").instantiate()
	model.rotation.y = -PI/2
	model.scale = Vector3.ONE*1.2
	add_child(model)
	animator = _find_type(model,"AnimationPlayer") as AnimationPlayer
	var skeleton := _find_type(model,"Skeleton3D") as Skeleton3D
	var costume: Node3D = load("res://assets/native-outfit.glb").instantiate()
	if skeleton:
		var anatomy: Node3D=load("res://assets/native-anatomy.glb").instantiate()
		for part in ["face","eyes","iris","hair","bun"]:
			_attach(anatomy,skeleton,part,"head")
		for side in ["L","R"]:
			_attach(anatomy,skeleton,"hand_"+side,"forearm_"+side)
		anatomy.free()
		for part in ["collar","tunic"]:
			_attach(costume,skeleton,part,"chest")
		for part in ["belt","tabard"]:
			_attach(costume,skeleton,part,"pelvis")
		for side in ["L","R"]:
			_attach(costume,skeleton,"shoulder","upper_arm_"+side)
			for part in ["bracer"]:
				_attach(costume,skeleton,part,"forearm_"+side)
			_attach(costume,skeleton,"boot","foot_"+side)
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
			if animation_name.ends_with("idle") or animation_name.ends_with("run") or animation_name.ends_with("guard"):
				animation.loop_mode=Animation.LOOP_LINEAR
		_build_leg_layer()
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
	if str(root.name).to_lower() == part.to_lower():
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
	var duplicate: Node3D=original.duplicate()
	attachment.add_child(duplicate)
	if part=="tabard": garment=duplicate

func _recolor(node: Node) -> void:
	if str(node.name).contains("cloth_mantle"):
		node.visible=false
	if node is MeshInstance3D:
		for i in node.mesh.get_surface_count():
			var original: Material = node.get_active_material(i)
			var key: String = original.resource_name if original else "cloth"
			if key in ["skin","eye_white","iris","hair","lips","wrap","trim","sash"]:
				var natural: StandardMaterial3D=original.duplicate()
				if key=="skin":
					var skin:=ShaderMaterial.new()
					skin.shader=load("res://shaders/skin.gdshader")
					skin.set_shader_parameter("tint",Color("b78767"))
					node.set_surface_override_material(i,skin)
					continue
				if key=="sash": natural.albedo_color=COLORS[element].darkened(0.4)
				if key in ["wrap","trim"]: natural.albedo_color=Color("c4b797")
				node.set_surface_override_material(i,natural)
				continue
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
			if key=="leather":
				mat.albedo_color=Color("241d18")
				mat.roughness=0.82
				mat.metallic_specular=0.25
			if key == "eye_glow":
				mat.albedo_color=COLORS[element]
				mat.emission_enabled=true
				mat.emission=COLORS[element]
				mat.emission_energy_multiplier=2
			mat.cull_mode=BaseMaterial3D.CULL_DISABLED if str(node.name).contains("mantle") else BaseMaterial3D.CULL_BACK
			node.set_surface_override_material(i,mat)
	for child in node.get_children():
		_recolor(child)

func _is_leg_track(animation: Animation, index: int) -> bool:
	var path: String=str(animation.track_get_path(index))
	for bone in ["thigh_L","thigh_R","shin_L","shin_R","foot_L","foot_R"]:
		if path.ends_with(":"+bone): return true
	return false

func _build_leg_layer() -> void:
	var owned: AnimationLibrary=animator.get_animation_library("").duplicate(true)
	animator.remove_animation_library("")
	animator.add_animation_library("",owned)
	leg_animator=AnimationPlayer.new()
	animator.get_parent().add_child(leg_animator)
	leg_animator.root_node=animator.root_node
	var library:=AnimationLibrary.new()
	for clip in ["idle","run","guard"]:
		var lower: Animation=animator.get_animation(clip).duplicate(true)
		for index in range(lower.get_track_count()-1,-1,-1):
			if not _is_leg_track(lower,index): lower.remove_track(index)
		lower.loop_mode=Animation.LOOP_LINEAR
		library.add_animation(clip,lower)
	leg_animator.add_animation_library("",library)
	for clip in ["idle","run","guard","cast","cast_left","cast_alternate"]:
		var upper: Animation=animator.get_animation(clip).duplicate(true)
		for index in range(upper.get_track_count()-1,-1,-1):
			if _is_leg_track(upper,index): upper.remove_track(index)
		animator.get_animation_library("").remove_animation(clip)
		animator.get_animation_library("").add_animation(clip,upper)

func _update_legs() -> void:
	if not leg_animator: return
	if current_clip in ["dodge","hit","jump","defeat"]:
		leg_animator.stop(true)
		leg_clip=""
		return
	var desired: String="run" if motion_speed>0.35 else ("guard" if data.get("blocking",false) else "idle")
	if desired!=leg_clip:
		leg_animator.play(desired,0.12)
		leg_clip=desired
	leg_animator.speed_scale=clampf(motion_speed/4.0,0.7,1.8) if desired=="run" else 1.0

func _choose_cast(action: String) -> String:
	if action in ["skill","heavy","ultimate"]: return "cast_left"
	if action!="primary": return "cast"
	alternate_cast=not alternate_cast
	return "cast" if alternate_cast else "cast_alternate"

func play(clip: String) -> void:
	if not animator or clip == current_clip:
		return
	for animation_name in animator.get_animation_list():
		if animation_name == clip or animation_name.ends_with("/"+clip):
			var blend: float=0.065 if clip in ["cast","cast_left","cast_alternate","dodge","hit"] else 0.14
			animator.speed_scale=1
			animator.play(animation_name,blend)
			current_clip=clip
			return

func update_player(snapshot: Dictionary) -> void:
	data = snapshot
	destination=Vector3(snapshot.x,snapshot.get("y",0),snapshot.z)
	if not initialized or position.distance_to(destination)>5:
		position=destination
		initialized=true
	if not is_local: rotation.y=lerp_angle(rotation.y,float(snapshot.aim),0.4)
	if not snapshot.get("alive",true):
		anticipation_time=0
		animator.speed_scale=1
		play("defeat")
	elif hit_time>0:
		play("hit")
	elif dodge_time>0:
		play("dodge")
	elif anticipation_time>0:
		pass
	elif float(snapshot.get("attack",0))>0.1:
		play(action_clip)
	elif snapshot.get("blocking",false):
		play("guard")
	elif float(snapshot.get("y",0))>0.15:
		play("jump")
	elif Vector2(position.x-destination.x,position.z-destination.z).length()>0.025:
		play("run")
	else:
		play("idle")
	guard_visual.visible=snapshot.get("blocking",false) and snapshot.get("alive",true)

func react_hit() -> void:
	anticipation_time=0
	hit_time=0.32
	play("hit")

func anticipate(action: String) -> void:
	if action not in ["primary","heavy","skill","ultimate","dash"]: return
	anticipated_action=action
	anticipation_time=0.7
	action_clip=_choose_cast(action)
	current_clip=""
	play("dodge" if action=="dash" else action_clip)

func react_action(action: String) -> void:
	var anticipated: bool=anticipation_time>0 and action==anticipated_action
	anticipation_time=0
	animator.speed_scale=1
	if action=="dash":
		dodge_time=0.4
		play("dodge")
	else:
		if not anticipated: action_clip=_choose_cast(action)
		if action in ["primary","heavy","skill","ultimate"]:
			if not anticipated:
				current_clip=""
				play(action_clip)
			animator.seek(0.24 if action_clip=="cast_left" else 0.17,true)

func _process(delta: float) -> void:
	if anticipation_time>0:
		anticipation_time=maxf(0,anticipation_time-delta)
		if animator.current_animation_position>0.08:
			animator.seek(0.08,true)
			animator.speed_scale=0
		if anticipation_time==0:
			animator.speed_scale=1
			play("idle")
	hit_time=maxf(0,hit_time-delta)
	dodge_time=maxf(0,dodge_time-delta)
	var before:=position
	position=position.lerp(destination,1-exp(-delta*18))
	var velocity: Vector3=(position-before)/maxf(delta,0.0001)
	motion_speed=lerpf(motion_speed,Vector2(velocity.x,velocity.z).length(),1-exp(-delta*12))
	_update_legs()
	if garment:
		var local_velocity: Vector3=velocity.rotated(Vector3.UP,-rotation.y)
		var sway:=Vector2(clampf(local_velocity.z*0.025,-0.16,0.16),clampf(local_velocity.x*0.018,-0.12,0.12))
		garment_sway=garment_sway.lerp(sway,1-exp(-delta*7))
		garment.rotation=Vector3(garment_sway.y,0,garment_sway.x)
	rotation.z=lerp(rotation.z,0.0 if data.get("alive",true) else PI/2,1-exp(-delta*6))
