extends RefCounted

const FEET:=["LeftFoot","RightFoot"]
const TOES:=["LeftToeBase","RightToeBase"]
const HANDS:=["LeftHand","RightHand","LeftForeArm","RightForeArm","LeftHandMiddle1","RightHandMiddle1"]

var actor: Node3D
var skeleton: Skeleton3D
var rest_ankle: float
var rest_toe: float
var rest_ball: float
var previous: Dictionary={}
var previous_rotation: Array=[]
var samples: Array=[]
var final_pose: Array=[]

func _init(target: Node3D) -> void:
	actor=target
	skeleton=actor.model.find_children("*","Skeleton3D",true,false)[0]
	var scale: float=skeleton.global_transform.basis.get_scale().y
	rest_ankle=(_rest_y("LeftFoot")+_rest_y("RightFoot"))*0.5*scale
	rest_toe=(_rest_y("LeftToeBase")+_rest_y("RightToeBase"))*0.5*scale
	var toe: Transform3D=skeleton.get_bone_global_rest(skeleton.find_bone("LeftToeBase"))
	rest_ball=(toe.origin+toe.basis.y.normalized()*0.06).y*scale
	skeleton.skeleton_updated.connect(_capture)
	_capture()

func _capture() -> void:
	final_pose.resize(skeleton.get_bone_count())
	for bone in skeleton.get_bone_count(): final_pose[bone]=skeleton.get_bone_global_pose(bone)

func _rest_y(bone: String) -> float:
	return skeleton.get_bone_global_rest(skeleton.find_bone(bone)).origin.y

func ball_world(toe: String) -> Vector3:
	var pose: Transform3D=final_pose[skeleton.find_bone(toe)]
	return skeleton.global_transform*(pose.origin+pose.basis.y.normalized()*0.06)

func bone_world(bone: String) -> Vector3:
	return skeleton.global_transform*(final_pose[skeleton.find_bone(bone)] as Transform3D).origin

func _segment_distance(a0: Vector3, a1: Vector3, b0: Vector3, b1: Vector3) -> float:
	var best: float=INF
	for i in 9:
		var p: Vector3=a0.lerp(a1,i/8.0)
		best=minf(best,p.distance_to(Geometry3D.get_closest_point_to_segment(p,b0,b1)))
	return best

func sample(frame: int, segment: String) -> Dictionary:
	var result: Dictionary={"frame":frame,"segment":segment,"clip":actor.current_clip,"legs":actor.leg_clip,"speed":actor.motion_speed,"x":actor.position.x,"y":actor.position.y,"z":actor.position.z}
	var airborne: bool=actor.position.y>0.05
	for side in 2:
		var ankle:=bone_world(FEET[side])
		var toe:=bone_world(TOES[side])
		var ball:=ball_world(TOES[side])
		var flat: float=minf(ankle.y-rest_ankle,toe.y-rest_toe)
		var low: float=minf(flat,ball.y-rest_ball)
		var contact: bool=low<0.025 and not airborne
		var middle: Vector3=ball if ball.y-rest_ball<flat-0.01 else (ankle+toe)*0.5
		var slide: float=0
		if previous.has(FEET[side]) and contact and previous[FEET[side]+"_contact"]:
			var before: Vector3=previous[FEET[side]]
			slide=Vector2(middle.x-before.x,middle.z-before.z).length()*60
		previous[FEET[side]]=middle
		previous[FEET[side]+"_contact"]=contact
		result[FEET[side]]={"contact":contact,"slide":slide,"below":minf(0,low) if not airborne else 0.0}
	var chest_low:=bone_world("Spine1")
	var chest_high:=bone_world("Neck")
	var head:=bone_world("Head")+Vector3(0,0.08,0)
	var clearance: float=INF
	for bone in HANDS:
		var at:=bone_world(bone)
		clearance=minf(clearance,at.distance_to(Geometry3D.get_closest_point_to_segment(at,chest_low,chest_high))-0.15)
		clearance=minf(clearance,at.distance_to(head)-0.12)
	result.hand_clearance=clearance
	result.shin_gap=_segment_distance(bone_world("LeftLeg"),bone_world("LeftFoot"),bone_world("RightLeg"),bone_world("RightFoot"))
	var largest: float=0
	var largest_bone: String=""
	for bone in skeleton.get_bone_count():
		var rotation: Quaternion=(final_pose[bone] as Transform3D).basis.get_rotation_quaternion()
		if previous_rotation.size()==skeleton.get_bone_count():
			var step: float=rad_to_deg(rotation.angle_to(previous_rotation[bone]))
			if step>largest:
				largest=step
				largest_bone=skeleton.get_bone_name(bone)
			previous_rotation[bone]=rotation
		else:
			previous_rotation.append(rotation)
	result.largest_step=largest
	result.largest_bone=largest_bone
	var planter=actor.get("planter")
	if planter:
		var inverse: Transform3D=actor.global_transform.affine_inverse()
		result.planter={"moving":planter.moving,"phase":snappedf(planter.phase,0.001),"lower_yaw":snappedf(rad_to_deg(planter.lower_yaw),0.1),"planted":planter.planted.duplicate(),"swing":[snappedf(planter.swing_time[0],0.01),snappedf(planter.swing_time[1],0.01)],"feet":[inverse*planter.plant[0],inverse*planter.plant[1]].map(func(v): return [snappedf(v.x,0.01),snappedf(v.y,0.01),snappedf(v.z,0.01)]),"knees":[bone_world("LeftLeg"),bone_world("RightLeg")].map(func(v): var l: Vector3=inverse*v; return [snappedf(l.x,0.01),snappedf(l.y,0.01),snappedf(l.z,0.01)])}
	samples.append(result)
	return result

func save(path: String, segments: Array) -> void:
	if path.is_empty(): return
	var file:=FileAccess.open(path,FileAccess.WRITE)
	file.store_string(JSON.stringify({"frames":samples,"segments":segments,"rest_ankle":rest_ankle}))
