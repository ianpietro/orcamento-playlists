#!/bin/bash

# Encontrar o diretório onde o script está localizado
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

PORT=8000

echo "=========================================="
echo "          OrçaPlay - Iniciando            "
echo "=========================================="

# Verificar se a porta 8000 está ocupada
if lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null ; then
    echo "⚠️  A porta $PORT já está em uso."
    echo "Abrindo o OrçaPlay no seu navegador..."
    open "http://localhost:$PORT"
else
    echo "🚀 Iniciando servidor web local com salvamento automático..."
    # Inicia o servidor personalizado Python em segundo plano
    python3 server.py > /dev/null 2>&1 &
    PID=$!
    
    # Aguardar 1 segundo para o servidor subir
    sleep 1
    
    echo "🌐 Abrindo o aplicativo no navegador..."
    open "http://localhost:$PORT"
    
    echo "✅ Servidor rodando com PID $PID."
    echo "Para fechar o servidor, você pode fechar o terminal ou rodar: kill $PID"
fi
echo "=========================================="
