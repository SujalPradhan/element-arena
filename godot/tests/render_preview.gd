extends SceneTree

var frames: Array[float]=[]

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	root.size=Vector2i(1440,648)
	var game: Node3D=load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	await process_frame
	game.start_explore()
	game.touch.set_meta("force",true)
	game.camera.position=Vector3(3,5,13)
	for i in 120: await process_frame
	await RenderingServer.frame_post_draw
	var output: String=ProjectSettings.globalize_path("res://../docs/evidence/godot-explore.png")
	root.get_texture().get_image().save_png(output)
	game._show_home()
	for i in 40: await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../docs/evidence/godot-home.png"))
	game.start_explore()
	for i in 60: await process_frame
	game._select_element(2)
	game._action("skill")
	game._select_element(3)
	game._action("skill")
	for i in 20: await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../docs/evidence/godot-effects.png"))
	game._show_menu()
	await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../docs/evidence/godot-menu.png"))
	var quality: OptionButton=game.menu_box.get_child(2)
	quality.select(1)
	quality.item_selected.emit(1)
	for i in 40: await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../docs/evidence/godot-high-0.7.png"))
	quality.select(0)
	quality.item_selected.emit(0)
	game._close_menu()
	for i in 240:
		var start: int=Time.get_ticks_usec()
		await process_frame
		frames.append((Time.get_ticks_usec()-start)/1000.0)
	frames.sort()
	var metrics: Dictionary={"engine":Engine.get_version_info().string,"renderer":RenderingServer.get_current_rendering_method(),"driver":RenderingServer.get_current_rendering_driver_name(),"gpu":RenderingServer.get_video_adapter_name(),"viewport":str(root.get_visible_rect().size),"scale":root.scaling_3d_scale,"kind":"Native macOS renderer, one local explorer, simulated phone layout. Not an Android device benchmark.","frames":frames.size(),"median_ms":frames[frames.size()/2],"p95_ms":frames[int(frames.size()*0.95)],"draw_calls":Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),"objects":Performance.get_monitor(Performance.RENDER_TOTAL_OBJECTS_IN_FRAME)}
	var file:=FileAccess.open(ProjectSettings.globalize_path("res://../docs/evidence/godot-render.json"),FileAccess.WRITE)
	file.store_string(JSON.stringify(metrics,"  ")+"\n")
	print(JSON.stringify(metrics))
	game.queue_free()
	await process_frame
	quit()
