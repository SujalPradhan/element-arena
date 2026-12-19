extends SceneTree

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	root.size=Vector2i(1600,900)
	var game: Node3D=load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	game.set_process(false)
	game.ui.hide()
	var styles: Array=["fire","water","air","earth"]
	for i in 4:
		var actor: Node3D=load("res://scripts/bender.gd").new()
		actor.element=styles[i]
		game.add_child(actor)
		actor.update_player({"x":(i-1.5)*1.55,"z":5,"y":0,"aim":PI,"alive":true,"attack":0})
		var title:=Label3D.new()
		title.text=str(styles[i]).to_upper()+"\n"+["GUARDED","FLOWING","KICK-BASED","GROUNDED"][i]
		title.position=Vector3(0,2.07,0)
		title.font_size=32
		title.pixel_size=0.0028
		title.billboard=BaseMaterial3D.BILLBOARD_ENABLED
		actor.add_child(title)
	game.camera.fov=32
	game.camera.position=Vector3(0,1.5,-2.1)
	game.camera.look_at(Vector3(0,0.95,5))
	for frame in 60: await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../docs/evidence/godot-lineup-0.8.png"))
	game.queue_free()
	for frame in 3: await process_frame
	quit()
