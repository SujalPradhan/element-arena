extends SceneTree

const Metrics=preload("res://tests/character_metrics.gd")
const SEGMENTS:=[
	[0,"idle"],[90,"run forward"],[165,"stop"],[225,"strafe right"],[290,"strafe left"],[355,"run backward"],
	[430,"diagonal forward-left"],[480,"stop"],[540,"turn in place"],[620,"standing palm casts"],[780,"run while casting"],
	[870,"guard"],[930,"guard sidestep"],[1000,"heavy and skill"],[1080,"dash"],[1140,"hit and recovery"],[1220,"jump"],[1300,"settle"]
]
const STILLS:={60:"idle",130:"run forward",260:"strafe right",400:"run backward",660:"palm cast",900:"guard",1160:"hit"}
const FRAMES:=1360

var frames_directory: String=""
var metrics_path: String=""
var stills_directory: String=""
var freeze_legs: bool=false
var disable_planter: bool=false
var element: String=""

func _initialize() -> void:
	_run.call_deferred()

func _segment(frame: int) -> String:
	var label: String=SEGMENTS[0][1]
	for item in SEGMENTS:
		if frame>=item[0]: label=item[1]
	return label

func _drive(game: Node3D, frame: int) -> void:
	game.primary=false
	game.guard=false
	game.touch.movement=Vector2.ZERO
	match _segment(frame):
		"run forward": game.touch.movement=Vector2(0,-1)
		"strafe right": game.touch.movement=Vector2(1,0)
		"strafe left": game.touch.movement=Vector2(-1,0)
		"run backward": game.touch.movement=Vector2(0,1)
		"diagonal forward-left": game.touch.movement=Vector2(-0.7071,-0.7071)
		"turn in place": game.yaw+=PI/80
		"run while casting":
			game.touch.movement=Vector2(0,-1)
			game.primary=true
		"guard": game.guard=true
		"guard sidestep":
			game.guard=true
			game.touch.movement=Vector2(1,0) if frame<965 else Vector2(-1,0)
	if frame in [640,690,740]: game._action("primary")
	if frame==1005: game._action("heavy")
	if frame==1045: game._action("skill")
	if frame==1090: game._action("dash")
	if frame==1150: game.actors.explorer.react_hit()
	if frame==1230: game._action("jump")

func _shot(path: String) -> void:
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(path)

func _stills(game: Node3D, actor: Node3D, metrics: RefCounted, label: String) -> void:
	paused=true
	var saved: Transform3D=game.camera.global_transform
	var fov: float=game.camera.fov
	var name: String=stills_directory+"/"+label.replace(" ","-")
	var facing: float=actor.rotation.y
	for view in [["front",facing+0.45],["side",facing+PI*0.5],["back",facing+PI*0.85]]:
		game.camera.fov=32
		game.camera.position=actor.position+Vector3(sin(view[1]),0,cos(view[1]))*3.3+Vector3(0,0.95,0)
		game.camera.look_at(actor.position+Vector3(0,0.92,0))
		await _shot(name+"-"+view[0]+".png")
	var hands: Vector3=(metrics.bone_world("LeftHand")+metrics.bone_world("RightHand"))*0.5
	game.camera.fov=30
	game.camera.position=hands+Vector3(sin(facing+0.35),0.25,cos(facing+0.35))*1.15
	game.camera.look_at(hands)
	await _shot(name+"-hands.png")
	var feet: Vector3=(metrics.bone_world("LeftFoot")+metrics.bone_world("RightFoot"))*0.5
	game.camera.position=feet+Vector3(sin(facing+1.1),0.35,cos(facing+1.1))*1.5
	game.camera.look_at(feet+Vector3(0,0.15,0))
	await _shot(name+"-feet.png")
	game.camera.global_transform=saved
	game.camera.fov=fov
	paused=false

func _run() -> void:
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--frames="): frames_directory=argument.trim_prefix("--frames=")
		if argument.begins_with("--metrics="): metrics_path=argument.trim_prefix("--metrics=")
		if argument.begins_with("--stills="): stills_directory=argument.trim_prefix("--stills=")
		if argument=="--freeze-legs": freeze_legs=true
		if argument=="--disable-planter": disable_planter=true
		if argument.begins_with("--element="): element=argument.trim_prefix("--element=")
	for directory in [frames_directory,stills_directory]:
		if not directory.is_empty(): DirAccess.make_dir_recursive_absolute(directory)
	root.size=Vector2i(1280,720)
	var game: Node3D=load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	if not element.is_empty(): game.selected=element
	game.start_explore()
	game.hud.hide()
	game.touch.visible=false
	for frame in 30: await process_frame
	game.set_process(false)
	var actor: Node3D=game.actors.explorer
	var metrics: RefCounted=Metrics.new(actor)
	var camera_focus: Vector3=actor.position
	var camera_yaw: float=game.yaw+deg_to_rad(62)
	for frame in FRAMES:
		_drive(game,frame)
		if freeze_legs: actor.leg_animator.active=false
		if disable_planter and actor.get("planter"): actor.planter.active=false
		game._process(1.0/60)
		camera_focus=camera_focus.lerp(actor.position,0.2)
		game.camera.fov=36
		game.camera.position=camera_focus+Vector3(sin(camera_yaw),0,cos(camera_yaw))*4.1+Vector3(0,1.05,0)
		game.camera.look_at(camera_focus+Vector3(0,0.86,0))
		if frames_directory.is_empty() and stills_directory.is_empty():
			await process_frame
		else:
			await RenderingServer.frame_post_draw
			if not frames_directory.is_empty(): root.get_texture().get_image().save_jpg(frames_directory+"/frame%04d.jpg"%frame,0.94)
		if STILLS.has(frame) and not stills_directory.is_empty(): await _stills(game,actor,metrics,STILLS[frame])
		metrics.sample(frame,_segment(frame))
	metrics.save(metrics_path,SEGMENTS)
	game.queue_free()
	for frame in 5: await process_frame
	quit()
