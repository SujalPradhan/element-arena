extends SceneTree

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	root.size=Vector2i(1440,648)
	var game: Node3D=load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	await process_frame
	for element in 4:
		game.selected=["air","water","earth","fire"][element]
		game.start_explore()
		game.touch.set_meta("force",true)
		for i in 70: await process_frame
		game._action("heavy")
		game._action("skill")
		for i in 6: await process_frame
		await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../docs/evidence/godot-"+game.selected+"-0.7.png"))
	game.start_explore()
	for i in 70: await process_frame
	game.set_process(false)
	var player: Vector3=game.actors.explorer.position
	game.camera.position=player+Vector3(0,1.6,-3.5)
	game.camera.look_at(player+Vector3(0,1.15,0))
	for i in 3: await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../docs/evidence/godot-character-0.7.png"))
	game.ui.hide()
	game.camera.fov=35
	game.camera.position=player+Vector3(0.12,1.53,-1.8)
	game.camera.look_at(player+Vector3(0,1.38,0))
	for i in 3: await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../docs/evidence/godot-character-detail-0.7.png"))
	game.queue_free()
	await process_frame
	quit()
