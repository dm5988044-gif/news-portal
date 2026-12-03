#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

mkdir -p bin
echo "Compiling Online News Portal Java backend..."
find backend/src -name "*.java" > sources.txt
javac -encoding UTF-8 -cp "lib/sqlite-jdbc.jar" -d bin @sources.txt
rm -f sources.txt

echo "Starting Online News Portal on http://127.0.0.1:8080/"
java -cp "bin:lib/sqlite-jdbc.jar" com.newsportal.Main
