 # Python Backend
 cd .\backend\
 .\cga_env\Scripts\Activate.ps1
 uvicorn main:app --reload   
 launch.json: Python Backend - API 

# React.JS Forntend
Vite used 
cd .\frontend\
npm run dev  

set HTTPS_PROXY=http://tudas-proxy.rd.hu.t-internal.com:3128/
$Env:HTTPS_PROXY="http://tudas-proxy.rd.hu.t-internal.com:3128/"
PS C:\Users\A3717111> ollama serve 