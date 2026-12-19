import json,sys,statistics as st,math
d=json.load(open(sys.argv[1]))
F=d["frames"]
segs=[s[1] for s in d["segments"]]
out={}
tot_slip=tot_dist=0
for seg in dict.fromkeys(segs):
    fr=[f for f in F if f["segment"]==seg and f["frame"]>5]
    if not fr: continue
    slides=[f[k]["slide"] for f in fr for k in ("LeftFoot","RightFoot") if f[k]["contact"]]
    slip=sum(slides)/60
    dist=sum(math.hypot(b["x"]-a["x"],b["z"]-a["z"]) for a,b in zip(fr,fr[1:]) if b["frame"]==a["frame"]+1)
    tot_slip+=slip; tot_dist+=dist
    contact=sum(1 for f in fr for k in ("LeftFoot","RightFoot") if f[k]["contact"])/(2*len(fr))
    below=min([f[k]["below"] for f in fr for k in ("LeftFoot","RightFoot")]+[0])
    out[seg]={"contact":round(contact,2),"slip_m":round(slip,2),"travel_m":round(dist,2),"slip_per_m":round(slip/dist,2) if dist>0.3 else None,"slide_p90":round(sorted(slides)[int(len(slides)*0.9)],2) if slides else None,
      "below_cm":round(below*100,1),"hand_clear_cm":round(min(f["hand_clearance"] for f in fr)*100,1),"shin_gap_cm":round(min(f["shin_gap"] for f in fr)*100,1),
      "max_step_deg":round(max(f["largest_step"] for f in fr),1)}
for k,v in out.items(): print(f"{k:26s}",v)
print("TOTAL slip m",round(tot_slip,2),"travel m",round(tot_dist,2),"slip per m",round(tot_slip/max(tot_dist,1e-6),3))
top=sorted(F[2:],key=lambda f:-f["largest_step"])[:8]
print("top pops",[(f["frame"],f["segment"],f["largest_bone"],round(f["largest_step"],1)) for f in top])
