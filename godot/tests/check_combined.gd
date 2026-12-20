extends SceneTree

var checks: Dictionary={}
var failures: Array[String]=[]

func require(condition: bool, label: String) -> void:
	checks[label]=condition
	if not condition: failures.append(label)

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	root.size=Vector2i(1280,720)
	var game: Node3D=load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	game.sound.set_enabled(false)
	game.start_explore()
	game.set_process(false)
	for angle in [0.0,PI/2,PI,-PI/2]:
		game.yaw=angle
		game.touch.movement=Vector2.ZERO
		game.camera_initialized=false
		game._process(1.0/60)
		var origin:=Vector3(game.practice.player.x,1,game.practice.player.z)
		var center: Vector2=game.camera.unproject_position(origin)
		for sign in [-1,1]:
			game.touch.movement=Vector2(sign,0)
			var move: Vector2=game._movement()
			var point: Vector2=game.camera.unproject_position(origin+Vector3(move.x,0,move.y)*0.2)
			require((point.x-center.x)*sign>0,"touch horizontal direction agrees with camera %s %s"%[angle,sign])
			game.touch.movement=Vector2.ZERO
			var key:=InputEventKey.new()
			key.physical_keycode=KEY_D if sign>0 else KEY_A
			key.keycode=key.physical_keycode
			key.pressed=true
			Input.parse_input_event(key)
			Input.flush_buffered_events()
			await process_frame
			move=game._movement()
			point=game.camera.unproject_position(origin+Vector3(move.x,0,move.y)*0.2)
			require((point.x-center.x)*sign>0,"keyboard horizontal direction agrees with camera %s %s"%[angle,sign])
			var released: InputEventKey=key.duplicate()
			released.pressed=false
			Input.parse_input_event(released)
			Input.flush_buffered_events()
			await process_frame
		for sign in [-1,1]:
			game.touch.movement=Vector2(0,-sign)
			var move: Vector2=game._movement()
			var point: Vector2=game.camera.unproject_position(origin+Vector3(move.x,0,move.y)*0.2)
			require((center.y-point.y)*sign>0,"touch forward direction agrees with camera %s %s"%[angle,sign])
			game.touch.movement=Vector2.ZERO
			var key:=InputEventKey.new()
			key.physical_keycode=KEY_W if sign>0 else KEY_S
			key.keycode=key.physical_keycode
			key.pressed=true
			Input.parse_input_event(key)
			Input.flush_buffered_events()
			await process_frame
			move=game._movement()
			point=game.camera.unproject_position(origin+Vector3(move.x,0,move.y)*0.2)
			require((center.y-point.y)*sign>0,"keyboard forward direction agrees with camera %s %s"%[angle,sign])
			var released: InputEventKey=key.duplicate()
			released.pressed=false
			Input.parse_input_event(released)
			Input.flush_buffered_events()
			await process_frame
		var old_move:=Vector3(cos(angle),0,-sin(angle))
		require(game.camera.unproject_position(origin+old_move*0.2).x<center.x,"projection check rejects the old mirrored right vector %s"%angle)
	var idle_hands: Array[Vector3]=[]
	for element in ["fire","water","air","earth"]:
		game.selected=element
		game.start_explore()
		game.set_process(false)
		for frame in 3: await process_frame
		var actor: Node3D=game.actors.explorer
		require(actor.model.scene_file_path=="res://assets/fighter-%s.glb"%element,element+" loads its distinct character model")
		actor.set_process(false)
		actor.planter.active=false
		actor.animator.play("idle",0)
		actor.animator.seek(0,true)
		actor.animator.advance(0)
		var skeleton: Skeleton3D=actor._find_type(actor.model,"Skeleton3D")
		idle_hands.append(skeleton.get_bone_global_pose(skeleton.find_bone("RightHand")).origin)
		actor.react_action("primary")
		actor._update_legs()
		require(actor.uses_full_body_motion()==(element=="air"),element+" uses the correct cast body ownership")
		if element=="air":
			actor.leg_animator.active=false
			var metrics: RefCounted=load("res://tests/character_metrics.gd").new(actor)
			actor.animator.play("cast",0)
			actor.animator.speed_scale=1
			var highest: float=0
			for frame in 18:
				await process_frame
				highest=maxf(highest,metrics.bone_world("RightFoot").y-skeleton.global_position.y)
			skeleton.skeleton_updated.disconnect(metrics._capture)
			metrics=null
			require(highest>0.45,"air cast visibly raises the kicking foot")
		actor.react_action("ultimate")
		require(actor.action_clip=="ultimate",element+" has a distinct ultimate animation")
		game.effects.gesture(actor,"primary")
		var gesture: Node3D=game.effects.gestures.back()
		require(str(skeleton.get_bone_name(int(gesture.get_meta("bone")))).ends_with("Foot" if element=="air" else "Hand"),element+" effect follows the casting limb")
	for i in idle_hands.size():
		for j in range(i+1,idle_hands.size()): require(idle_hands[i].distance_to(idle_hands[j])>0.035,"ready hand poses differ %d %d"%[i,j])
	var haptics: Array=[]
	game.feedback.haptic_requested.connect(func(duration: int, amplitude: float): haptics.append([duration,amplitude]))
	game.feedback.cast("ultimate")
	require(game.feedback.trauma==1 and haptics.size()==1 and haptics[0][0]<=100,"ultimate produces bounded motion and a short haptic request")
	for frame in 12:
		game.effects.gesture(game.actors.explorer,"skill")
	require(game.effects.gestures.size()<=8,"limb accents stay within their eight-trail budget")
	game.feedback.set_motion_enabled(false)
	game.feedback.cast("heavy")
	require(game.feedback.camera_offset()==Vector3.ZERO and haptics.size()==1,"motion setting suppresses camera impulses and haptics")
	game.feedback.set_motion_enabled(true)
	game.feedback.cast("skill")
	game.feedback._process(1)
	require(game.feedback.trauma==0 and game.feedback.camera_offset()==Vector3.ZERO,"camera impulse settles without accumulating drift")
	game.effects.clear()
	game.feedback.trauma=0
	var event: Dictionary={"id":9001,"type":"cast","owner":"explorer","element":"earth","action":"heavy"}
	game._handle_events([event])
	var count: int=game.effects.gestures.size()
	game.feedback.trauma=0
	game._handle_events([event])
	require(count>0 and game.effects.gestures.size()==count and game.feedback.trauma==0,"replayed confirmations do not repeat sensory feedback")
	game.effects.gesture(game.actors.explorer,"primary")
	game._select_element(3)
	game._process(1.0/60)
	for frame in 3: await process_frame
	require(game.effects.gestures.is_empty(),"element switching releases trails referencing the old skeleton")
	game._show_menu()
	require(game.feedback.trauma==0 and game._movement()==Vector2.ZERO,"menu stops camera impulse and movement")
	game.sound.set_enabled(false)
	game.queue_free()
	for frame in 3: await process_frame
	var report: Dictionary={"kind":"Headless engine tests with projected keyboard/touch movement, sampled style poses and simulated haptic requests. Not a physical-device test.","checks":checks,"failures":failures,"result":"passed" if failures.is_empty() else "failed"}
	var file:=FileAccess.open(ProjectSettings.globalize_path("res://../docs/evidence/godot-combined-checks.json"),FileAccess.WRITE)
	file.store_string(JSON.stringify(report,"  ")+"\n")
	print(JSON.stringify(report))
	quit(0 if failures.is_empty() else 1)
