extends SceneTree

const Bender=preload("res://scripts/bender.gd")
const ELEMENTS:=["fire","air","water","earth"]

func _initialize() -> void:
	_run.call_deferred()

func _shot(path: String) -> void:
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(path)

func _run() -> void:
	var directory: String="user://element-lineup"
	var clip: String="idle"
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--out="): directory=argument.trim_prefix("--out=")
		if argument.begins_with("--clip="): clip=argument.trim_prefix("--clip=")
	DirAccess.make_dir_recursive_absolute(directory)
	root.size=Vector2i(1600,720)
	var game: Node3D=load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	game.start_explore()
	game.hud.hide()
	game.touch.visible=false
	for frame in 30: await process_frame
	game.set_process(false)
	game.camera.set_process(false)
	game.camera.set_physics_process(false)
	var explorer: Node3D=game.actors.explorer
	explorer.visible=false
	var center: Vector3=explorer.position
	var actors: Array=[]
	for index in ELEMENTS.size():
		var actor: Node3D=Bender.new()
		actor.element=ELEMENTS[index]
		game.add_child(actor)
		var spot: Vector3=center+Vector3((index-1.5)*1.15,0,0)
		actor.update_player({"id":"lineup%d"%index,"element":ELEMENTS[index],"x":spot.x,"y":0.0,"z":spot.z,"aim":0.0,"alive":true,"attack":0.0,"blocking":false})
		actors.append(actor)
	for frame in 20: await process_frame
	for actor in actors:
		actor.play(clip)
		actor.animator.seek(0.25,true)
		actor.animator.pause()
		if actor.leg_animator:
			actor.leg_animator.play(clip if actor.leg_animator.has_animation(clip) else "idle",0)
			actor.leg_animator.seek(0.25,true)
			actor.leg_animator.pause()
	for frame in 15: await process_frame
	game.camera.fov=34
	game.camera.position=center+Vector3(0,1.05,7.2)
	game.camera.look_at(center+Vector3(0,0.9,0))
	await _shot(directory+"/lineup-"+clip+".png")
	root.size=Vector2i(720,900)
	for frame in 3: await process_frame
	for index in actors.size():
		var actor: Node3D=actors[index]
		game.camera.fov=24
		game.camera.position=actor.position+Vector3(0.35,1.45,2.4)
		game.camera.look_at(actor.position+Vector3(0,1.3,0))
		await _shot(directory+"/portrait-"+ELEMENTS[index]+".png")
	game.queue_free()
	for frame in 5: await process_frame
	quit()
