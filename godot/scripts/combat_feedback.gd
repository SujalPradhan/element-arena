extends Control

signal haptic_requested(duration: int, amplitude: float)

var motion_enabled: bool=true
var trauma: float=0
var motion_time: float=0

func cast(action: String) -> void:
	if not motion_enabled: return
	var strength: float={"primary":0.18,"heavy":0.65,"skill":0.65,"ultimate":1.0,"dash":0.3,"jump":0.18}.get(action,0.0)
	if strength<=0: return
	trauma=maxf(trauma,strength)
	motion_time=0
	haptic_requested.emit(int(lerpf(10,90,strength)),clampf(strength,0.2,0.8))

func set_motion_enabled(value: bool) -> void:
	motion_enabled=value
	if not value: trauma=0

func camera_offset() -> Vector3:
	var strength: float=trauma*trauma*0.055 if motion_enabled else 0.0
	return Vector3(sin(motion_time*61)*strength,cos(motion_time*47)*strength*0.65,trauma*strength)


var hit_time: float=0
var confirm_time: float=0
var aim_point:=Vector2.ZERO
var locked: bool=false
var target_text: String=""
var active: bool=false
var targets: Array=[]

func _ready() -> void:
	mouse_filter=Control.MOUSE_FILTER_IGNORE
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

func hit(taken: bool, confirmed: bool) -> void:
	if taken: hit_time=0.3
	if confirmed: confirm_time=0.22
	if motion_enabled and (taken or confirmed):
		trauma=maxf(trauma,0.85 if taken else 0.3)
		motion_time=0
		haptic_requested.emit(60 if taken else 18,0.7 if taken else 0.3)

func reset() -> void:
	hit_time=0
	confirm_time=0
	target_text=""
	targets.clear()
	active=false
	trauma=0
	queue_redraw()

func _process(delta: float) -> void:
	motion_time+=delta
	trauma=move_toward(trauma,0,delta*3.8)
	hit_time=maxf(0,hit_time-delta)
	confirm_time=maxf(0,confirm_time-delta)
	queue_redraw()

func _draw() -> void:
	if not active: return
	var font:=ThemeDB.fallback_font
	for target in targets:
		var point: Vector2=target.point
		var width: float=font.get_string_size(target.name,HORIZONTAL_ALIGNMENT_LEFT,-1,15).x
		draw_string(font,point+Vector2(-width/2,-13),target.name,HORIZONTAL_ALIGNMENT_LEFT,-1,15,Color("f3ead6"))
		draw_rect(Rect2(point+Vector2(-48,-6),Vector2(96,5)),Color(0.025,0.06,0.07,0.85))
		draw_rect(Rect2(point+Vector2(-48,-6),Vector2(96*clampf(target.health/100.0,0,1),5)),target.color)
	if hit_time>0:
		var tint:=Color(0.7,0.13,0.08,hit_time*0.5)
		draw_rect(Rect2(0,0,size.x,10),tint)
		draw_rect(Rect2(0,size.y-10,size.x,10),tint)
		draw_rect(Rect2(0,0,10,size.y),tint)
		draw_rect(Rect2(size.x-10,0,10,size.y),tint)
	var color:=Color("f4ce83") if confirm_time>0 else Color(0.8,0.92,0.85,0.75)
	if locked:
		draw_arc(aim_point,19,0,TAU,40,color,1.2,true)
	else:
		for direction in [Vector2.LEFT,Vector2.RIGHT,Vector2.UP,Vector2.DOWN]:
			draw_line(aim_point+direction*5,aim_point+direction*10,color,1.2,true)
	if confirm_time>0:
		for x in [-1,1]:
			for y in [-1,1]:
				draw_line(aim_point+Vector2(x,y)*12,aim_point+Vector2(x,y)*18,color,2,true)
