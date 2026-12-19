extends SceneTree

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	var directory: String="/tmp/element-vfx08-frames"
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--frames="): directory=argument.trim_prefix("--frames=")
	DirAccess.make_dir_recursive_absolute(directory)
	root.size=Vector2i(1280,720)
	var game: Node3D=load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	game.set_process(false)
	for element in 4:
		game.selected=["air","water","earth","fire"][element]
		game.start_explore()
		game.touch.set_meta("force",true)
		for warmup in 30:
			game._process(1.0/60)
			await process_frame
		for frame in 240:
			game.primary=frame<150
			game.touch.movement=Vector2(0.13,-0.12) if frame<120 else Vector2.ZERO
			if frame==45: game._action("heavy")
			if frame==90: game._action("skill")
			if frame==160: game._action("ultimate")
			game._process(1.0/60)
			await RenderingServer.frame_post_draw
			root.get_texture().get_image().save_jpg(directory+"/frame%04d.jpg"%(element*240+frame),0.94)
			if frame in [85,190]:
				root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../docs/evidence/godot-vfx-work-"+game.selected+"-%d.png"%frame))
	game.queue_free()
	for frame in 3: await process_frame
	quit()
