extends SceneTree

const Metrics=preload("res://tests/character_metrics.gd")
const POSES:=[["idle",0.0],["guard",0.0],["cast",0.2],["cast_alternate",0.2],["cast_left",0.27],["hit",0.08],["run",0.2]]

func _initialize() -> void:
	_run.call_deferred()

func _shot(path: String) -> void:
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(path)

func _run() -> void:
	var directory: String="user://character-poses"
	var element: String=""
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--out="): directory=argument.trim_prefix("--out=")
		if argument.begins_with("--element="): element=argument.trim_prefix("--element=")
	DirAccess.make_dir_recursive_absolute(directory)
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
	var facing: float=actor.rotation.y
	for pose in POSES:
		actor.current_clip=""
		actor.play(pose[0])
		actor.animator.play(pose[0],0)
		actor.animator.seek(pose[1],true)
		actor.animator.pause()
		for frame in 12: await process_frame
		var label: String=directory+"/"+pose[0]
		for view in [["front",facing+0.35,3.0,0.95,0.95,30],["side",facing+PI*0.5,3.0,0.95,0.95,30]]:
			game.camera.fov=view[5]
			game.camera.position=actor.position+Vector3(sin(view[1]),0,cos(view[1]))*view[2]+Vector3(0,view[3],0)
			game.camera.look_at(actor.position+Vector3(0,view[4],0))
			await _shot(label+"-"+view[0]+".png")
		var hands: Vector3=(metrics.bone_world("LeftHand")+metrics.bone_world("RightHand"))*0.5
		game.camera.fov=28
		game.camera.position=hands+Vector3(sin(facing+0.3),0.12,cos(facing+0.3))*1.0
		game.camera.look_at(hands)
		await _shot(label+"-hands.png")
	game.queue_free()
	for frame in 5: await process_frame
	quit()
