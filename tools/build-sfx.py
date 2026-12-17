from pathlib import Path
import math
import random
import struct
import wave

target = Path(__file__).resolve().parents[1] / 'godot/assets/audio'
target.mkdir(parents=True, exist_ok=True)
rate = 22050
durations = {'air': 0.25, 'water': 0.32, 'earth': 0.4, 'fire': 0.27, 'lightning': 0.22, 'hit': 0.16}
for index, (name, duration) in enumerate(durations.items()):
    rng = random.Random(710 + index)
    smooth = 0.0
    samples = []
    for i in range(int(rate * duration)):
        t = i / rate
        u = t / duration
        noise = rng.uniform(-1, 1)
        smooth = smooth * 0.82 + noise * 0.18
        envelope = min(1, t / 0.008) * (1-u) ** 1.8
        if name == 'air':
            value = smooth * math.sin(math.pi*u) * 0.9
        elif name == 'water':
            value = smooth * 0.3 + math.sin(math.tau*(480*t-140*t*t))*math.sin(70*t)*0.14
        elif name == 'earth':
            value = math.sin(math.tau*(72*t-60*t*t))*0.35 + smooth*0.5
        elif name == 'fire':
            value = noise*0.13 + smooth*0.7 + math.sin(math.tau*95*t)*0.12
        elif name == 'lightning':
            value = noise*0.4*math.exp(-t*15) + math.sin(math.tau*55*t)*0.25
        else:
            value = noise*0.2*math.exp(-t*28) + math.sin(math.tau*(125*t-150*t*t))*0.3
        samples.append(struct.pack('<h', int(max(-0.8, min(0.8, value*envelope))*32767)))
    with wave.open(str(target / (name+'.wav')), 'wb') as output:
        output.setnchannels(1)
        output.setsampwidth(2)
        output.setframerate(rate)
        output.writeframes(b''.join(samples))
    print(name + ': ' + str(len(samples)) + ' samples')
