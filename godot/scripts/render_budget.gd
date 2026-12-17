extends RefCounted

var native_size:=Vector2(1280,720)
var nominal_scale: float=1
var minimum_scale: float=0.5
var scale: float=1
var target_fps: int=60
var adaptive: bool=false
var high_quality: bool=false
var fps: float=0
var p95_ms: float=0
var samples: Array[float]=[]
var elapsed: float=0
var warmup: float=0
var slow_windows: int=0
var fast_windows: int=0

func configure(dimensions: Vector2, high: bool, adaptive_enabled: bool, target: int=60) -> void:
	native_size=Vector2(maxf(1,dimensions.x),maxf(1,dimensions.y))
	var maximum:=Vector2(1920,1080) if high else Vector2(1280,720)
	nominal_scale=clampf(minf(maximum.x/native_size.x,maximum.y/native_size.y),0.25,1)
	minimum_scale=minf(nominal_scale,maxf(0.25,(1280.0 if high else 960.0)/native_size.x))
	scale=nominal_scale
	adaptive=adaptive_enabled
	high_quality=high
	target_fps=30 if target==30 else 60
	reset_samples()

func reset_samples() -> void:
	samples.clear()
	elapsed=0
	warmup=0
	slow_windows=0
	fast_windows=0

func step(delta: float) -> bool:
	if delta<=0 or delta>0.5:
		reset_samples()
		return false
	warmup+=delta
	if warmup<3: return false
	samples.append(delta)
	elapsed+=delta
	if elapsed<1.0: return false
	samples.sort()
	p95_ms=samples[mini(samples.size()-1,int(samples.size()*0.95))]*1000
	fps=samples.size()/elapsed
	samples.clear()
	elapsed=0
	if not adaptive: return false
	var budget: float=1000.0/target_fps
	slow_windows=slow_windows+1 if p95_ms>budget*1.3 else 0
	fast_windows=fast_windows+1 if p95_ms<budget*1.1 else 0
	var before: float=scale
	if slow_windows>=2:
		scale=maxf(minimum_scale,scale-0.06)
		slow_windows=0
		fast_windows=0
	elif fast_windows>=10:
		scale=minf(nominal_scale,scale+0.03)
		fast_windows=0
	return not is_equal_approx(before,scale)

func internal_size() -> Vector2i:
	return Vector2i(roundi(native_size.x*scale),roundi(native_size.y*scale))
