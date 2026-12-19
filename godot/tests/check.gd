extends SceneTree

const Practice=preload("res://scripts/practice.gd")
const RenderBudget=preload("res://scripts/render_budget.gd")
const CombatCamera=preload("res://scripts/combat_camera.gd")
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
	var budget:=RenderBudget.new()
	budget.configure(Vector2(2400,1080),false,true)
	require(budget.internal_size()==Vector2i(1280,576),"Poco Balanced pixel budget uses physical pixels")
	for i in 240: budget.step(0.04)
	require(budget.scale<budget.nominal_scale,"sustained slow frames lower internal resolution")
	for i in 900: budget.step(0.04)
	require(is_equal_approx(budget.scale,budget.minimum_scale),"adaptive scale has a lower bound")
	var lower: float=budget.scale
	budget.step(4.0)
	require(budget.scale==lower and budget.warmup==0,"background pause does not lower resolution")
	for i in 2400: budget.step(1.0/60)
	require(budget.scale>lower and budget.scale<=budget.nominal_scale,"sustained recovery raises scale within its upper bound")
	budget.configure(Vector2(2400,1080),true,true,30)
	for i in 360: budget.step(1.0/30)
	require(budget.internal_size()==Vector2i(1920,864),"High 30 FPS uses its own frame and pixel budget")
	budget.configure(Vector2(2400,1080),false,false)
	for i in 240: budget.step(0.04)
	require(budget.scale==budget.nominal_scale,"desktop does not silently adapt resolution")
	var camera_clear: Dictionary=CombatCamera.solve(Vector3.ZERO,0,0.28)
	require(not camera_clear.obstructed and camera_clear.position.z<-4.5,"open camera keeps shoulder distance")
	var camera_pillar: Dictionary=CombatCamera.solve(Vector3(0,0,17),0,0.28)
	require(camera_pillar.obstructed and camera_pillar.position.z>15.5,"camera segment crossing a pillar is clipped before contact")
	var camera_wall: Dictionary=CombatCamera.solve(Vector3.ZERO,0,0.28,null,[{"x":0,"z":-3,"radius":1}])
	require(camera_wall.obstructed and camera_wall.position.z>-2,"earth wall prevents camera penetration")
	require(not CombatCamera.solve(Vector3(0,8,17),0,0.28).obstructed,"camera can pass above a pillar")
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
	game.selected="fire"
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
	for clip in ["idle","run","walk_back","strafe_left","strafe_right","cast","cast_left","cast_alternate","guard","hit","jump","dodge","defeat"]:
		require(clips.has(clip),"character clip "+clip)
	var skeleton: Skeleton3D=actor._find_type(actor.model,"Skeleton3D")
	var arm: int=skeleton.find_bone("RightForeArm")
	actor.current_clip=""
	actor.play("cast")
	actor.animator.play("cast",0)
	actor.animator.seek(0.02,true)
	actor.animator.advance(0)
	var first_rotation: Quaternion=skeleton.get_bone_pose_rotation(arm)
	actor.animator.seek(0.18,true)
	actor.animator.advance(0)
	require(first_rotation.angle_to(skeleton.get_bone_pose_rotation(arm))>0.2,"Godot imported forearm actually rotates during a strike")
	actor.anticipate("heavy")
	actor.animator.seek(0.15,true)
	actor._process(0.02)
	require(actor.animator.speed_scale==0 and is_equal_approx(actor.animator.current_animation_position,0.15),"local windup holds without rewinding before confirmation")
	var windup_position: float=actor.animator.current_animation_position
	actor.react_action("heavy")
	require(actor.animator.speed_scale>1 and actor.anticipation_time==0 and is_equal_approx(actor.animator.current_animation_position,windup_position),"confirmation accelerates release without skipping the hand pose")
	actor.animator.advance(0.08)
	require(actor.animator.current_animation_position>windup_position,"confirmed release advances continuously")
	actor.anticipate("primary")
	actor._process(0.8)
	require(actor.current_clip=="idle" and actor.animator.speed_scale==1,"unconfirmed action returns to idle without an effect")
	var defending: Dictionary=player.duplicate(true)
	defending.blocking=true
	actor.update_player(defending)
	require(actor.current_clip=="guard" and actor.guard_visual.visible,"blocking uses a raised guard pose")
	actor.anticipate("primary")
	defending.alive=false
	actor.update_player(defending)
	require(actor.current_clip=="defeat" and actor.anticipation_time==0 and actor.animator.speed_scale==1,"defeat cancels a held windup")
	actor.update_player(player)
	require(game.render_budget.native_size==Vector2(root.size),"runtime budget uses actual window pixels")
	require(skeleton.get_bone_count()>=60 and skeleton.find_bone("RightHandIndex3")>=0,"complete skinned body includes articulated fingers")
	var leg_paths: Array[String]=[]
	for index in actor.leg_animator.get_animation("run").get_track_count():
		leg_paths.append(str(actor.leg_animator.get_animation("run").track_get_path(index)))
	var complete_legs: bool=true
	for bone in ["LeftUpLeg","RightUpLeg","LeftLeg","RightLeg","LeftFoot","RightFoot"]:
		if not leg_paths.any(func(path: String): return path.ends_with(":"+bone)): complete_legs=false
	require(complete_legs,"independent gait owns all six leg joints")
	actor.motion_speed=4
	actor.react_action("primary")
	actor._update_legs()
	require(actor.leg_clip=="run","legs keep running during a cast")
	var phase: float=actor.leg_animator.current_animation_position
	var first_cast: String=actor.action_clip
	actor.react_action("primary")
	actor._update_legs()
	require(actor.action_clip!=first_cast and actor.leg_clip=="run" and actor.leg_animator.current_animation_position==phase,"alternating palm casts preserve gait phase")
	var second: Node3D=load("res://scripts/bender.gd").new()
	game.add_child(second)
	require(second.leg_animator.get_animation("run").get_track_count()==leg_paths.size() and complete_legs,"each player owns a complete independent leg layer")
	second.update_player({"x":0,"y":0,"z":0,"aim":0.9,"alive":true})
	require(is_equal_approx(second.rotation.y,0.9),"first snapshot initializes facing without an element switch spin")
	second.update_player({"x":0,"y":0,"z":0,"aim":1.2,"alive":true})
	require(is_equal_approx(second.rotation.y,0.9),"remote snapshot does not step the rendered facing")
	second._process(1.0/60)
	require(second.rotation.y>0.9 and second.rotation.y<1.2,"remote facing eases at render rate")
	second.queue_free()
	actor.motion_speed=3
	actor.motion_direction=Vector2(1,0)
	actor._update_legs()
	require(actor.leg_clip=="strafe_left","sideways movement uses lateral footwork during a cast")
	actor.motion_direction=Vector2(0,-1)
	actor._update_legs()
	require(actor.leg_clip=="walk_back","backward movement uses retreating footwork")
	actor.motion_direction=Vector2(0,1)
	actor.motion_speed=0
	actor.react_hit()
	actor._update_legs()
	require(not actor.leg_animator.is_playing(),"full body hit temporarily owns the legs")
	actor.hit_time=0
	actor.current_clip=""
	actor.play("idle")
	game.practice.player.cooldowns.heavy=0.1
	game._action("heavy")
	require(game.queued_action=="heavy","near ready ability buffers one tap")
	for frame in 3: game._process(0.04)
	require(game.queued_action.is_empty() and game.practice.player.cooldowns.heavy>3,"buffer executes only after cooldown becomes ready")
	game.practice.player.cooldowns.heavy=2
	game._action("heavy")
	require(game.queued_action.is_empty(),"long cooldown cannot create a delayed attack")
	game.practice.player.cooldowns.heavy=0.1
	game._action("heavy")
	game.queued_until=Time.get_ticks_msec()-1
	for frame in 3: game._process(0.04)
	require(game.queued_action.is_empty() and game.practice.player.cooldowns.heavy==0,"expired buffered tap never casts")
	require(game.arena.assets.pillar.get_surface_count()<12,"pillar surfaces merged by material")
	game.effects.clear()
	var fx_state: Dictionary={"projectiles":[{"id":"smooth","element":"air","x":0,"z":0,"y":1,"vx":12,"vz":0}]}
	game.effects.update_state(fx_state)
	var spell: Node3D=game.effects.objects["projectilessmooth"]
	fx_state.projectiles[0].x=0.4
	game.effects.update_state(fx_state)
	require(is_zero_approx(spell.position.x),"snapshot does not step rendered projectile position")
	game.effects._process(1.0/60)
	require(spell.position.x>0 and spell.position.x<0.6,"spell advances between snapshots with bounded prediction")
	game.effects._process(2)
	require(spell.position.x<=1.01,"stale spell prediction is capped at fifty milliseconds")
	game.effects.clear()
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
	game.effects.clear()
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
		require(await _until(func(): return clients[0].rtt_ms>=0),"native RTT measures a real server pong")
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
