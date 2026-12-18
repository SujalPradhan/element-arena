extends SceneTree

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	root.size=Vector2i(1440,900)
	Engine.max_fps=60
	var before_path: String="/tmp/element-bender-before.gd"
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--before-script="): before_path=argument.trim_prefix("--before-script=")
	if not FileAccess.file_exists(before_path):
		push_error("Export the previous bender script from Git before recording the comparison")
		quit(1)
		return
	var arena: Node3D=load("res://scripts/arena.gd").new()
	root.add_child(arena)
	var before: Node3D=load(before_path).new()
	var after: Node3D=load("res://scripts/bender.gd").new()
	before.element="air"
	after.element="air"
	root.add_child(before)
	root.add_child(after)
	before.update_player({"x":-0.85,"y":0,"z":6,"aim":0,"alive":true})
	after.update_player({"x":0.85,"y":0,"z":6,"aim":0,"alive":true})
	var camera:=Camera3D.new()
	root.add_child(camera)
	camera.fov=35
	camera.position=Vector3(0,1.6,11.2)
	camera.look_at(Vector3(0,1.0,6))
	var canvas:=CanvasLayer.new()
	root.add_child(canvas)
	for index in 2:
		var label:=Label.new()
		label.text="Previous 0.5" if index==0 else "Replacement 0.6"
		label.position=Vector2(340+index*560,80)
		label.add_theme_font_size_override("font_size",30)
		canvas.add_child(label)
	for i in 100: await process_frame
	RenderingServer.force_draw()
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../docs/evidence/godot-character-comparison-0.6.png"))
	before.queue_free()
	after.queue_free()
	arena.queue_free()
	camera.queue_free()
	canvas.queue_free()
	for i in 5: await process_frame
	quit()
