extends SceneTree

const Bender=preload("res://scripts/bender.gd")
const ACTORS:=4
const FRAMES:=1200
const ROUNDS:=3

func _initialize() -> void:
	_run.call_deferred()

func _pass(actors: Array, states: Array, planter: bool) -> float:
	for actor in actors: actor.planter.active=planter
	var started: int=Time.get_ticks_usec()
	for frame in FRAMES:
		for index in actors.size():
			var state: Dictionary=states[index]
			var heading: float=float(index)*1.3+float(frame)*0.004
			var speed: float=[0.0,6.4,2.1,7.3][(frame/150+index)%4]
			state.blocking=speed==2.1
			state.x=float(state.x)+sin(heading)*speed/60
			state.z=float(state.z)+cos(heading)*speed/60
			state.aim=heading
			if frame%2==0: actors[index].update_player(state.duplicate())
			if (frame+index*37)%240==0: actors[index].react_action("primary")
		await process_frame
	return float(Time.get_ticks_usec()-started)/FRAMES

func _run() -> void:
	var scene:=Node3D.new()
	root.add_child(scene)
	var actors: Array=[]
	var states: Array=[]
	for index in ACTORS:
		var actor: Node3D=Bender.new()
		actor.element=["fire","water","earth","air"][index]
		scene.add_child(actor)
		var state: Dictionary={"id":"p%d"%index,"element":actor.element,"x":float(index)*3,"y":0.0,"z":0.0,"aim":0.0,"alive":true,"attack":0.0,"blocking":false}
		actor.update_player(state)
		actors.append(actor)
		states.append(state)
	for frame in 30: await process_frame
	var on: Array=[]
	var off: Array=[]
	for round in ROUNDS:
		off.append(await _pass(actors,states,false))
		on.append(await _pass(actors,states,true))
	on.sort()
	off.sort()
	var result:={"actors":ACTORS,"frames_per_pass":FRAMES,"rounds":ROUNDS,"frame_us_planter_off":off,"frame_us_planter_on":on,"median_cost_us_per_actor":(on[ROUNDS/2]-off[ROUNDS/2])/ACTORS,"engine":Engine.get_version_info().string,"renderer":"headless"}
	print(JSON.stringify(result))
	quit()
