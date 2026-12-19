extends SceneTree

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	var directory: String="/tmp/element-combined08-frames"
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--frames="): directory=argument.trim_prefix("--frames=")
	DirAccess.make_dir_recursive_absolute(directory)
	root.size=Vector2i(1280,720)
	var game: Node3D=load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	game.set_process(false)
	for index in 4:
		game.selected=["fire","water","air","earth"][index]
		game.start_explore()
		game.touch.set_meta("force",true)
		for frame in 600:
			game.primary=false
			game.guard=frame>=180 and frame<225
			game.touch.movement=Vector2.ZERO
			if frame in [90,150]: game._action("primary")
			if frame==240: game.camera_initialized=false
			if frame>=240 and frame<300: game.touch.movement=Vector2(-0.28,0)
			if frame>=300 and frame<360: game.touch.movement=Vector2(0.28,0)
			if frame>=240 and frame<360: game.primary=true
			if frame==365: game._action("heavy")
			if frame==430: game._action("skill")
			if frame==500: game._action("ultimate")
			game._process(1.0/60)
			if frame<240:
				var player: Vector3=game.actors.explorer.position
				game.camera.fov=42
				game.camera.position=player+Vector3(0,1.0,-3.5)
				game.camera.look_at(player+Vector3(0,0.88,0))
			await RenderingServer.frame_post_draw
			root.get_texture().get_image().save_jpg(directory+"/frame%04d.jpg"%(index*600+frame),0.94)
			if frame in [55,108,550]: root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../docs/evidence/godot-combined-"+game.selected+"-%d.png"%frame))
	game.queue_free()
	for frame in 3: await process_frame
	quit()
