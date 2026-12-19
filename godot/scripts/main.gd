extends Node3D

const Arena = preload("res://scripts/arena.gd")
const Bender = preload("res://scripts/bender.gd")
const Effects = preload("res://scripts/effects.gd")
const Connection = preload("res://scripts/connection.gd")
const Practice = preload("res://scripts/practice.gd")
const TouchControls = preload("res://scripts/touch_controls.gd")
const CombatFeedback = preload("res://scripts/combat_feedback.gd")
const Sound = preload("res://scripts/sound.gd")
const CombatCamera = preload("res://scripts/combat_camera.gd")
const RenderBudget = preload("res://scripts/render_budget.gd")
const ELEMENTS := ["air","water","earth","fire"]
var arena: Node3D
var camera: Camera3D
var effects: Node3D
var sound: Node3D
var feedback: Control
var seen_event: int=0
var connection: Node
var practice: RefCounted
var actors: Dictionary={}
var snapshot: Dictionary={}
var my_id: String=""
var selected: String="air"
var yaw: float=PI
var pitch: float=0.28
var camera_initialized: bool=false
var camera_base_position:=Vector3.ZERO
var render_budget: RefCounted=RenderBudget.new()
var target_fps: int=60
var show_diagnostics: bool=false
var diagnostics_label: Label
var pending_actions: Dictionary={}
var queued_action: String=""
var queued_until: int=0
var primary: bool=false
var guard: bool=false
var mouse_look: bool=false
var locked: bool=true
var target_id: String=""
var input_time: float=0
var home_time: float=0
var clock_offset: float=0
var quality_high: bool=false
var touch: Control
var ui: Control
var home: PanelContainer
var home_box: VBoxContainer
var hud: Control
var lobby: PanelContainer
var lobby_box: VBoxContainer
var menu: PanelContainer
var menu_box: VBoxContainer
var message: Label
var roster: Label
var round_label: Label
var vitality: Label
var announcement: Label
var name_input: LineEdit
var room_input: LineEdit
var element_choice: OptionButton
var lobby_roster: Label
var start_button: Button
var lobby_title: Label
var status_label: Label
var ability_hint: Label
var element_switch: Button
var lobby_return: Button
var lobby_signature: String=""

func _ready() -> void:
	Engine.max_fps=60
	arena=Arena.new()
	add_child(arena)
	arena.set_quality(false)
	effects=Effects.new()
	effects.arena=arena
	add_child(effects)
	sound=Sound.new()
	add_child(sound)
	connection=Connection.new()
	add_child(connection)
	connection.joined.connect(func(identity: Dictionary): my_id=identity.id)
	connection.snapshot_received.connect(_received)
	connection.status_changed.connect(_status)
	connection.rejected.connect(_rejected)
	camera=Camera3D.new()
	camera.fov=60
	camera.far=250
	add_child(camera)
	camera.current=true
	_build_ui()
	_show_home()
	for arg in OS.get_cmdline_user_args():
		if arg=="--explore": start_explore()
		if arg=="--touch": touch.set_meta("force",true)

func _theme() -> Theme:
	var theme:=Theme.new()
	theme.default_font_size=20
	theme.set_color("font_color","Label",Color("e3e9da"))
	theme.set_color("font_shadow_color","Label",Color(0.01,0.03,0.04,0.8))
	theme.set_constant("shadow_offset_y","Label",1)
	var normal:=StyleBoxFlat.new()
	normal.bg_color=Color("20444a")
	normal.border_color=Color("a7b98b")
	normal.set_border_width_all(1)
	normal.set_corner_radius_all(12)
	normal.content_margin_left=20
	normal.content_margin_right=20
	normal.content_margin_top=13
	normal.content_margin_bottom=13
	var hover:=normal.duplicate() as StyleBoxFlat
	hover.bg_color=Color("386569")
	theme.set_stylebox("normal","Button",normal)
	theme.set_stylebox("hover","Button",hover)
	theme.set_stylebox("pressed","Button",hover)
	theme.set_stylebox("normal","OptionButton",normal)
	theme.set_stylebox("normal","LineEdit",normal)
	theme.set_color("font_color","LineEdit",Color("eef0de"))
	var panel:=StyleBoxFlat.new()
	panel.bg_color=Color(0.025,0.075,0.09,0.94)
	panel.set_corner_radius_all(18)
	panel.content_margin_left=26
	panel.content_margin_right=26
	panel.content_margin_top=22
	panel.content_margin_bottom=22
	theme.set_stylebox("panel","PanelContainer",panel)
	return theme

func _label(text: String, size_value: int=20) -> Label:
	var label:=Label.new()
	label.text=text
	label.add_theme_font_size_override("font_size",size_value)
	return label

func _button(text: String, callback: Callable) -> Button:
	var button:=Button.new()
	button.text=text
	button.custom_minimum_size.y=48
	button.pressed.connect(callback)
	return button

func _panel(at: Vector2, dimensions: Vector2) -> PanelContainer:
	var panel:=PanelContainer.new()
	panel.position=at
	panel.custom_minimum_size=dimensions
	ui.add_child(panel)
	return panel

func _build_ui() -> void:
	var canvas:=CanvasLayer.new()
	add_child(canvas)
	ui=Control.new()
	ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
	ui.theme=_theme()
	canvas.add_child(ui)
	home=_panel(Vector2(30,24),Vector2(430,0))
	home_box=VBoxContainer.new()
	home_box.add_theme_constant_override("separation",10)
	home.add_child(home_box)
	home_box.add_child(_label("ELEMENT ARENA  /  GODOT",15))
	home_box.add_child(_label("Four elements.\nOne arena.",40))
	home_box.add_child(_label("THE SKY TEMPLE",16))
	element_choice=OptionButton.new()
	for element in ELEMENTS: element_choice.add_item(element.capitalize())
	element_choice.item_selected.connect(_select_element)
	home_box.add_child(element_choice)
	home_box.add_child(_button("Explore the temple",start_explore))
	name_input=LineEdit.new()
	name_input.placeholder_text="Your name"
	name_input.max_length=18
	name_input.text="Bender"
	home_box.add_child(name_input)
	home_box.add_child(_button("Create a four-player room",_create_room))
	var join_row:=HBoxContainer.new()
	room_input=LineEdit.new()
	room_input.placeholder_text="Room code"
	room_input.max_length=6
	room_input.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	join_row.add_child(room_input)
	join_row.add_child(_button("Join",_join_room))
	home_box.add_child(join_row)
	status_label=_label("Explore solo or invite up to three friends.",15)
	status_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	home_box.add_child(status_label)
	home_box.add_child(_button("Graphics and controls",_show_menu))
	lobby=_panel(Vector2(30,50),Vector2(430,0))
	lobby_box=VBoxContainer.new()
	lobby_box.add_theme_constant_override("separation",16)
	lobby.add_child(lobby_box)
	lobby_title=_label("THE TEMPLE",28)
	lobby_box.add_child(lobby_title)
	lobby_roster=_label("",23)
	lobby_box.add_child(lobby_roster)
	lobby_box.add_child(_button("Copy invite",_copy_invite))
	var choice:=OptionButton.new()
	for element in ELEMENTS: choice.add_item(element.capitalize())
	choice.item_selected.connect(_select_element)
	lobby_box.add_child(choice)
	start_button=_button("Start match",func(): connection.send({"type":"start"}))
	lobby_box.add_child(start_button)
	lobby_box.add_child(_button("Leave room",_show_home))
	hud=Control.new()
	hud.mouse_filter=Control.MOUSE_FILTER_IGNORE
	hud.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ui.add_child(hud)
	roster=_label("",17)
	roster.position=Vector2(28,20)
	hud.add_child(roster)
	element_switch=_button("Next element ⇄",func(): _select_element((ELEMENTS.find(selected)+1)%4))
	element_switch.position=Vector2(28,110)
	hud.add_child(element_switch)
	round_label=_label("THE SKY TEMPLE",18)
	round_label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	round_label.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	round_label.offset_top=22
	hud.add_child(round_label)
	var pause_button:=_button("Ⅱ",_show_menu)
	pause_button.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	pause_button.position=Vector2(-82,20)
	pause_button.custom_minimum_size=Vector2(54,48)
	hud.add_child(pause_button)
	var lock_button:=_button("Target lock",_cycle_target)
	lock_button.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	lock_button.position=Vector2(-232,20)
	hud.add_child(lock_button)
	vitality=_label("",20)
	vitality.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT)
	vitality.position=Vector2(28,-45)
	hud.add_child(vitality)
	announcement=_label("",32)
	announcement.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	announcement.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	announcement.position=Vector2(-300,-80)
	announcement.custom_minimum_size=Vector2(600,70)
	hud.add_child(announcement)
	ability_hint=_label("WASD move   Drag look   LMB cast   Q heavy   E skill   R ultimate   Space jump   Shift dodge   Tab target",14)
	ability_hint.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	ability_hint.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	ability_hint.offset_top=-25
	hud.add_child(ability_hint)
	touch=TouchControls.new()
	ui.add_child(touch)
	touch.ability.connect(_action)
	touch.look_dragged.connect(_look)
	touch.primary_changed.connect(_set_primary)
	touch.guard_changed.connect(func(held: bool): guard=held)
	menu=_panel(Vector2.ZERO,Vector2(460,0))
	menu.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	menu.position=Vector2(-230,-250)
	menu_box=VBoxContainer.new()
	menu_box.add_theme_constant_override("separation",12)
	var menu_scroll:=ScrollContainer.new()
	menu_scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	menu_scroll.custom_minimum_size=Vector2(408,580)
	menu.add_child(menu_scroll)
	menu_box.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	menu_scroll.add_child(menu_box)
	menu_box.add_child(_label("Take a breath.",34))
	menu_box.add_child(_label("Graphics",18))
	var quality:=OptionButton.new()
	quality.add_item("Balanced · phone default")
	quality.add_item("High · sharper shadows and glow")
	quality.item_selected.connect(_set_quality)
	menu_box.add_child(quality)
	var help:=_label("Touch: left stick to move. Drag CAST to aim and fire.\nDrag the arena to look. Tap Target lock to follow\nan opponent. Tap the element name in Explore.\n\nDesktop: WASD, drag camera, LMB cast, Q/E/R abilities,\nSpace jump, Shift dodge, Tab target. Esc opens this menu.",16)
	help.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	menu_box.add_child(help)
	var sound_button:=_button("Sound: on",func(): sound.set_enabled(not sound.enabled))
	sound_button.pressed.connect(func(): sound_button.text="Sound: on" if sound.enabled else "Sound: off")
	menu_box.add_child(sound_button)
	var motion_button:=_button("Camera motion and vibration: on",func(): feedback.set_motion_enabled(not feedback.motion_enabled))
	motion_button.pressed.connect(func(): motion_button.text="Camera motion and vibration: on" if feedback.motion_enabled else "Camera motion and vibration: off")
	menu_box.add_child(motion_button)
	var frame_button:=_button("Target: 60 FPS",func(): target_fps=30 if target_fps==60 else 60; _refresh_budget(true))
	frame_button.pressed.connect(func(): frame_button.text="Target: %d FPS"%target_fps)
	menu_box.add_child(frame_button)
	var diagnostics_button:=_button("Performance: hidden",func(): show_diagnostics=not show_diagnostics)
	diagnostics_button.pressed.connect(func(): diagnostics_button.text="Performance: visible" if show_diagnostics else "Performance: hidden")
	menu_box.add_child(diagnostics_button)
	menu_box.add_child(_button("Return to the temple",_close_menu))
	lobby_return=_button("Bring room back to lobby",func(): connection.send({"type":"lobby"}); _close_menu())
	menu_box.add_child(lobby_return)
	menu_box.add_child(_button("Exit to home",_show_home))
	menu_box.add_child(_button("Credits and licenses",_show_licenses))
	message=_label("",17)
	message.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	message.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	message.offset_top=76
	ui.add_child(message)
	diagnostics_label=_label("",15)
	diagnostics_label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	diagnostics_label.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	diagnostics_label.offset_top=57
	diagnostics_label.mouse_filter=Control.MOUSE_FILTER_IGNORE
	ui.add_child(diagnostics_label)
	feedback=CombatFeedback.new()
	ui.add_child(feedback)
	feedback.haptic_requested.connect(func(duration: int, amplitude: float):
		if OS.has_feature("mobile"): Input.vibrate_handheld(duration,amplitude)
	)
	menu.hide()
	get_viewport().size_changed.connect(_layout)
	_layout()
	_refresh_budget(true)

func _set_quality(index: int) -> void:
	quality_high=index==1
	arena.set_quality(quality_high)
	effects.set_quality(quality_high)
	_refresh_budget(true)

func _refresh_budget(force: bool=false) -> void:
	var pixels:=Vector2(get_window().size)
	if not force and render_budget.native_size==pixels and render_budget.high_quality==quality_high and render_budget.target_fps==target_fps: return
	render_budget.configure(pixels,quality_high,OS.has_feature("mobile"),target_fps)
	get_viewport().scaling_3d_scale=render_budget.scale
	Engine.max_fps=target_fps

func _layout() -> void:
	var dimensions:=get_viewport().get_visible_rect().size
	home.position=Vector2(24,18)
	home.custom_minimum_size.x=minf(430,dimensions.x-48)
	menu.position=dimensions/2-Vector2(230,menu.get_combined_minimum_size().y/2)
	_refresh_budget()
	var safe:=DisplayServer.get_display_safe_area()
	if OS.has_feature("mobile") and safe.size.x>0:
		var screen:=DisplayServer.screen_get_size()
		var inset: float=float(safe.position.x)/maxf(1,screen.x)*dimensions.x
		home.position.x=maxf(24,inset+16)
		roster.position.x=home.position.x

func _show_licenses() -> void:
	var dialog:=AcceptDialog.new()
	dialog.title="Element Arena · licenses"
	var text:=RichTextLabel.new()
	text.custom_minimum_size=Vector2(580,330)
	text.text="Element Arena\nCopyright (c) 2026 Sujal Raj Pradhan\nSculta temple geometry authored for this project.\nCharacter generated with Ara 3D Gen (MIT) from MakeHuman core assets (CC0).\n\n"+Engine.get_license_text()+"\n\nThird-party engine components:\n"+JSON.stringify(Engine.get_license_info(),"  ")
	dialog.add_child(text)
	ui.add_child(dialog)
	dialog.popup_centered(Vector2i(620,410))
	dialog.confirmed.connect(dialog.queue_free)

func _select_element(index: int) -> void:
	selected=ELEMENTS[index]
	if practice:
		practice.select(selected)
	elif not snapshot.is_empty() and snapshot.get("phase")=="lobby":
		connection.send({"type":"select","element":selected})

func _status(value: String) -> void:
	message.text=value
	status_label.text=value

func _rejected(error: Dictionary) -> void:
	if error.get("code") in ["not_found","token"] or (error.get("code") in ["full","started"] and not connection.identity.is_empty()):
		var detail: String=error.get("message","Room expired")
		_show_home()
		_status(detail)

func _show_home() -> void:
	connection.leave()
	practice=null
	snapshot={}
	my_id=""
	camera_initialized=false
	pending_actions.clear()
	seen_event=0
	_reset_input()
	home.show()
	lobby.hide()
	hud.hide()
	menu.hide()
	touch.active=false
	touch.queue_redraw()
	message.text=""
	effects.clear()
	feedback.reset()
	for actor in actors.values(): actor.queue_free()
	actors.clear()
	lobby_signature=""

func start_explore() -> void:
	_show_home()
	practice=Practice.new()
	practice.select(selected)
	my_id="explorer"
	yaw=PI
	pitch=0.28
	locked=false
	home.hide()
	hud.show()
	_received(practice.snapshot())

func _create_room() -> void:
	connection.open({"type":"create","name":name_input.text.strip_edges(),"element":selected})

func _join_room() -> void:
	var code:=room_input.text.strip_edges().to_upper()
	if code.length()!=6 or not code.is_valid_hex_number(false):
		_status("Enter the six-character room code from your friend.")
		return
	connection.open({"type":"join","code":code,"name":name_input.text.strip_edges(),"element":selected})

func _copy_invite() -> void:
	var code: String=snapshot.get("code","")
	var invite: String="Element Arena room: "+code+"\nGodot app: https://element-arena-1028298736805.us-central1.run.app/native.html\nBrowser: https://element-arena-1028298736805.us-central1.run.app/?room="+code
	DisplayServer.clipboard_set(invite)
	_status("Invite copied. Friends with the app can enter room "+code+".")

func _received(value: Dictionary) -> void:
	var previous: String=snapshot.get("phase","")
	snapshot=value
	if not practice:
		clock_offset=float(value.now)-Time.get_unix_time_from_system()*1000
	var phase: String=snapshot.phase
	home.hide()
	lobby.visible=phase=="lobby"
	hud.visible=phase!="lobby"
	if phase=="lobby":
		var signature: String=JSON.stringify([snapshot.players,snapshot.host])
		if signature!=lobby_signature:
			lobby_signature=signature
			lobby_title.text="ROOM "+str(snapshot.code)
			var names: PackedStringArray=[]
			for player in snapshot.players:
				names.append("%s  ·  %s%s"%[player.name,str(player.element).to_upper(),"  YOU" if player.id==my_id else ""])
			lobby_roster.text="\n\n".join(names)
			start_button.disabled=snapshot.host!=my_id or snapshot.players.size()<2
			start_button.text="Start match" if snapshot.host==my_id else "Waiting for host"
		message.text="Share the room code with up to three friends."
	else:
		message.text=""
		_update_actors()
		effects.update_state(snapshot)
		_handle_events(snapshot.get("events",[]))
		if previous in ["","lobby"]:
			var me:=_me()
			if not me.is_empty(): yaw=float(me.aim)
			_reset_input()
	_update_hud()

func _me() -> Dictionary:
	for player in snapshot.get("players",[]):
		if player.id==my_id: return player
	return {}

func _handle_events(events: Array) -> void:
	for event in events:
		if int(event.id)<=seen_event: continue
		seen_event=int(event.id)
		if snapshot.get("phase")!="playing": continue
		if event.type=="cast":
			if event.owner==my_id: pending_actions.erase(event.action)
			var actor: Node3D=actors.get(event.owner)
			if actor:
				actor.react_action(event.action)
				sound.play_effect(event.element,event.action,actor.position)
				_cast_feedback(actor,event.action)
		elif event.type=="hit":
			var victim: Node3D=actors.get(event.target)
			if victim:
				victim.react_hit()
				sound.play_effect("hit","hit",victim.position)
			feedback.hit(event.target==my_id,event.owner==my_id)

func _update_actors() -> void:
	var keep: Dictionary={}
	for player in snapshot.get("players",[]):
		keep[player.id]=true
		if actors.has(player.id) and actors[player.id].element!=player.element:
			actors[player.id].queue_free()
			actors.erase(player.id)
		if not actors.has(player.id):
			var actor:=Bender.new()
			actor.element=player.element
			actor.is_local=player.id==my_id
			add_child(actor)
			actors[player.id]=actor
		actors[player.id].update_player(player)
	for id in actors.keys():
		if not keep.has(id):
			actors[id].queue_free()
			actors.erase(id)

func _update_hud() -> void:
	var me:=_me()
	if me.is_empty(): return
	var rows: PackedStringArray=[]
	for player in snapshot.players:
		rows.append("%s  %d HP  ·  %d wins%s"%[player.name,player.health,player.wins,"  YOU" if player.id==my_id else ""])
	roster.text="\n".join(rows)
	vitality.text="%s  ·  %d HP  /  %d CHI"%[str(me.element).to_upper(),me.health,me.energy]
	var phase: String=snapshot.phase
	var remaining: float=maxf(0,(float(snapshot.get("deadline",0))-Time.get_unix_time_from_system()*1000-clock_offset)/1000)
	if practice:
		round_label.text="EXPLORE  ·  1 AIR  /  2 WATER  /  3 EARTH  /  4 FIRE"
		announcement.text=""
	else:
		round_label.text="ROUND %d  ·  %d:%02d  ·  ROOM %s"%[snapshot.round,int(remaining)/60,int(remaining)%60,snapshot.code]
		if phase=="countdown": announcement.text=str(ceili(remaining))
		elif phase=="roundEnd": announcement.text=_player_name(snapshot.get("winner",""))+" wins the round"
		elif phase=="finished": announcement.text=_player_name(snapshot.get("champion",""))+" wins!\nOpen Ⅱ to return to the lobby."
		elif not me.alive: announcement.text="You fell. Watching the remaining benders."
		else: announcement.text=""
	element_switch.visible=practice!=null
	element_switch.text=str(me.element).capitalize()+" ⇄"
	var show_touch: bool=OS.has_feature("mobile") or touch.get_meta("force",false)
	touch.active=show_touch and phase=="playing" and menu.visible==false and me.alive
	touch.visible=show_touch
	ability_hint.visible=not show_touch
	touch.element=me.element
	touch.color=Bender.COLORS.get(me.element,Color.WHITE)
	touch.cooldowns=me.cooldowns
	touch.charge=me.charge
	touch.queue_redraw()

func _player_name(id: Variant) -> String:
	for player in snapshot.get("players",[]):
		if player.id==id: return player.name
	return "Nobody"

func _show_menu() -> void:
	_reset_input()
	lobby_return.visible=not snapshot.is_empty() and not practice and snapshot.get("host","")==my_id
	menu.show()
	_layout()
	touch.active=false
	touch.queue_redraw()

func _close_menu() -> void:
	menu.hide()
	_reset_input()
	if not snapshot.is_empty(): _update_hud()

func _reset_input() -> void:
	queued_action=""
	primary=false
	guard=false
	mouse_look=false
	if touch: touch.reset()
	if feedback: feedback.trauma=0
	if connection: connection.send({"type":"input","x":0,"z":0,"aim":yaw,"primary":false,"block":false})

func _action(action: String) -> void:
	if menu.visible or snapshot.get("phase","")!="playing" or not _me().get("alive",false): return
	if action not in ["primary","heavy","skill","ultimate","dash","jump"]: return
	var cooldown: float=float(_me().cooldowns.get(action,0))
	if action in ["heavy","skill","ultimate","dash"] and cooldown>0.01:
		if cooldown<=0.15:
			queued_action=action
			queued_until=Time.get_ticks_msec()+180
		return
	if practice:
		practice.player.aim=yaw
		if practice.action(action):
			actors[my_id].react_action(action)
			sound.play_effect(practice.element,action,Vector3(practice.player.x,practice.player.y,practice.player.z))
			_cast_feedback(actors[my_id],action)
	else:
		var me:=_me()
		if float(me.cooldowns.get(action,0))>0.01: return
		if action=="ultimate" and float(me.charge)<100: return
		if int(pending_actions.get(action,0))>Time.get_ticks_msec(): return
		pending_actions[action]=Time.get_ticks_msec()+900
		if actors.has(my_id) and float(me.energy)>=6: actors[my_id].anticipate(action)
		connection.send({"type":"action","action":action,"aim":yaw})

func _cast_feedback(actor: Node3D, action: String) -> void:
	effects.gesture(actor,action)
	if actor.is_local and not menu.visible: feedback.cast(action)

func _set_primary(held: bool) -> void:
	var pressed: bool=held and not primary
	primary=held
	if pressed: _action("primary")

func _cycle_target() -> void:
	var candidates: Array=[]
	for player in snapshot.get("players",[]):
		if player.id!=my_id and player.alive and player.connected: candidates.append(player.id)
	if candidates.is_empty():
		locked=false
		return
	var index: int=candidates.find(target_id)
	target_id=candidates[(index+1)%candidates.size()]
	locked=true

func _look(relative: Vector2) -> void:
	locked=false
	yaw-=relative.x*0.005
	pitch=clampf(pitch+relative.y*0.003,0.15,0.62)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouse and event.device==InputEvent.DEVICE_ID_EMULATION: return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.physical_keycode==KEY_ESCAPE:
			if menu.visible: _close_menu()
			else: _show_menu()
			return
		if menu.visible: return
		if practice and event.physical_keycode>=KEY_1 and event.physical_keycode<=KEY_4:
			_select_element(event.physical_keycode-KEY_1)
		var actions: Dictionary={KEY_Q:"heavy",KEY_E:"skill",KEY_R:"ultimate",KEY_SPACE:"jump",KEY_SHIFT:"dash"}
		if actions.has(event.physical_keycode): _action(actions[event.physical_keycode])
		if event.physical_keycode==KEY_TAB: _cycle_target()
	if snapshot.is_empty() or snapshot.get("phase")=="lobby" or menu.visible: return
	if event is InputEventMouseButton:
		if event.button_index==MOUSE_BUTTON_LEFT: _set_primary(event.pressed)
		if event.button_index==MOUSE_BUTTON_RIGHT: guard=event.pressed
		mouse_look=primary or guard
	if event is InputEventMouseMotion and mouse_look:
		_look(event.relative)

func _movement() -> Vector2:
	if menu.visible or not _me().get("alive",false): return Vector2.ZERO
	var x: float=float(Input.is_physical_key_pressed(KEY_D))-float(Input.is_physical_key_pressed(KEY_A))+touch.movement.x
	var forward: float=float(Input.is_physical_key_pressed(KEY_W))-float(Input.is_physical_key_pressed(KEY_S))-touch.movement.y
	return Vector2(sin(yaw)*forward-cos(yaw)*x,cos(yaw)*forward+sin(yaw)*x).limit_length()

func _process(delta: float) -> void:
	home_time+=delta
	if render_budget.step(delta): get_viewport().scaling_3d_scale=render_budget.scale
	if diagnostics_label:
		diagnostics_label.visible=show_diagnostics
		var pixels: Vector2i=render_budget.internal_size()
		var network: String="LOCAL" if practice else ("%d ms RTT"%connection.rtt_ms if connection.rtt_ms>=0 else "CONNECTING")
		diagnostics_label.text="%.0f FPS · p95 %.1f ms · %d×%d · %s"%[render_budget.fps,render_budget.p95_ms,pixels.x,pixels.y,network]
	if snapshot.is_empty() or snapshot.get("phase")=="lobby":
		feedback.active=false
		camera.position=Vector3(sin(home_time*0.04)*28,17,cos(home_time*0.04)*28)
		camera.look_at(Vector3(0,1,0))
		return
	var me:=_me()
	if me.is_empty(): return
	if locked:
		var target: Dictionary={}
		for player in snapshot.players:
			if player.id==target_id and player.alive and player.connected: target=player
		if target.is_empty(): _cycle_target()
		else: yaw=lerp_angle(yaw,atan2(target.x-me.x,target.z-me.z),1-exp(-delta*7))
	var movement:=_movement()
	if practice:
		var previous_primary: float=practice.player.cooldowns.primary
		practice.step(delta,movement,yaw,primary and not menu.visible,guard and not menu.visible)
		if float(practice.player.cooldowns.primary)>previous_primary and primary:
			actors[my_id].react_action("primary")
			sound.play_effect(practice.element,"primary",Vector3(practice.player.x,practice.player.y,practice.player.z))
			_cast_feedback(actors[my_id],"primary")
		snapshot=practice.snapshot()
		_update_actors()
		effects.update_state(snapshot)
	if not queued_action.is_empty():
		if Time.get_ticks_msec()>queued_until or menu.visible or not _me().get("alive",false):
			queued_action=""
		elif float(_me().cooldowns.get(queued_action,0))<=0.01:
			var buffered: String=queued_action
			queued_action=""
			_action(buffered)
	input_time+=delta
	if input_time>=1.0/30:
		input_time=fmod(input_time,1.0/30)
		if not practice: connection.send({"type":"input","x":movement.x,"z":movement.y,"aim":yaw,"primary":primary and not menu.visible,"block":guard and not menu.visible})
		_update_hud()
	var at:=Vector3(me.x,me.get("y",0),me.z)
	if actors.has(my_id):
		at=actors[my_id].position
		actors[my_id].rotation.y=lerp_angle(actors[my_id].rotation.y,yaw,1-exp(-delta*18))
	var opponent: Variant=null
	if locked:
		for player in snapshot.players:
			if player.id==target_id and player.alive: opponent=Vector3(player.x,player.get("y",0),player.z)
	var framing: Dictionary=CombatCamera.solve(at,yaw,pitch,opponent,snapshot.get("walls",[]))
	if not camera_initialized or framing.obstructed:
		camera_base_position=framing.position
		camera_initialized=true
	else:
		camera_base_position=camera_base_position.lerp(framing.position,1-exp(-delta*12))
	camera.position=camera_base_position
	camera.look_at(framing.look)
	camera.position+=camera.basis*feedback.camera_offset()
	camera.fov=lerpf(camera.fov,60+feedback.trauma*2.5,1-exp(-delta*18))
	feedback.active=not menu.visible and snapshot.phase=="playing" and me.alive
	feedback.locked=locked and not target_id.is_empty()
	var aim_at: Vector3=at+Vector3(sin(yaw)*8,1.1,cos(yaw)*8)
	feedback.target_text=""
	if feedback.locked:
		for player in snapshot.players:
			if player.id==target_id:
				aim_at=Vector3(player.x,player.get("y",0)+1.1,player.z)
				feedback.target_text="%s · %d HP"%[player.name,player.health]
	var canvas_to_screen: Transform2D=get_viewport().get_final_transform()*feedback.get_global_transform_with_canvas()
	feedback.aim_point=canvas_to_screen.affine_inverse()*camera.unproject_position(aim_at)
	feedback.targets.clear()
	for player in snapshot.players:
		if player.id==my_id or not player.alive or not player.connected: continue
		var head:=Vector3(player.x,player.get("y",0)+2.25,player.z)
		if camera.is_position_behind(head): continue
		var point: Vector2=canvas_to_screen.affine_inverse()*camera.unproject_position(head)
		if feedback.get_rect().has_point(point):
			feedback.targets.append({"name":player.name,"health":float(player.health),"color":Bender.COLORS[player.element],"point":point})

func _notification(what: int) -> void:
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT:
		_reset_input()
		if render_budget: render_budget.reset_samples()
