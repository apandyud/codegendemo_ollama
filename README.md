# Quick start

## If OLlama is running on http://localhost:11434

docker run arpadpandy/codegendemo_ollama

## If OLlama is not present, use docker compose file in the repo

wget [arpadpandy/codegendemo_ollamadocker-compose.yaml](https://github.com/apandyud/codegendemo_ollama/blob/main/docker-compose.yaml)
docker compose pull
docker compose up

 # Python Backend
 cd .\backend\
 .\cga_env\Scripts\Activate.ps1
 uvicorn main:app --reload   
 launch.json: Python Backend - API 

# React.JS Forntend
cd .\frontend\
npm run dev  

