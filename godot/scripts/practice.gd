extends RefCounted

var element: String="air"
var player: Dictionary={}
var projectiles: Array=[]
var effects: Array=[]
var walls: Array=[]
var zones: Array=[]
var sequence: int=0
var vertical_velocity: float=0
var dash_velocity:=Vector2.ZERO
const COOLDOWNS: Dictionary={"primary":0.42,"heavy":3.2,"skill":7.0,"dash":1.5,"ultimate":12.0}

func _init() -> void:
	respawn()

func respawn() -> void:
	player={"id":"explorer","name":"Explorer","element":element,"slot":0,"x":3.0,"z":6.0,"y":0.0,"aim":PI,"health":100.0,"energy":100.0,"charge":100.0,"alive":true,"connected":true,"wins":0,"attack":0.0,"blocking":false,"cooldowns":{"primary":0.0,"heavy":0.0,"skill":0.0,"dash":0.0,"ultimate":0.0}}
	vertical_velocity=0
	dash_velocity=Vector2.ZERO

func select(value: String) -> void:
	if not value in ["air","water","earth","fire"]:
		return
	element=value
	player.element=value
	for key in player.cooldowns:
		player.cooldowns[key]=0.0

func action(value: String) -> bool:
	if value=="jump":
		if float(player.y)>0.01: return false
		vertical_velocity=7.2
		return true
	if not COOLDOWNS.has(value) or float(player.cooldowns[value])>0:
		return false
	player.cooldowns[value]=COOLDOWNS[value]
	player.attack=0.45
	var dir:=Vector2(sin(player.aim),cos(player.aim))
	if value=="dash":
		dash_velocity=dir*24
	elif value=="primary":
		_projectile("primary",dir)
	elif value=="heavy":
		if element=="fire":
			_effect("lightning",{"tx":player.x+dir.x*25,"tz":player.z+dir.y*25,"life":0.32,"maxLife":0.32})
		elif element=="earth":
			for i in range(-1,2): _projectile("rock",dir.rotated(i*0.15))
		else:
			_projectile("ice" if element=="water" else "cyclone",dir)
	elif value=="skill":
		if element=="earth":
			walls.append({"id":_id(),"element":"earth","x":player.x+dir.x*3,"z":player.z+dir.y*3,"aim":player.aim,"life":6.0,"maxLife":6.0})
		elif element=="water":
			for i in range(-3,4): _projectile("ice",dir.rotated(i*0.18))
		elif element=="air":
			vertical_velocity=10
			_effect("nova",{"radius":5,"life":0.9,"maxLife":0.9})
		else:
			_effect("flame",{"radius":4,"life":2.5,"maxLife":2.5})
	else:
		_effect("ultimate",{"radius":8,"life":2.0,"maxLife":2.0})
		for i in 12:
			_projectile("rock" if element=="earth" else "primary",Vector2(sin(i*TAU/12),cos(i*TAU/12)))
	return true

func _id() -> int:
	sequence+=1
	return sequence

func _effect(kind: String, extra: Dictionary) -> void:
	var effect: Dictionary={"id":_id(),"type":kind,"element":element,"x":player.x,"y":0.1,"z":player.z,"life":1.0,"maxLife":1.0}
	effect.merge(extra,true)
	effects.append(effect)

func _projectile(kind: String, dir: Vector2) -> void:
	var speed: float=9.0 if kind=="cyclone" else 23.0
	projectiles.append({"id":_id(),"kind":kind,"element":element,"x":player.x+dir.x*1.1,"z":player.z+dir.y*1.1,"y":player.y+1.1,"vx":dir.x*speed,"vz":dir.y*speed,"life":2.0})

func step(delta: float, movement: Vector2, aim: float, primary: bool, guard: bool) -> void:
	var dt: float=minf(delta,0.05)
	player.aim=aim
	player.blocking=guard
	if primary: action("primary")
	var speed: float=7.3 if element=="air" else 6.5
	player.x+=(movement.x*speed+dash_velocity.x)*dt
	player.z+=(movement.y*speed+dash_velocity.y)*dt
	dash_velocity=dash_velocity.move_toward(Vector2.ZERO,65*dt)
	vertical_velocity-=18*dt
	player.y=maxf(0,float(player.y)+vertical_velocity*dt)
	if float(player.y)==0: vertical_velocity=maxf(vertical_velocity,0)
	player.attack=maxf(0,float(player.attack)-dt)
	for key in player.cooldowns:
		player.cooldowns[key]=maxf(0,float(player.cooldowns[key])-dt)
	for i in 8:
		var center:=Vector2(sin(i*TAU/8)*14.5,cos(i*TAU/8)*14.5)
		var at:=Vector2(player.x,player.z)
		var difference:=at-center
		if difference.length()<1.35:
			at=center+difference.normalized()*1.35
			player.x=at.x
			player.z=at.y
	if Vector2(player.x,player.z).length()>17.7:
		respawn()
	for list in [projectiles,effects,walls,zones]:
		for i in range(list.size()-1,-1,-1):
			var item: Dictionary=list[i]
			item.life-=dt
			if list==projectiles:
				item.x+=item.vx*dt
				item.z+=item.vz*dt
			if item.life<=0: list.remove_at(i)

func snapshot() -> Dictionary:
	return {"mode":"explore","phase":"playing","code":"EXPLORE","host":"","round":0,"now":Time.get_unix_time_from_system()*1000,"deadline":0,"players":[player],"projectiles":projectiles,"walls":walls,"zones":zones,"effects":effects,"events":[]}
