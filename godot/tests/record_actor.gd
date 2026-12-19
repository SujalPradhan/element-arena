extends SceneTree

const Bender=preload("res://scripts/bender.gd")
const Metrics=preload("res://tests/character_metrics.gd")
const SEGMENTS:=[
	[0,"idle"],[60,"guard walk 2.1"],[180,"stop"],[240,"run 6.4"],[360,"lateral 7.3"],[480,"stop"],
	[540,"remote turn"],[600,"online casts while moving"],[720,"hit"],[780,"settle"]
]
const FRAMES:=840

var metrics_path: String=""
var selected_element: String="earth"
var freeze_legs: bool=false
var disable_planter: bool=false

func _initialize() -> void:
	_run.call_deferred()

func _segment(frame: int) -> String:
	var label: String=SEGMENTS[0][1]
	for item in SEGMENTS:
		if frame>=item[0]: label=item[1]
	return label

func _run() -> void:
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--element="): selected_element=argument.trim_prefix("--element=")
		if argument.begins_with("--metrics="): metrics_path=argument.trim_prefix("--metrics=")
		if argument=="--freeze-legs": freeze_legs=true
		if argument=="--disable-planter": disable_planter=true
	var scene:=Node3D.new()
	root.add_child(scene)
	var actor: Node3D=Bender.new()
	actor.element=selected_element
	scene.add_child(actor)
	var state: Dictionary={"id":"remote","element":selected_element,"x":0.0,"y":0.0,"z":0.0,"aim":0.0,"alive":true,"attack":0.0,"blocking":false}
	actor.update_player(state)
	for frame in 5: await process_frame
	var metrics: RefCounted=Metrics.new(actor)
	for frame in FRAMES:
		var dt: float=1.0/60
		var segment:=_segment(frame)
		var velocity:=Vector2.ZERO
		state.blocking=segment=="guard walk 2.1"
		match segment:
			"guard walk 2.1": velocity=Vector2(sin(state.aim),cos(state.aim))*2.1
			"run 6.4": velocity=Vector2(sin(state.aim),cos(state.aim))*6.4
			"lateral 7.3": velocity=Vector2(cos(state.aim),-sin(state.aim))*7.3
			"remote turn": state.aim=float(state.aim)+PI/60
			"online casts while moving": velocity=Vector2(sin(state.aim+2.4),cos(state.aim+2.4))*6.4
		state.x=float(state.x)+velocity.x*dt
		state.z=float(state.z)+velocity.y*dt
		state.attack=maxf(0,float(state.attack)-dt)
		if frame in [610,650,690]: actor.anticipate("primary")
		if frame in [616,656,696]:
			actor.react_action("primary")
			state.attack=0.45
		if frame==730: actor.react_hit()
		if freeze_legs: actor.leg_animator.active=false
		if disable_planter and actor.get("planter"): actor.planter.active=false
		if frame%2==0: actor.update_player(state.duplicate())
		await process_frame
		metrics.sample(frame,segment)
	metrics.save(metrics_path,SEGMENTS)
	quit()
