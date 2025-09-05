import pandas as pd
import prompt_versions
from fastapi import FastAPI
import os
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi import Request

import asyncio
import json
import ast
import time
import timeit
from pathlib import Path

from codegenagent import CodeGenAgent
import cga_utils
import table_convert

app = FastAPI()

from langchain_community.chat_models import ChatOllama
devdf = pd.read_json('tatqa_dataset_dev.json')

ollama_base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
ollama_model_name = os.getenv("OLLAMA_MODEL", "hf.co/unsloth/Qwen3-4B-Instruct-2507-GGUF")
llm = ChatOllama(model=ollama_model_name, base_url=ollama_base_url, temperature = 0.0, top_p = 1, repeat_penalty=1, presence_penalty=0, frequency_penalty=0, reasoning=False)  
#agent = CodeGenAgent(llm, "V38")


@app.get("/hello")
def read_root():
    return {"message": "Hello, FastAPI!"}

IS_DEV = os.getenv("ENVIRONMENT", "development") == "development"

#if not IS_DEV:
#    # kiszolgáljuk a React frontendet
#    app.mount("/assets", StaticFiles(directory="../frontend/assets"), name="assets")

if not IS_DEV or True:
    frontend_dir = Path(__file__).resolve().parent.parent / "frontend" / "dist"

    app.mount("/assets", StaticFiles(directory=frontend_dir / "assets"), name="assets")

    #@app.get("/{full_path:path}")
    #async def serve_spa(full_path: str):
    #    index_path = frontend_dir / "index.html"
    #    return {"message": "Hello, World!"}
    #    return FileResponse(index_path)
    # kiszolgáljuk a React frontendet
    #app.mount("/assets", StaticFiles(directory="../frontend/dist/assets"), name="assets")

    @app.get("/")
    def serve_root():
        return FileResponse(frontend_dir / "index.html")

example_qids = [
    #'2067daa1-9905-456b-bcbf-42bc66b47259',
    'a0414f81-8dc2-44b2-a441-2c9d9c805c4d',
    'b2786c1a-37de-4120-b03c-32bf5c81f157',
    'ba6783f3-8207-419a-b407-3f688682caef',
    '22e20f25-669a-46b9-8779-2768ba391955',
    'ef274d2b-fbd6-4e9f-95f9-79b37827d91c',
]

@app.get("/api/examples")
def get_examples():
    r = [ {"name": "Example " + str(idx+1), "qid": qid } for idx, qid in enumerate(example_qids) ]
    return json.dumps(r)

#@app.get("/api/example")
#def get_example(qid: str):
    
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain.schema import HumanMessage

async def stream_generator(data: dict, request: Request):    
    try:
        table_data = ast.literal_eval(data['tableData'])
        value_list = table_convert.convert_multitable(table_data)
        yield "[\n"
        for row in value_list[:-1]:
            yield json.dumps(row) + ",\n"
        yield json.dumps(value_list[-1]) + "]"

      
        messages = prompt_versions.prompt_versions["V38"]
        messages = [(a, t.replace('/no_think','')) for (a,t)  in messages]
        messages[-1] = ( messages[-1][0],  messages[-1][1] + "/no_think" )
        
        #messages = [("human", "Say Hi! /no_think")]
        #prompt = ChatPromptTemplate.from_messages(messages)
        #output_parser = StrOutputParser()
        #chain = prompt | llm | output_parser
        #r = chain.invoke({})

        chain = cga_utils.gen_chain(llm, messages)
        #r = chain.invoke({"value_list": value_list, "question":data['question']})
        stream = chain.stream({"value_list": value_list, "question":data['question']})
        codechunks = ""
        
        yield "CODE_CHUNKS|" 
        
        for chunk in stream:
            if await request.is_disconnected():
                print("Client disconnected, stopping stream.")
                break
            codechunks = codechunks + chunk
            yield chunk # + " "
            #await asyncio.sleep(.1)
 
       

        code = cga_utils.extract_code(codechunks)
        yield "CODE|" + code
        
        r = cga_utils.exec_code(code, value_list)
        ((v, s), captured_locals) = r

        t = "False"
        trueValue = "N/A"

        for i, item in devdf.iterrows():
            for q in item['questions']:      
                if (q['question'] == data['question']):
                    t = str(q['answer'] == v)
                    trueValue = str(q['answer']) #+ " (" + q['scale'] + ")"               
        #t = str(v == 1456.23)
        res = {"true":trueValue, "predicted": v, "equal": t}
        time.sleep(1)
        yield f'RESULT|' + json.dumps(res)
    except asyncio.CancelledError:
            print("Stream cancelled")
    except Exception as e:
            print(f"Stream error: {e}")

@app.post("/api/ai/stream")
async def stream_ai_response(data: dict, request: Request):    
    return StreamingResponse(stream_generator(data, request), media_type="text/event-stream")
    #return {"response": "This is a streamed response!"}