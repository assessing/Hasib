@echo off
if not exist node_modules (
  echo Installing dependencies...
  npm install
)
echo Starting server...
node server.js
pause