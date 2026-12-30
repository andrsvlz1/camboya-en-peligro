"""Servidor local del juego, sin caché. Uso: python3 herramientas/servidor.py [puerto]"""
import http.server,functools,os,sys
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../'+(sys.argv[2] if len(sys.argv)>2 else 'web'))
class S(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.webp':'image/webp','.glb':'model/gltf-binary'}
    def end_headers(self): self.send_header('Cache-Control','no-store'); super().end_headers()
    def do_POST(self):  # guarda capturas de desarrollo en capturas/
        n=os.path.basename(self.path); d=os.path.join(W,'../capturas')
        if not n.endswith(('.jpg','.bin')): return self.send_error(400)
        open(os.path.join(d,n),'wb').write(self.rfile.read(int(self.headers['Content-Length']))); self.send_response(204); self.end_headers()
    def log_message(self,*a): pass
class H(http.server.ThreadingHTTPServer): request_queue_size=256
H(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else 8013),functools.partial(S,directory=W)).serve_forever()
