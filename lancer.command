#!/bin/bash
# Double-clique sur ce fichier pour lancer l'application sur ton Mac.
cd "$(dirname "$0")"
echo "Application lancée : ouvre http://localhost:8080 dans ton navigateur."
echo "Pour arrêter : ferme cette fenêtre."
open "http://localhost:8080"
python3 -m http.server 8080
