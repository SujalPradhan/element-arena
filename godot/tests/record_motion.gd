extends SceneTree

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	var frames_directory: String=""
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--frames="): frames_directory=argument.trim_prefix("--frames=")
	if not frames_directory.is_empty(): DirAccess.make_dir_recursive_absolute(frames_directory)
	root.size=Vector2i(1280,720)
	var game: Node3D=load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	game.start_explore()
	game.touch.set_meta("force",true)
	game.set_process(false)
	for frame in 900:
		game._process(1.0/60)
		if frame<360:
			if frame in [70,150,230]: game._action("primary")
			game.guard=frame>=280
			var player: Vector3=game.actors.explorer.position
			game.camera.position=player+Vector3(0.6,1.52,-2.6)
			game.camera.look_at(player+Vector3(0,1.15,0))
		else:
			game.guard=false
			game.touch.movement=Vector2(0.16,-0.4) if frame%180<110 else Vector2.ZERO
			game.primary=frame%180<110
			if frame in [360,540,720]:
				game.practice.respawn()
				game._select_element([3,1,2][(frame-360)/180])
				game._action("skill")
			if frame%180==30: game._action("heavy")
			if frame%90==60: game._action("primary")
		if frames_directory.is_empty():
			await process_frame
		else:
			RenderingServer.force_draw()
			root.get_texture().get_image().save_jpg(frames_directory+"/frame%04d.jpg"%frame,0.94)
			await process_frame
	game.queue_free()
	for i in 5: await process_frame
	quit()
