extends SkeletonModifier3D

const SIDES:=["Left","Right"]
const PROFILES:={
 "fire":{"width":0.16,"front":0.15,"back":0.13,"crouch":0.045,"cadence":1.9,"lift":0.10},
 "water":{"width":0.14,"front":0.10,"back":0.07,"crouch":0.015,"cadence":1.65,"lift":0.09},
 "air":{"width":0.13,"front":0.04,"back":0.04,"crouch":0.008,"cadence":1.8,"lift":0.14},
 "earth":{"width":0.23,"front":0.09,"back":0.08,"crouch":0.13,"cadence":1.7,"lift":0.075}
}

var actor: Node3D
var profile: Dictionary
var knee_pole: Array[Vector3]=[Vector3.FORWARD,Vector3.FORWARD]
var knee_initialized: Array[bool]=[false,false]
var phase: float=0
var weight: float=1
var hips: int
var spine: Array=[]
var thigh: Array=[]
var shin: Array=[]
var foot: Array=[]
var toe: Array=[]
var thigh_length: Array=[]
var shin_length: Array=[]
var rest_basis: Dictionary={}
var rest_hips: Vector3
var ankle_height: float
var planted: Array=[true,true]
var plant: Array=[Vector3.ZERO,Vector3.ZERO]
var plant_yaw: Array=[0.0,0.0]
var swing_from: Array=[Vector3.ZERO,Vector3.ZERO]
var swing_from_yaw: Array=[0.0,0.0]
var swing_time: Array=[0.0,0.0]
var swing_duration: Array=[0.3,0.3]
var swing_height: Array=[0.1,0.1]
var target: Array=[Vector3.ZERO,Vector3.ZERO]
var target_yaw: Array=[0.0,0.0]
var heel: Array=[0.0,0.0]
var swing_from_heel: Array=[0.0,0.0]
var swing_offset: Array=[Vector3.ZERO,Vector3.ZERO]
var swing_gait: Array=[false,false]
var stance_age: Array=[1.0,1.0]
var velocity:=Vector3.ZERO
var last_origin:=Vector3.ZERO
var initialized: bool=false
var lower_yaw: float=0
var crouch: float=0
var reach_drop: float=0
var bob: float=0
var sway: float=0
var hit_weight: float=0
var moving: bool=false
var release: float=1
var held: Dictionary={}
var output: Dictionary={}
var in_full_body: bool=false
var legs: Array=[]
var touched: Array=[]
var animated: Dictionary={}

func _ready() -> void:
	var skeleton: Skeleton3D=get_skeleton()
	profile=PROFILES[actor.element]
	hips=skeleton.find_bone("Hips")
	for bone in ["Spine","Spine1","Spine2"]: spine.append(skeleton.find_bone(bone))
	for side in SIDES:
		thigh.append(skeleton.find_bone(side+"UpLeg"))
		shin.append(skeleton.find_bone(side+"Leg"))
		foot.append(skeleton.find_bone(side+"Foot"))
		toe.append(skeleton.find_bone(side+"ToeBase"))
	legs=thigh+shin+foot+toe
	touched=[hips]+spine+legs
	for bone in touched:
		rest_basis[bone]=skeleton.get_bone_global_rest(bone).basis.orthonormalized()
	for i in 2:
		thigh_length.append(skeleton.get_bone_rest(shin[i]).origin.length())
		shin_length.append(skeleton.get_bone_rest(foot[i]).origin.length())
	rest_hips=skeleton.get_bone_global_rest(hips).origin
	ankle_height=(skeleton.get_bone_global_rest(foot[0]).origin.y+skeleton.get_bone_global_rest(foot[1]).origin.y)*0.5

func _stance(side: int, guard: bool, idle: bool) -> Vector3:
	var sign: float=1.0 if side==0 else -1.0
	if idle:
		var width: float=float(profile.width)+(0.02 if guard else 0.0)
		return Vector3(sign*width,0,float(profile.front) if side==0 else -float(profile.back))
	return Vector3(sign*maxf(float(profile.width),0.18),0,0)

func _stance_yaw(side: int, idle: bool) -> float:
	if idle: return deg_to_rad(14) if side==0 else deg_to_rad(-34)
	return deg_to_rad(7) if side==0 else deg_to_rad(-7)

func _world_to_skeleton() -> Transform3D:
	return get_skeleton().global_transform.affine_inverse()

func _facing() -> float:
	var forward: Vector3=get_skeleton().global_transform.basis.z
	return atan2(forward.x,forward.z)

func _ground() -> float:
	return get_skeleton().global_position.y

func _place(side: int, yaw: float, offset: Vector3, lead: Vector3) -> Vector3:
	var origin: Vector3=get_skeleton().global_position
	return Vector3(origin.x,_ground()+ankle_height,origin.z)+offset.rotated(Vector3.UP,yaw)+lead

func _reset_feet() -> void:
	var facing: float=_facing()
	for i in 2:
		planted[i]=true
		knee_initialized[i]=false
		plant_yaw[i]=facing+_stance_yaw(i,true)
		plant[i]=_place(i,facing,_stance(i,false,true),Vector3.ZERO)
	initialized=true

func _gait(speed: float, guard: bool) -> Dictionary:
	var cadence: float=clampf(float(profile.cadence)+0.24*speed,1.9,3.4)
	if guard: cadence=maxf(cadence*1.3,2.8)
	var cycle: float=2.0/cadence
	var contact: float=lerpf(0.62,0.92,smoothstep(2.5,6.0,speed))
	var duty: float=clampf(contact/maxf(speed*cycle,0.01),0.24,0.62)
	return {"cycle":cycle,"duty":duty,"height":lerpf(float(profile.lift),0.23,smoothstep(2.0,6.5,speed))*(0.6 if guard else 1.0)}

func _process_modification_with_delta(delta: float) -> void:
	var skeleton: Skeleton3D=get_skeleton()
	if not actor or not skeleton: return
	var dt: float=minf(delta,0.05)
	var origin: Vector3=skeleton.global_position
	if not initialized or origin.distance_to(last_origin)>2.5:
		last_origin=origin
		_reset_feet()
	if dt>0: velocity=velocity.lerp((origin-last_origin)/dt,1-exp(-dt*20))
	last_origin=origin
	var full_clip: bool=actor.current_clip!="hit" and actor.uses_full_body_motion()
	var full_body: bool=full_clip or origin.y>0.05
	weight=move_toward(weight,0.0 if full_body else 1.0,dt/(0.12 if full_body else 0.2))
	if full_clip!=in_full_body:
		in_full_body=not in_full_body
		held=output.duplicate()
		release=0
	else:
		release=move_toward(release,1.0,dt/0.22)
	for bone in touched: animated[bone]=skeleton.get_bone_pose(bone)
	influence=1
	hit_weight=move_toward(hit_weight,1.0 if actor.current_clip=="hit" else 0.0,dt/0.1)
	if weight<=0.001:
		_follow_animation(skeleton)
		_blend(skeleton)
		return
	var flat:=Vector3(velocity.x,0,velocity.z)
	var speed: float=flat.length()
	var guard: bool=actor.data.get("blocking",false)
	var facing: float=_facing()
	var was_moving: bool=moving
	moving=speed>(0.3 if was_moving else 0.55)
	var gait: Dictionary=_gait(speed,guard)
	var travel_yaw: float=0
	if moving:
		var relative: float=wrapf(atan2(flat.x,flat.z)-facing,-PI,PI)
		travel_yaw=clampf(relative,-deg_to_rad(30),deg_to_rad(30)) if absf(relative)<deg_to_rad(112) else wrapf(relative-PI,-PI,PI)*0.45
	var idle_yaw: float=0.0 if moving else -deg_to_rad(12)
	var yaw_step: float=wrapf(lerp_angle(lower_yaw,travel_yaw+idle_yaw,1-exp(-dt*9))-lower_yaw,-PI,PI)
	lower_yaw+=clampf(yaw_step,-dt*deg_to_rad(300),dt*deg_to_rad(300))
	var leg_heading: float=facing+lower_yaw
	if moving and not was_moving:
		var forward: Vector3=flat.normalized()
		var behind: int=0 if (plant[0]-origin).dot(forward)<(plant[1]-origin).dot(forward) else 1
		if absf(wrapf(atan2(flat.x,flat.z)-facing,-PI,PI))>deg_to_rad(55) and absf(wrapf(atan2(flat.x,flat.z)-facing,-PI,PI))<deg_to_rad(125): behind=1-behind
		if planted[behind]: phase=fposmod(gait.duty-0.5*behind-0.001,1.0)
	if moving:
		var previous_phase: float=phase
		phase=fposmod(phase+dt/gait.cycle,1.0)
		for i in 2:
			var local: float=fposmod(phase+0.5*i,1.0)
			var before: float=fposmod(previous_phase+0.5*i,1.0)
			var crossed: bool=local>=gait.duty and (before<gait.duty or before>local)
			var late: bool=local>=gait.duty and local<0.9
			var lift: bool=planted[i] and (crossed or late) and stance_age[i]>0.05
			if lift: _lift(i,(1-gait.duty)*gait.cycle,gait.height,true)
	else:
		var worst: int=-1
		var worst_error: float=0
		for i in 2:
			if not planted[i] or not planted[1-i]: continue
			var desired: Vector3=_place(i,facing,_stance(i,guard,true),Vector3.ZERO)
			var error: float=Vector2(desired.x-plant[i].x,desired.z-plant[i].z).length()/0.2+absf(wrapf(facing+_stance_yaw(i,true)-plant_yaw[i],-PI,PI))/deg_to_rad(40)
			if error>1 and error>worst_error:
				worst=i
				worst_error=error
		if worst>=0: _lift(worst,0.26,0.08,false)
	for i in 2:
		if planted[i]:
			plant[i].y=_ground()+ankle_height
			stance_age[i]+=dt
			heel[i]=move_toward(heel[i],0.0,dt*3)
			if moving:
				var local: float=fposmod(phase+0.5*i,1.0)
				var push: float=smoothstep(gait.duty*0.55,gait.duty,local)*deg_to_rad(26)*minf(speed/2.0,1.0) if local<gait.duty else heel[i]
				heel[i]=move_toward(heel[i],push,dt*deg_to_rad(420))
			continue
		var duration: float=maxf((1-gait.duty)*gait.cycle,0.12) if moving and swing_gait[i] else swing_duration[i]
		swing_time[i]=minf(swing_time[i]+dt/duration,1.0)
		var s: float=swing_time[i]
		var remaining: float=(1-s)*duration
		var heading: float=leg_heading if moving else facing
		var landing: Vector3=_stance(i,guard,not moving).rotated(Vector3.UP,heading)
		if moving: landing+=flat*gait.duty*gait.cycle*0.45
		var body:=Vector3(origin.x,_ground()+ankle_height,origin.z)
		target[i]=body+landing+flat*remaining
		target_yaw[i]=(leg_heading+_stance_yaw(i,false)) if moving else (facing+_stance_yaw(i,true))
		var eased: float=s*s*s*(s*(s*6-15)+10)
		var position: Vector3=body+swing_offset[i].lerp(landing,eased)
		position=swing_from[i].lerp(position,smoothstep(0.0,0.3,s))
		position=position.lerp(target[i],smoothstep(0.5,1.0,s))
		position.y=_ground()+ankle_height+swing_height[i]*pow(sin(PI*s),0.85)*(1.15-0.3*s)
		if moving:
			var local_motion: Vector3=flat.rotated(Vector3.UP,-facing)
			if absf(local_motion.x)>absf(local_motion.z)*1.2:
				var left_axis:=Vector3(cos(facing),0,-sin(facing))
				var sign: float=1.0 if i==0 else -1.0
				var gap: float=(position-Vector3(plant[1-i])).dot(left_axis)*sign
				if gap<0.24: position+=left_axis*sign*(0.24-gap)
		plant[i]=position
		var turn: float=wrapf(lerp_angle(swing_from_yaw[i],target_yaw[i],eased)-plant_yaw[i],-PI,PI)
		plant_yaw[i]+=clampf(turn,-dt*deg_to_rad(480),dt*deg_to_rad(480))
		heel[i]=lerpf(swing_from_heel[i],deg_to_rad(-12)*(1.0 if moving else 0.25),smoothstep(0.0,0.85,s))
		if s>=1:
			planted[i]=true
			stance_age[i]=0
			plant[i].y=_ground()+ankle_height
	_pose(skeleton,dt,speed,guard,gait)
	_blend(skeleton)

func _blend(skeleton: Skeleton3D) -> void:
	var settle: float=smoothstep(0.0,1.0,release)
	for bone in animated:
		var pose: Transform3D=animated[bone].interpolate_with(skeleton.get_bone_pose(bone),weight)
		if settle<1 and (bone in legs or bone==hips) and held.has(bone): pose=held[bone].interpolate_with(pose,settle)
		skeleton.set_bone_pose(bone,pose)
		output[bone]=pose
	if skeleton.global_position.y<=0.05:
		var lowest: float=0
		for i in 2:
			var ankle: Transform3D=skeleton.get_bone_global_pose(foot[i])
			var tip: Transform3D=skeleton.get_bone_global_pose(toe[i])
			var rest_tip: Transform3D=skeleton.get_bone_global_rest(toe[i])
			var ball: Vector3=tip.origin+tip.basis.y.normalized()*0.06
			var rest_ball: Vector3=rest_tip.origin+rest_tip.basis.y.normalized()*0.06
			lowest=minf(lowest,minf(ankle.origin.y-ankle_height,minf(tip.origin.y-rest_tip.origin.y,ball.y-rest_ball.y)))
		if lowest<-0.0005:
			var pose: Transform3D=skeleton.get_bone_global_pose(hips)
			pose.origin.y-=lowest
			skeleton.set_bone_global_pose(hips,pose)
			output[hips]=skeleton.get_bone_pose(hips)

func _lift(side: int, duration: float, height: float, gait: bool) -> void:
	var origin: Vector3=get_skeleton().global_position
	planted[side]=false
	swing_gait[side]=gait
	swing_offset[side]=Vector3(plant[side].x-origin.x,0,plant[side].z-origin.z)
	swing_time[side]=0
	swing_duration[side]=maxf(duration,0.12)
	swing_height[side]=height
	swing_from[side]=plant[side]
	swing_from_yaw[side]=plant_yaw[side]
	swing_from_heel[side]=heel[side]

func _follow_animation(skeleton: Skeleton3D) -> void:
	var to_world: Transform3D=skeleton.global_transform
	for i in 2:
		var ankle: Vector3=to_world*skeleton.get_bone_global_pose(foot[i]).origin
		plant[i]=Vector3(ankle.x,_ground()+ankle_height,ankle.z)
		var forward: Vector3=to_world.basis*(skeleton.get_bone_global_pose(foot[i]).basis*(rest_basis[foot[i]].inverse()*Vector3.FORWARD*-1))
		plant_yaw[i]=atan2(forward.x,forward.z)
		planted[i]=true
		heel[i]=0

func _yaw_about_up(basis: Basis, angle: float) -> Basis:
	return Basis(Vector3.UP,angle)*basis

func _pose(skeleton: Skeleton3D, dt: float, speed: float, guard: bool, gait: Dictionary) -> void:
	var to_local: Transform3D=_world_to_skeleton()
	var facing: float=_facing()
	var hips_pose: Transform3D=skeleton.get_bone_global_pose(hips)
	var target_crouch: float=float(profile.crouch)+(0.025 if guard else 0.0)+ (0.02 if moving else 0.0)
	crouch=lerpf(crouch,target_crouch,1-exp(-dt*8))
	var bob_target: float=0
	var sway_target: float=0
	if moving:
		var support: float=-1
		for i in 2:
			var local: float=fposmod(phase+0.5*i,1.0)
			if local<gait.duty:
				bob_target=minf(bob_target,-sin(PI*local/gait.duty)*lerpf(0.02,0.045,smoothstep(2.0,6.0,speed)))
				support=i
		if support<0: bob_target=0.025*smoothstep(3.0,6.0,speed)*sin(PI*fposmod(phase*2,1.0))
		else: sway_target=(1.0 if support==0 else -1.0)*lerpf(0.03,0.012,smoothstep(1.5,5.0,speed))
	else:
		var center: Vector3=to_local*((plant[0]+plant[1])*0.5)
		sway_target=center.x*0.35
	bob=lerpf(bob,bob_target,1-exp(-dt*18))
	sway=lerpf(sway,sway_target,1-exp(-dt*10))
	var animated_y: float=hips_pose.origin.y
	hips_pose.origin.y=lerpf(rest_hips.y,animated_y,hit_weight)-crouch+bob-reach_drop
	hips_pose.origin+=Vector3(sway,0,0).rotated(Vector3.UP,lower_yaw if moving else 0.0)
	if not moving: hips_pose.origin.z+=-0.025
	var hip_turn: float=lower_yaw*0.62
	hips_pose.basis=_yaw_about_up(hips_pose.basis,hip_turn)
	skeleton.set_bone_global_pose(hips,hips_pose)
	var shares: Array=[0.45,0.3,0.25]
	for index in spine.size():
		var pose: Transform3D=skeleton.get_bone_global_pose(spine[index])
		pose.basis=_yaw_about_up(pose.basis,-hip_turn*shares[index])
		skeleton.set_bone_global_pose(spine[index],pose)
	var needed_drop: float=0
	for i in 2:
		var hip_joint: Vector3=skeleton.get_bone_global_pose(thigh[i]).origin
		var ankle: Vector3=_ankle(i,to_local)
		var reach: float=(thigh_length[i]+shin_length[i])*0.965
		var horizontal: float=Vector2(ankle.x-hip_joint.x,ankle.z-hip_joint.z).length()
		var vertical: float=hip_joint.y-ankle.y
		if horizontal<reach and planted[i]:
			needed_drop=maxf(needed_drop,vertical-sqrt(reach*reach-horizontal*horizontal))
	reach_drop=lerpf(reach_drop,maxf(needed_drop,0),1-exp(-dt*(30 if needed_drop>reach_drop else 6)))
	for i in 2:
		_solve_leg(skeleton,i,_ankle(i,to_local),to_local.basis*Vector3(sin(plant_yaw[i]),0,cos(plant_yaw[i])),plant_yaw[i]-facing,dt)

func _ankle(side: int, to_local: Transform3D) -> Vector3:
	var ankle: Vector3=plant[side]
	if heel[side]>0.001:
		var forward:=Vector3(sin(plant_yaw[side]),0,cos(plant_yaw[side]))
		var ball: Vector3=ankle+forward*0.12-Vector3(0,ankle_height,0)
		var arm: Vector3=ankle-ball
		ankle=ball+arm.rotated(forward.cross(Vector3.UP).normalized(),-heel[side])
	return to_local*ankle

func _frame(direction: Vector3, hinge: Vector3) -> Basis:
	var y: Vector3=direction.normalized()
	var x: Vector3=(hinge-y*hinge.dot(y)).normalized()
	return Basis(x,y,x.cross(y))

func _solve_leg(skeleton: Skeleton3D, i: int, ankle: Vector3, heading: Vector3, yaw: float, dt: float) -> void:
	var hip_joint: Vector3=skeleton.get_bone_global_pose(thigh[i]).origin
	var a: float=thigh_length[i]
	var b: float=shin_length[i]
	var to_ankle: Vector3=ankle-hip_joint
	var full: float=a+b
	var soft: float=full*0.975
	var distance: float=to_ankle.length()
	if distance>soft: distance=soft+(full-soft)*(1-exp(-(distance-soft)/(full-soft)))
	distance=clampf(distance,absf(a-b)+0.01,full*0.9995)
	var direction: Vector3=to_ankle.normalized()
	var outward: Vector3=Vector3.UP.cross(heading).normalized()*(0.35 if i==0 else -0.35)
	var pole: Vector3=heading.normalized()+outward
	pole=(pole-direction*pole.dot(direction)).normalized()
	if knee_initialized[i]:
		var previous: Vector3=knee_pole[i]-direction*knee_pole[i].dot(direction)
		if previous.length_squared()>0.0001:
			previous=previous.normalized()
			var turn: float=previous.signed_angle_to(pole,direction)
			pole=previous.rotated(direction,clampf(turn,-dt*TAU,dt*TAU)).normalized()
	knee_pole[i]=pole
	knee_initialized[i]=true
	var along: float=(a*a-b*b+distance*distance)/(2*distance)
	var height: float=sqrt(maxf(a*a-along*along,0))
	var knee: Vector3=hip_joint+direction*along+pole*height
	var end: Vector3=hip_joint+direction*distance
	var hinge: Vector3=pole.cross(direction).normalized()
	var rest_thigh: Basis=rest_basis[thigh[i]]
	var rest_shin: Basis=rest_basis[shin[i]]
	var thigh_basis: Basis=_frame(knee-hip_joint,hinge)*_frame(rest_thigh.y,Vector3.RIGHT).inverse()*rest_thigh
	skeleton.set_bone_global_pose(thigh[i],Transform3D(thigh_basis,hip_joint))
	var shin_basis: Basis=_frame(end-knee,hinge)*_frame(rest_shin.y,Vector3.RIGHT).inverse()*rest_shin
	skeleton.set_bone_global_pose(shin[i],Transform3D(shin_basis,knee))
	var heel_axis: Vector3=heading.cross(Vector3.UP).normalized()
	var foot_basis: Basis=Basis(heel_axis,-heel[i])*Basis(Vector3.UP,yaw)*rest_basis[foot[i]]
	skeleton.set_bone_global_pose(foot[i],Transform3D(foot_basis,end))
	var toe_basis: Basis=Basis(heel_axis,-minf(heel[i],0.0))*Basis(Vector3.UP,yaw)*rest_basis[toe[i]]
	skeleton.set_bone_global_pose(toe[i],Transform3D(toe_basis,skeleton.get_bone_global_pose(toe[i]).origin))
