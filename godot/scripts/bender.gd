extends Node3D

const FIGHTER="res://assets/fighter.glb"
const FootPlanter=preload("res://scripts/foot_planter.gd")
const COLORS := {"air":Color("9ee8d5"),"water":Color("53c6ee"),"earth":Color("c0b57c"),"fire":Color("f28d60")}
const SASH_GLOW := {"fire":[Color("ff5a1a"),0.12],"water":[Color("3fd0e0"),0.08]}
var element: String = "air"
var animator: AnimationPlayer
var model: Node3D
var destination := Vector3.ZERO
var destination_yaw: float=0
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
var motion_direction:=Vector2(0,1)
var action_time: float=0
var planter: SkeletonModifier3D

func _ready() -> void:
	var element_model: String="res://assets/fighter-%s.glb"%element
	var styled: bool=ResourceLoader.exists(element_model)
	model=load(element_model if styled else FIGHTER).instantiate()
	add_child(model)
	animator=_find_type(model,"AnimationPlayer") as AnimationPlayer
	_style_model(model,styled)
	guard_visual=MeshInstance3D.new()
	var guard_mesh:=TorusMesh.new()
	guard_mesh.inner_radius=0.67
	guard_mesh.outer_radius=0.7
	guard_mesh.rings=40
	guard_mesh.ring_segments=6
	guard_visual.mesh=guard_mesh
	var guard_material:=StandardMaterial3D.new()
	guard_material.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	guard_material.albedo_color=Color(COLORS[element],0.28)
	guard_material.emission_enabled=true
	guard_material.emission=COLORS[element]
	guard_material.emission_energy_multiplier=0.2
	guard_visual.material_override=guard_material
	guard_visual.rotation.x=PI/2
	guard_visual.position=Vector3(0,1,1.1)
	guard_visual.visible=false
	add_child(guard_visual)
	if animator:
		for animation_name in animator.get_animation_list():
			var animation := animator.get_animation(animation_name)
			if animation_name.ends_with("idle") or animation_name.ends_with("run") or animation_name.ends_with("guard") or animation_name in ["walk_back","strafe_left","strafe_right"]:
				animation.loop_mode=Animation.LOOP_LINEAR
		_build_leg_layer()
		play("idle")
	var skeleton: Skeleton3D=_find_type(model,"Skeleton3D") as Skeleton3D
	if skeleton:
		planter=FootPlanter.new()
		planter.actor=self
		skeleton.add_child(planter)

func _find_type(root: Node, type_name: String) -> Node:
	if root.is_class(type_name):
		return root
	for child in root.get_children():
		var found := _find_type(child,type_name)
		if found:
			return found
	return null

func _style_model(node: Node, styled: bool) -> void:
	if node is MeshInstance3D:
		for i in node.mesh.get_surface_count():
			var source: StandardMaterial3D=node.get_active_material(i)
			if not source: continue
			var material: StandardMaterial3D=source.duplicate()
			var key: String=source.resource_name.to_lower().replace("_"," ")
			material.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
			if "tunic" in key and not styled:
				material.albedo_color={"air":Color("b9c4b9"),"water":Color("889fb4"),"earth":Color("aaa17e"),"fire":Color("b78b76")}[element]
			if "sash" in key and not styled: material.albedo_color=COLORS[element].darkened(0.25)
			if "sash" in key and styled and SASH_GLOW.has(element):
				material.emission_enabled=true
				material.emission=SASH_GLOW[element][0]
				material.emission_energy_multiplier=SASH_GLOW[element][1]
			if "tunic" in key or "trousers" in key or "wrap" in key or "sash" in key:
				material.normal_scale=0.12
				material.roughness=0.91
				material.metallic_specular=0.22
			if "skin" in key:
				material.roughness=0.65
				material.metallic_specular=0.3
			if "hair" in key:
				material.roughness=0.85
				material.metallic_specular=0.2
			if material.transparency==BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR:
				material.alpha_antialiasing_mode=BaseMaterial3D.ALPHA_ANTIALIASING_ALPHA_TO_COVERAGE
			node.set_surface_override_material(i,material)
	for child in node.get_children(): _style_model(child,styled)

func _is_leg_track(animation: Animation, index: int) -> bool:
	var path: String=str(animation.track_get_path(index))
	for bone in ["LeftUpLeg","RightUpLeg","LeftLeg","RightLeg","LeftFoot","RightFoot","LeftToeBase","RightToeBase"]:
		if path.ends_with(":"+bone): return true
	return path.ends_with(":Hips") and animation.track_get_type(index)==Animation.TYPE_POSITION_3D

func uses_full_body_motion() -> bool:
	return current_clip in ["dodge","hit","jump","defeat"] or (element=="air" and current_clip in ["cast","cast_alternate","cast_left","ultimate"]) or (element=="earth" and current_clip=="ultimate")

func _build_leg_layer() -> void:
	var owned: AnimationLibrary=animator.get_animation_library("").duplicate(true)
	for clip in ["idle","guard","run","walk_back","strafe_left","strafe_right","cast","cast_alternate","cast_left","ultimate"]:
		if owned.has_animation(element+"_"+clip):
			if owned.has_animation(clip): owned.remove_animation(clip)
			owned.add_animation(clip,owned.get_animation(element+"_"+clip).duplicate(true))
	for name in owned.get_animation_list():
		for prefix in ["air_","water_","earth_","fire_"]:
			if name.begins_with(prefix): owned.remove_animation(name)
	animator.remove_animation_library("")
	animator.add_animation_library("",owned)
	leg_animator=AnimationPlayer.new()
	animator.get_parent().add_child(leg_animator)
	leg_animator.root_node=animator.root_node
	var library:=AnimationLibrary.new()
	for clip in ["idle","run","walk_back","strafe_left","strafe_right","guard"]:
		var lower: Animation=animator.get_animation(clip).duplicate(true)
		for index in range(lower.get_track_count()-1,-1,-1):
			if not _is_leg_track(lower,index): lower.remove_track(index)
		lower.loop_mode=Animation.LOOP_LINEAR
		library.add_animation(clip,lower)
	leg_animator.add_animation_library("",library)
	for clip in ["idle","run","walk_back","strafe_left","strafe_right","guard","cast","cast_left","cast_alternate","ultimate"]:
		if (element=="air" and clip in ["cast","cast_alternate","cast_left","ultimate"]) or (element=="earth" and clip=="ultimate"): continue
		var upper: Animation=animator.get_animation(clip).duplicate(true)
		for index in range(upper.get_track_count()-1,-1,-1):
			if _is_leg_track(upper,index): upper.remove_track(index)
		animator.get_animation_library("").remove_animation(clip)
		animator.get_animation_library("").add_animation(clip,upper)

func _update_legs() -> void:
	if not leg_animator: return
	if uses_full_body_motion():
		leg_animator.stop(true)
		leg_clip=""
		return
	var desired: String="guard" if data.get("blocking",false) else "idle"
	if motion_speed>0.35:
		if absf(motion_direction.x)>absf(motion_direction.y)*1.25:
			desired="strafe_left" if motion_direction.x>0 else "strafe_right"
		elif motion_direction.y<-0.25: desired="walk_back"
		else: desired="run"
	if desired!=leg_clip:
		var phase: float=0
		if leg_clip in ["run","walk_back","strafe_left","strafe_right"]:
			phase=leg_animator.current_animation_position/leg_animator.current_animation_length
		leg_animator.play(desired,0.18)
		if desired in ["run","walk_back","strafe_left","strafe_right"]:
			leg_animator.seek(phase*leg_animator.get_animation(desired).length)
		leg_clip=desired
	var gait_speed: float=3.6 if desired=="run" else 1.45
	leg_animator.speed_scale=clampf(motion_speed/gait_speed,0.55,1.85) if motion_speed>0.35 else 1.0

func _choose_cast(action: String) -> String:
	if action=="ultimate": return "ultimate"
	if action in ["skill","heavy"]: return "cast_left"
	if action!="primary": return "cast"
	alternate_cast=not alternate_cast
	return "cast" if alternate_cast else "cast_alternate"

func play(clip: String) -> void:
	if not animator or clip == current_clip:
		return
	for animation_name in animator.get_animation_list():
		if animation_name == clip or animation_name.ends_with("/"+clip):
			var blend: float=0.1 if clip in ["cast","cast_left","cast_alternate","dodge","hit"] else 0.16
			animator.speed_scale=1
			animator.play(animation_name,blend)
			current_clip=clip
			return

func update_player(snapshot: Dictionary) -> void:
	data = snapshot
	destination=Vector3(snapshot.x,snapshot.get("y",0),snapshot.z)
	if not initialized or position.distance_to(destination)>5:
		position=destination
		rotation.y=float(snapshot.aim)
		initialized=true
	destination_yaw=float(snapshot.aim)
	if not snapshot.get("alive",true):
		anticipation_time=0
		action_time=0
		animator.speed_scale=1
		play("defeat")
	elif hit_time>0:
		play("hit")
	elif dodge_time>0:
		play("dodge")
	elif anticipation_time>0 or action_time>0:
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
	action_time=0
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
			action_time=(animator.get_animation(action_clip).length-animator.current_animation_position)/1.25
			animator.speed_scale=1.25

func _process(delta: float) -> void:
	if anticipation_time>0:
		anticipation_time=maxf(0,anticipation_time-delta)
		animator.speed_scale=clampf((0.08-animator.current_animation_position)*40,0,1)
		if anticipation_time==0:
			animator.speed_scale=1
			play("idle")
	action_time=maxf(0,action_time-delta)
	if action_time==0 and anticipation_time==0: animator.speed_scale=1
	hit_time=maxf(0,hit_time-delta)
	dodge_time=maxf(0,dodge_time-delta)
	var before:=position
	position=position.lerp(destination,1-exp(-delta*18))
	var velocity: Vector3=(position-before)/maxf(delta,0.0001)
	if not is_local: rotation.y=lerp_angle(rotation.y,destination_yaw,1-exp(-delta*18))
	var local_velocity: Vector3=velocity.rotated(Vector3.UP,-rotation.y)
	if Vector2(local_velocity.x,local_velocity.z).length()>0.15:
		motion_direction=motion_direction.lerp(Vector2(local_velocity.x,local_velocity.z).normalized(),1-exp(-delta*14))
	motion_speed=lerpf(motion_speed,Vector2(velocity.x,velocity.z).length(),1-exp(-delta*12))
	_update_legs()
	if planter and planter.moving and current_clip=="run" and animator.current_animation=="run":
		animator.seek(planter.phase*animator.current_animation_length,true)
	rotation.z=0
