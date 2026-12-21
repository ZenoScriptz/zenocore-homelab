import io, json, os, socket, wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PIPER_HOST = os.getenv("PIPER_HOST", "piper")
PIPER_PORT = int(os.getenv("PIPER_PORT", "10200"))
VOICE_NAME = os.getenv("PIPER_VOICE", "en_GB-jenny_dioco-medium")

def read_exact(f, n):
    buf = b""
    while len(buf) < n:
        chunk = f.read(n - len(buf))
        if not chunk:
            break
        buf += chunk
    return buf

def synthesize_wav(text):
    with socket.create_connection((PIPER_HOST, PIPER_PORT), timeout=20) as sock:
        req = {"type": "synthesize", "data": {"text": text, "voice": {"name": VOICE_NAME}}}
        sock.sendall((json.dumps(req) + "\n").encode("utf-8"))
        f = sock.makefile("rb")
        rate, width, channels, pcm = 22050, 2, 1, bytearray()
        while True:
            line = f.readline()
            if not line:
                break
            hdr = json.loads(line.decode("utf-8"))
            data = hdr.get("data") or {}
            if hdr.get("data_length"):
                data.update(json.loads(read_exact(f, hdr["data_length"]).decode("utf-8")))
            payload = read_exact(f, hdr["payload_length"]) if hdr.get("payload_length") else b""
            t = hdr.get("type")
            if t == "audio-start":
                rate = data.get("rate", rate)
                width = data.get("width", width)
                channels = data.get("channels", channels)
            elif t == "audio-chunk":
                pcm.extend(payload)
            elif t == "audio-stop":
                break
    out = io.BytesIO()
    with wave.open(out, "wb") as w:
        w.setnchannels(channels)
        w.setsampwidth(width)
        w.setframerate(rate)
        w.writeframes(pcm)
    return out.getvalue()

class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
        text = (body.get("text") or "").strip()[:600]
        if not text:
            self.send_response(400); self.end_headers(); return
        wav = synthesize_wav(text)
        self.send_response(200)
        self.send_header("Content-Type", "audio/wav")
        self.send_header("Content-Length", str(len(wav)))
        self.end_headers()
        self.wfile.write(wav)

ThreadingHTTPServer(("0.0.0.0", 5050), Handler).serve_forever()