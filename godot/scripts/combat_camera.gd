extends RefCounted

static func solve(player: Vector3, yaw: float, pitch: float, opponent: Variant=null, walls: Array=[]) -> Dictionary:
	var forward:=Vector3(sin(yaw),0,cos(yaw))
	var right:=Vector3(cos(yaw),0,-sin(yaw))
	var distance: float=5.6
	var look:=player+forward*1.9+Vector3.UP*1.35
	if opponent is Vector3:
		var gap: float=player.distance_to(opponent)
		distance+=clampf((gap-8)*0.12,0,1.4)
		look=player.lerp(opponent,0.22)+Vector3.UP*1.3
	var desired:=player-forward*distance+right*0.65+Vector3.UP*(1.35+tan(clampf(pitch,0.15,0.62))*distance)
	var origin:=player+Vector3.UP*1.25
	var obstacles: Array=[]
	for i in 8:
		obstacles.append({"at":Vector2(sin(i*TAU/8)*14.5,cos(i*TAU/8)*14.5),"radius":1.25,"height":7.6})
	for wall in walls:
		obstacles.append({"at":Vector2(wall.x,wall.z),"radius":float(wall.get("radius",2))+0.25,"height":3.3})
	var fraction: float=1.0
	var segment:=Vector2(desired.x-origin.x,desired.z-origin.z)
	var length_squared: float=segment.length_squared()
	if length_squared>0.0001:
		for obstacle in obstacles:
			var offset: Vector2=Vector2(origin.x,origin.z)-obstacle.at
			var b: float=2*offset.dot(segment)
			var c: float=offset.length_squared()-float(obstacle.radius)*float(obstacle.radius)
			var discriminant: float=b*b-4*length_squared*c
			if discriminant<0: continue
			var entry: float=(-b-sqrt(discriminant))/(2*length_squared)
			if entry<=0 or entry>=fraction: continue
			var height: float=lerpf(origin.y,desired.y,entry)
			if height>=0 and height<=float(obstacle.height): fraction=maxf(0.18,entry-0.05)
	return {"position":origin.lerp(desired,fraction),"look":look,"obstructed":fraction<1.0}
