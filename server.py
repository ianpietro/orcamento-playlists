#!/usr/bin/env python3
import os
import json
import base64
from http.server import SimpleHTTPRequestHandler, HTTPServer

PORT = 8000
TARGET_DIR = "/Users/iancapo/Orçamentos Prontos Playlists"

class CustomHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # Habilitar CORS para evitar problemas de segurança de origem local
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200, "ok")
        self.end_headers()

    def do_POST(self):
        if self.path == '/api/save-file':
            content_length = int(self.headers.get('Content-Length', 0))
            post_data = self.rfile.read(content_length)
            
            try:
                data = json.loads(post_data.decode('utf-8'))
                filename = data.get('filename')
                file_type = data.get('type')
                content = data.get('content')
                
                if not filename or not content:
                    self.send_error_response(400, "Dados incompletos. Filename e content são obrigatórios.")
                    return
                
                # Higienizar o nome do arquivo para evitar travessia de diretório
                safe_filename = os.path.basename(filename)
                target_path = os.path.join(TARGET_DIR, safe_filename)
                
                if file_type == 'pdf':
                    # Decodificar Base64 enviado pelo cliente
                    file_data = base64.b64decode(content.split(',')[-1] if ',' in content else content)
                    with open(target_path, 'wb') as f:
                        f.write(file_data)
                else:
                    # Salvar HTML como texto bruto
                    with open(target_path, 'w', encoding='utf-8') as f:
                        f.write(content)
                
                self.send_success_response({
                    "success": True,
                    "message": "Arquivo salvo com sucesso!",
                    "path": target_path
                })
                
            except Exception as e:
                self.send_error_response(500, f"Erro interno ao salvar arquivo: {str(e)}")
        else:
            self.send_error_response(404, "Endpoint não encontrado.")

    def send_success_response(self, data):
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode('utf-8'))

    def send_error_response(self, code, message):
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps({"success": False, "error": message}).encode('utf-8'))

if __name__ == '__main__':
    # Garantir que o diretório de destino exista
    os.makedirs(TARGET_DIR, exist_ok=True)
    
    # Mudar diretório de execução para a pasta do script
    script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)
    
    server = HTTPServer(('0.0.0.0', PORT), CustomHandler)
    print(f"🚀 OrçaPlay Server iniciado na porta {PORT}...")
    print(f"📁 Orçamentos salvos serão direcionados para: {TARGET_DIR}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor finalizado.")
