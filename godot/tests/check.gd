extends SceneTree

const Practice=preload("res://scripts/practice.gd")
const Connection=preload("res://scripts/connection.gd")
var failures: Array[String]=[]
var checks: Dictionary={}
var clients: Array=[]
var states: Dictionary={}
var errors: Array=[]

func require(condition: bool, label: String) -> void:
	checks[label]=condition
	if not condition: failures.append(label)

func _initialize() -> void:
	_run.call_deferred()

func _until(predicate: Callable, timeout: float=12.0) -> bool:
	var start: int=Time.get_ticks_msec()
	while Time.get_ticks_msec()-start<timeout*1000:
		if predicate.call(): return true
		await create_timer(0.025).timeout
	return false

func _run() -> void:
	root.size=Vector2i(1440,648)
	var session:=Practice.new()
	require(not session.action("missing"),"invalid practice action rejected")
	var x: float=session.player.x
	for i in 60: session.step(1.0/60,Vector2.RIGHT,PI,false,false)
	require(session.player.x>x+6,"practice movement changes position")
	for element in ["air","water","earth","fire"]:
		session.select(element)
		require(session.action("heavy"),element+" heavy effect")
		require(session.action("skill"),element+" skill effect")
	require(session.projectiles.size()>0 and session.effects.size()>0 and session.walls.size()>0,"all practice effect categories")
	session.player.x=100
	session.step(1.0/60,Vector2.ZERO,PI,false,false)
	require(Vector2(session.player.x,session.player.z).length()<17,"fall respawns inside arena")
	session.select("missing")
	require(session.element=="fire","invalid element cannot replace selection")
	var game: Node3D=load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	await process_frame
	require(game.home.visible and not game.hud.visible,"home initially visible")
	game.start_explore()
	await process_frame
	require(not game.home.visible and game.hud.visible and game.actors.size()==1,"solo starts without a server room")
	var player: Dictionary=game._me()
	var aim_at:=Vector3(player.x+sin(game.yaw)*8,player.y+1.1,player.z+cos(game.yaw)*8)
	var screen_point: Vector2=game.camera.unproject_position(aim_at)
	var hud_point: Vector2=root.get_final_transform()*game.feedback.aim_point
	require(hud_point.distance_to(screen_point)<1,"aim marker aligns with stretched phone HUD")
	var actor: Node3D=game.actors.explorer
	require(actor.animator!=null,"character animation player imported")
	var clips: PackedStringArray=actor.animator.get_animation_list()
	for clip in ["idle","run","cast","cast_left","hit","jump","dodge","defeat"]:
		require(clips.has(clip),"character clip "+clip)
	require(game.arena.assets.pillar.get_surface_count()<12,"pillar surfaces merged by material")
	game.touch.active=true
	game.touch.size=Vector2(1600,720)
	var stick:=InputEventScreenTouch.new()
	stick.index=0
	stick.position=game.touch.stick_center()+Vector2(50,0)
	stick.pressed=true
	game.touch._input(stick)
	var cast:=InputEventScreenTouch.new()
	cast.index=1
	cast.position=game.touch.action_center(0)
	cast.pressed=true
	game.touch._input(cast)
	require(game.touch.movement.x>0.5 and game.primary,"two finger move and cast together")
	var aim_before: float=game.yaw
	var drag:=InputEventScreenDrag.new()
	drag.index=1
	drag.relative=Vector2(30,-5)
	game.touch._input(drag)
	require(game.yaw<aim_before and game.primary and game.touch.movement.x>0.5,"two thumbs move aim and cast together")
	var second_cast:=InputEventScreenTouch.new()
	second_cast.index=2
	second_cast.pressed=true
	second_cast.position=game.touch.action_center(0)
	game.touch._input(second_cast)
	cast.pressed=false
	game.touch._input(cast)
	require(game.primary,"one cast finger release preserves another held cast")
	second_cast.pressed=false
	game.touch._input(second_cast)
	cast.pressed=false
	game.touch._input(cast)
	require(game.touch.movement.x>0.5 and not game.primary,"releasing cast preserves movement")
	game._handle_events([{"id":901,"type":"hit","target":"explorer","owner":"rival","damage":12}])
	require(game.feedback.hit_time>0 and actor.hit_time>0,"authoritative hit triggers visual feedback and reaction")
	game.feedback.hit_time=0
	game._handle_events([{"id":901,"type":"hit","target":"explorer","owner":"rival","damage":12}])
	require(game.feedback.hit_time==0,"replayed hit event does not repeat feedback")
	game.sound.set_enabled(false)
	require(not game.sound.enabled and game.sound.voices.size()==8,"sound mute keeps the voice pool bounded")
	var crowded: Array=[]
	for i in 120: crowded.append({"id":1000+i,"kind":"rock","element":"earth","x":0,"y":1,"z":0,"vx":0,"vz":1,"life":1})
	game.effects.update_state({"projectiles":crowded})
	require(game.effects.objects.size()==64,"balanced VFX budget bounds simultaneous objects")
	game._set_quality(1)
	game.effects.update_state({"projectiles":crowded})
	require(game.effects.objects.size()==96,"high VFX budget bounds simultaneous objects")
	game._set_quality(0)
	require(game.effects.objects.size()==64,"lowering quality releases excess effects immediately")
	game.effects.clear()
	game._show_menu()
	require(game.touch.movement==Vector2.ZERO and not game.primary and game.menu.visible,"menu resets touch and held attacks")
	game._close_menu()
	game._select_element(3)
	await process_frame
	require(game.practice.player.element=="fire","element switch updates practice actor")
	game._show_home()
	require(game.home.visible and game.practice==null and game.actors.is_empty(),"exploration exits cleanly")
	game.queue_free()
	await process_frame
	var endpoint: String="wss://element-arena-1028298736805.us-central1.run.app/socket"
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--endpoint="): endpoint=arg.trim_prefix("--endpoint=")
	for i in 4:
		var client:=Connection.new()
		client.endpoint=endpoint
		root.add_child(client)
		clients.append(client)
		client.snapshot_received.connect(func(value: Dictionary): states[i]=value)
		client.rejected.connect(func(value: Dictionary): errors.append(value))
		var request: Dictionary={"type":"create","name":"Godot Host","element":"air"} if i==0 else {"type":"join","code":clients[0].identity.get("code",""),"name":"Godot "+str(i),"element":["air","water","earth","fire"][i]}
		client.open(request)
		var connected: bool=await _until(func(): return not client.identity.is_empty())
		require(connected,"Godot live client %d joined"%i)
		if not connected: break
	if clients.size()==4 and not clients[3].identity.is_empty():
		var joined: bool=await _until(func(): return states.has(0) and states[0].players.size()==4)
		require(joined,"four native clients share room")
		clients[1].send({"type":"start"})
		require(await _until(func(): return not errors.is_empty()),"non-host start rejected")
		clients[0].send({"type":"start"})
		require(await _until(func(): return states[0].phase=="playing"),"native host starts match")
		var hp: float=100
		var me: Dictionary={}
		var target: Dictionary={}
		for p in states[0].players:
			if p.id==clients[0].identity.id: me=p
			if p.id==clients[1].identity.id: target=p
		var aim: float=atan2(target.x-me.x,target.z-me.z)
		for i in 25:
			clients[0].send({"type":"input","x":0,"z":0,"aim":aim,"primary":true})
			await create_timer(0.1).timeout
		clients[0].send({"type":"input","x":0,"z":0,"aim":aim,"primary":false})
		for p in states[1].players:
			if p.id==clients[1].identity.id: hp=p.health
		require(hp<100,"native attack changes remote authoritative health")
		var identity: Dictionary=clients[2].identity.duplicate()
		clients[2].socket.close()
		require(await _until(func(): return clients[2].socket.get_ready_state()==WebSocketPeer.STATE_OPEN and clients[2].identity.id==identity.id and clients[2].attempts==0),"native reconnect retains player identity")
	for client in clients:
		client.leave()
		client.queue_free()
	await process_frame
	var report: Dictionary={"checked_at":Time.get_datetime_string_from_system(true),"kind":"Headless Godot engine tests with simulated touch events and four real Godot WebSocket clients. Not physical Android testing.","endpoint":endpoint,"checks":checks,"failures":failures,"result":"passed" if failures.is_empty() else "failed"}
	var file:=FileAccess.open(ProjectSettings.globalize_path("res://../docs/evidence/godot-checks.json"),FileAccess.WRITE)
	file.store_string(JSON.stringify(report,"  ")+"\n")
	print(JSON.stringify(report))
	quit(0 if failures.is_empty() else 1)
