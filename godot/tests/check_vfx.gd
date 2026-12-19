extends SceneTree

var failures: Array[String]=[]
var checks: Dictionary={}

func require(condition: bool, label: String) -> void:
	checks[label]=condition
	if not condition: failures.append(label)

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	var game: Node3D=load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	game.start_explore()
	game.set_process(false)
	game.effects.set_process(false)
	game.effects.clear()
	var state: Dictionary={"projectiles":[{"id":"trail","element":"water","x":0,"y":1,"z":0,"vx":10,"vz":1}]}
	for frame in 30:
		state.projectiles[0].x=frame*0.16
		state.projectiles[0].z=sin(frame*0.1)*0.4
		game.effects.update_state(state)
		game.effects._process(1.0/60)
	var spell: Node3D=game.effects.objects["projectilestrail"]
	var points: Array=spell.get_meta("trail_points")
	var mesh: ImmediateMesh=spell.get_meta("trail").mesh
	require(points.size()>=3 and points.size()<=12,"curved trail keeps a bounded position history")
	require(mesh.get_surface_count()==1,"moving spell emits one trail surface")
	var vertices: PackedVector3Array=mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]
	var finite: bool=true
	for vertex in vertices:
		if not vertex.is_finite(): finite=false
	require(finite and vertices.size()<=24,"trail vertices remain finite and bounded")
	state.projectiles[0].x=100
	game.effects.update_state(state)
	game.effects._process(1)
	require(spell.get_meta("trail_points").size()==1 and mesh.get_surface_count()==0,"teleport clears trail instead of drawing across the arena")
	var previous_id: int=spell.get_instance_id()
	game.effects.update_state({})
	require(spell.has_meta("retiring"),"projectile removal retires its cosmetic trail")
	game.effects.update_state(state)
	require(game.effects.objects["projectilestrail"].get_instance_id()!=previous_id,"a reappearing id restores the complete projectile")
	game.effects.update_state({})
	game.effects._process(0.21)
	require(game.effects.objects.is_empty(),"retired trails expire without a further server snapshot")
	game.effects.max_objects=1
	game.effects.update_state(state)
	game.effects.update_state({})
	state.projectiles[0].id="new"
	game.effects.update_state(state)
	require(game.effects.objects.size()==1 and game.effects.objects.has("projectilesnew"),"active spell takes priority over a retiring trail at the cap")
	var sky_direction: Vector3=game.arena.environment.sky.sky_material.get_shader_parameter("sun_direction")
	var light_direction: Vector3=game.arena.sun.global_basis.z.normalized()
	require(sky_direction.dot(light_direction)>0.999,"sky sun agrees with directional light")
	require(Vector3(-0.45,0.48,-0.65).normalized().dot(light_direction)<0.95,"sun agreement check rejects the previous mismatched direction")
	game.effects.clear()
	require(game.effects.objects.is_empty(),"clear removes active and retiring effects")
	game.queue_free()
	for frame in 3: await process_frame
	var report: Dictionary={"kind":"Headless Godot geometry/lifecycle checks, not pixel rendering or phone testing.","checks":checks,"failures":failures,"result":"passed" if failures.is_empty() else "failed"}
	var file:=FileAccess.open(ProjectSettings.globalize_path("res://../docs/evidence/godot-vfx-work-checks.json"),FileAccess.WRITE)
	file.store_string(JSON.stringify(report,"  ")+"\n")
	print(JSON.stringify(report))
	quit(0 if failures.is_empty() else 1)
