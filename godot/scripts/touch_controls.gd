extends Control

signal ability(action: String)
signal look_dragged(relative: Vector2)
signal primary_changed(held: bool)
signal guard_changed(held: bool)

var movement := Vector2.ZERO
var active: bool = false
var stick_finger: int = -1
var look_finger: int = -1
var held_fingers: Dictionary = {}
var cooldowns: Dictionary = {}
var charge: float = 100.0
var element: String = "air"
var color := Color("cce4d4")
const ACTIONS := ["primary","heavy","skill","dash","jump","ultimate","guard"]
const NAMES := {"air":["CAST","CYCLONE","UPDRAFT"],"water":["CAST","LANCE","TIDE"],"earth":["CAST","BARRAGE","WALL"],"fire":["CAST","LIGHTNING","FLAME"]}

func _ready() -> void:
	mouse_filter=Control.MOUSE_FILTER_IGNORE
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

func stick_center() -> Vector2:
	return Vector2(118,size.y-126)

func action_center(index: int) -> Vector2:
	var points := [Vector2(-105,-126),Vector2(-210,-195),Vector2(-306,-126),Vector2(-210,-56),Vector2(-306,-250),Vector2(-105,-278),Vector2(-402,-56)]
	return size+points[index]

func reset() -> void:
	movement=Vector2.ZERO
	stick_finger=-1
	look_finger=-1
	held_fingers.clear()
	primary_changed.emit(false)
	guard_changed.emit(false)
	queue_redraw()

func _input(event: InputEvent) -> void:
	if not active:
		return
	if event is InputEventScreenTouch:
		if event.pressed:
			for i in ACTIONS.size():
				if event.position.distance_to(action_center(i))<43:
					var action: String=ACTIONS[i]
					held_fingers[event.index]=action
					if action=="primary": primary_changed.emit(true)
					elif action=="guard": guard_changed.emit(true)
					else: ability.emit(action)
					get_viewport().set_input_as_handled()
					return
			if event.position.x<size.x*0.38 and event.position.y>size.y*0.45 and stick_finger<0:
				stick_finger=event.index
				movement=((event.position-stick_center())/64).limit_length()
				get_viewport().set_input_as_handled()
			elif event.position.x>size.x*0.4 and event.position.y>80 and look_finger<0:
				look_finger=event.index
		else:
			if event.index==stick_finger:
				stick_finger=-1
				movement=Vector2.ZERO
			if event.index==look_finger:
				look_finger=-1
			var action: String=held_fingers.get(event.index,"")
			held_fingers.erase(event.index)
			if action=="primary": primary_changed.emit(held_fingers.values().has("primary"))
			if action=="guard": guard_changed.emit(held_fingers.values().has("guard"))
		queue_redraw()
	if event is InputEventScreenDrag:
		if event.index==stick_finger:
			movement=((event.position-stick_center())/64).limit_length()
			queue_redraw()
		if event.index==look_finger or held_fingers.get(event.index,"") in ["primary","guard"]:
			look_dragged.emit(event.relative)

func _draw() -> void:
	if not active:
		return
	var font := ThemeDB.fallback_font
	draw_circle(stick_center(),70,Color(0.04,0.11,0.14,0.5))
	draw_arc(stick_center(),70,0,TAU,64,Color(0.75,0.83,0.76,0.5),1.5,true)
	draw_circle(stick_center()+movement*45,28,Color(0.65,0.8,0.73,0.35))
	for i in ACTIONS.size():
		var center := action_center(i)
		var action: String=ACTIONS[i]
		draw_circle(center,39,Color(0.03,0.09,0.12,0.72))
		draw_arc(center,39,0,TAU,48,Color(color,0.65),1.5,true)
		var label: String=NAMES[element][i] if i<3 else ["DODGE","JUMP","ULTIMATE","GUARD"][i-3]
		var cd: float=cooldowns.get(action,0)
		if cd>0.05:
			label="%.1f"%cd
		elif action=="ultimate" and charge<100:
			label="%d%%"%charge
		var width: float=font.get_string_size(label,HORIZONTAL_ALIGNMENT_LEFT,-1,16).x
		draw_string(font,center+Vector2(-width/2,5),label,HORIZONTAL_ALIGNMENT_LEFT,-1,16,color)

func _notification(what: int) -> void:
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT:
		reset()
