extends Node3D

var enabled: bool=true
var voices: Array[AudioStreamPlayer3D]=[]
var clips: Dictionary={}
var next_voice: int=0

func _ready() -> void:
	for name in ["air","water","earth","fire","lightning","hit"]:
		clips[name]=load("res://assets/audio/"+name+".wav")
	for i in 8:
		var voice:=AudioStreamPlayer3D.new()
		voice.volume_db=-12
		voice.max_distance=38
		voice.unit_size=8
		add_child(voice)
		voices.append(voice)

func play_effect(element: String, action: String, at: Vector3) -> void:
	if not enabled or voices.is_empty(): return
	var key: String="lightning" if element=="fire" and action=="heavy" else element
	if not clips.has(key): return
	var voice:=voices[next_voice]
	next_voice=(next_voice+1)%voices.size()
	voice.stop()
	voice.stream=clips[key]
	voice.position=at
	voice.pitch_scale=0.78 if action in ["heavy","ultimate"] else 1.0
	voice.play()

func set_enabled(value: bool) -> void:
	enabled=value
	if not enabled:
		for voice in voices: voice.stop()
