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
	for frame in 50: await process_frame
	game.set_process(false)
	for frame in 1440:
		if frame==300: game.camera_initialized=false
		game.primary=false
		game.guard=false
		game.touch.movement=Vector2.ZERO
		if frame<300:
			if frame in [40,100,160,220]: game._action("primary")
			game.guard=frame>=260
		elif frame<570:
			game.touch.movement=Vector2(0.38,0) if frame<390 else (Vector2(-0.38,0) if frame<480 else Vector2(0,0.38))
			game.primary=true
		elif frame<630:
			game.touch.movement=Vector2(0,-0.3)
			if frame==590: game._action("jump")
		elif frame<1200:
			if frame in [630,810,990]:
				game._select_element([3,1,2][(frame-630)/180])
				game._action("skill")
			if (frame-630)%180==50: game._action("heavy")
			game.primary=(frame-630)%180<130
			game.touch.movement=Vector2(0,-0.22) if (frame-630)%180<100 else Vector2.ZERO
			if frame==1170: game._action("dash")
		else:
			if frame==1210: game.actors.explorer.react_hit()
			if frame==1260:
				game.practice.player.alive=false
				game.practice.player.health=0
		game._process(1.0/60)
		if frame<300:
			game.camera.fov=42
			var player: Vector3=game.actors.explorer.position
			game.camera.position=player+Vector3(0.25,1.5,-2.75)
			game.camera.look_at(player+Vector3(0,1.15,0))
		else:
			game.camera.fov=lerpf(game.camera.fov,60,0.08)
		if frames_directory.is_empty():
			await process_frame
		else:
			await RenderingServer.frame_post_draw
			root.get_texture().get_image().save_jpg(frames_directory+"/frame%04d.jpg"%frame,0.94)
	game.queue_free()
	for frame in 5: await process_frame
	quit()
