extends SceneTree

var guests: Array=[]
var game: Node3D

func _initialize() -> void:
	_run.call_deferred()

func _until(predicate: Callable, timeout: float=15) -> bool:
	var start:=Time.get_ticks_msec()
	while Time.get_ticks_msec()-start<timeout*1000:
		if predicate.call(): return true
		await create_timer(0.025).timeout
	return false

func _run() -> void:
	game=load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	await process_frame
	game.name_input.text="Godot Host"
	game._create_room()
	if not await _until(func(): return not game.connection.identity.is_empty()):
		push_error("Native rendered host could not join")
		quit(1)
		return
	for i in 3:
		var client:=preload("res://scripts/connection.gd").new()
		root.add_child(client)
		guests.append(client)
		client.open({"type":"join","code":game.connection.identity.code,"name":"Friend "+str(i+1),"element":["water","earth","fire"][i]})
		if not await _until(func(): return not client.identity.is_empty()):
			push_error("Guest join failed")
			quit(1)
			return
	await _until(func(): return game.snapshot.get("players",[]).size()==4)
	game.start_button.pressed.emit()
	if not await _until(func(): return game.snapshot.get("phase")=="playing" and game.actors.size()==4):
		push_error("Four rendered actors did not enter combat")
		quit(1)
		return
	game.touch.set_meta("force",true)
	for i in 120: await process_frame
	for i in guests.size():
		guests[i].send({"type":"action","action":"skill","aim":(i+1)*PI/2+PI})
	game._action("heavy")
	for i in 10: await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../docs/evidence/godot-multiplayer.png"))
	var frames: Array[float]=[]
	for i in 240:
		if i%30==0:
			for guest in guests: guest.send({"type":"action","action":"primary","aim":0})
		var start:=Time.get_ticks_usec()
		await process_frame
		frames.append((Time.get_ticks_usec()-start)/1000.0)
	frames.sort()
	var report: Dictionary={"kind":"Actual native Metal Mobile render with four Godot clients connected to public WSS. One rendered Mac viewport; not four physical phones.","renderer":RenderingServer.get_current_rendering_method(),"gpu":RenderingServer.get_video_adapter_name(),"viewport":str(root.get_visible_rect().size),"scale":root.scaling_3d_scale,"rendered_players":game.actors.size(),"frames":frames.size(),"median_ms":frames[frames.size()/2],"p95_ms":frames[int(frames.size()*0.95)],"draw_calls":Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)}
	var file:=FileAccess.open(ProjectSettings.globalize_path("res://../docs/evidence/godot-multiplayer.json"),FileAccess.WRITE)
	file.store_string(JSON.stringify(report,"  ")+"\n")
	print(JSON.stringify(report))
	for guest in guests:
		guest.leave()
		guest.queue_free()
	game.connection.leave()
	game.queue_free()
	for i in 5: await process_frame
	quit()
