extends Node

signal snapshot_received(snapshot: Dictionary)
signal joined(identity: Dictionary)
signal status_changed(message: String)
signal rejected(message: Dictionary)

var endpoint: String = "wss://element-arena-1028298736805.us-central1.run.app/socket"
var socket: WebSocketPeer
var identity: Dictionary = {}
var pending: Dictionary = {}
var reconnect_wait: float = 0.0
var attempts: int = 0
var intentional: bool = true
var was_open: bool = false
var opening_at: int = 0
var rtt_ms: float=-1
var ping_wait: float=0
var ping_sent_at: int=0

func open(message: Dictionary) -> void:
	leave()
	pending=message.duplicate()
	intentional=false
	attempts=0
	_connect_socket()

func _connect_socket() -> void:
	socket=WebSocketPeer.new()
	socket.inbound_buffer_size=1024*1024
	socket.outbound_buffer_size=65536
	var error := socket.connect_to_url(endpoint)
	opening_at=Time.get_ticks_msec()
	was_open=false
	ping_wait=0
	rtt_ms=-1
	status_changed.emit("Connecting to the temple…")
	if error != OK:
		status_changed.emit("Connection failed. Check your internet connection.")

func send(message: Dictionary) -> void:
	if socket and socket.get_ready_state()==WebSocketPeer.STATE_OPEN:
		socket.send_text(JSON.stringify(message))

func leave() -> void:
	intentional=true
	if socket:
		send({"type":"leave"})
		socket.close()
	socket=null
	identity={}
	pending={}
	reconnect_wait=0

func _process(delta: float) -> void:
	if reconnect_wait>0:
		reconnect_wait-=delta
		if reconnect_wait<=0:
			_connect_socket()
		return
	if not socket:
		return
	socket.poll()
	var ready: int=socket.get_ready_state()
	if ready==WebSocketPeer.STATE_CONNECTING and Time.get_ticks_msec()-opening_at>12000:
		socket.close()
	if ready==WebSocketPeer.STATE_OPEN:
		if not was_open:
			was_open=true
			if not identity.is_empty():
				send({"type":"join","code":identity.code,"token":identity.token})
			else:
				send(pending)
		ping_wait-=delta
		if ping_wait<=0:
			ping_sent_at=Time.get_ticks_msec()
			send({"type":"ping","time":ping_sent_at})
			ping_wait=2
		while socket and socket.get_available_packet_count()>0:
			var message: Variant=JSON.parse_string(socket.get_packet().get_string_from_utf8())
			if not message is Dictionary:
				continue
			match message.get("type",""):
				"pong":
					if int(message.get("time",-1))==ping_sent_at:
						var measured: float=Time.get_ticks_msec()-ping_sent_at
						rtt_ms=measured if rtt_ms<0 else lerpf(rtt_ms,measured,0.25)
				"joined":
					identity=message
					attempts=0
					joined.emit(message)
				"state": snapshot_received.emit(message)
				"error":
					rejected.emit(message)
					status_changed.emit(message.get("message","Room unavailable"))
	elif ready==WebSocketPeer.STATE_CLOSED and not intentional:
		if identity.is_empty() or attempts>=5:
			intentional=true
			status_changed.emit("Disconnected. Return home and try the room again.")
		else:
			attempts+=1
			reconnect_wait=minf(0.5*attempts,2.0)
			status_changed.emit("Reconnecting… %d/5"%attempts)
