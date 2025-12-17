
# Quick start

#### If Ollama is running on http://localhost:11434

```
sudo docker run -e OLLAMA_BASE_URL=http://localhost:11434 --network=host arpadpandy/codegendemo_ollama
```

#### If Ollama is not present, use docker compose file in the repo
It will start Ollama, and download the default Qwen3 4B Instruct model, if not overwritten in environment variable `OLLAMA_MODEL` . 

[arpadpandy/codegendemo_ollamadocker-compose.yaml](https://github.com/apandyud/codegendemo_ollama/blob/main/docker-compose.yaml)

```
docker compose pull
docker compose up
```

 # Paper
 Error-Driven Prompt Optimization for Arithmetic Reasoning
 https://arxiv.org/abs/2512.13323 

 # Python Backend
 ```
 cd .\backend\
 .\cga_env\Scripts\Activate.ps1 # set up virtual environment before activation
 uvicorn main:app --reload
 ```
 
 launch.json: Python Backend - API 

# React.JS Forntend
```
cd .\frontend\
npm run dev
```




