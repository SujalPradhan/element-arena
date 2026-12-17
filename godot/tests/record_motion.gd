extends SceneTree

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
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
			game.camera.position=player+Vector3(1.4,1.5,-3.6)
			game.camera.look_at(player+Vector3(0,1.15,0))
		else:
			game.guard=false
			game.touch.movement=Vector2(0.22,-0.2) if frame%180<75 else Vector2.ZERO
			if frame in [360,540,720]:
				game.practice.respawn()
				game._select_element([3,1,2][(frame-360)/180])
				game._action("skill")
			if frame%180==30: game._action("heavy")
			if frame%90==60: game._action("primary")
		await process_frame
	game.queue_free()
	await process_frame
	quit()
