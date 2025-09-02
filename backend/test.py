#from codegenagent import CodeGenAgent

import table_convert
import prompt_versions
import pandas as pd
import os


from langchain.globals import set_llm_cache
from langchain_community.cache import SQLiteCache
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_openai import ChatOpenAI

#agent = CodeGenAgent()

value_list = [
{"number_value": 1347.0, "scale": "", "category": "Country risk: Low", "header1": "1-90", "header2": "Days past due"},
{"number_value": 125.0, "scale": "", "category": "Country risk: Low", "header1": "91-180", "header2": "Days past due"},
{"number_value": 127.0, "scale": "", "category": "Country risk: Low", "header1": "181-360", "header2": "Days past due"},
{"number_value": 313.0, "scale": "", "category": "Country risk: Low", "header1": ">360", "header2": "Days past due"},
{"number_value": 1912.0, "scale": "", "category": "Country risk: Low", "header1": "Total", "header2": "Days past due"},
{"number_value": 891.0, "scale": "", "category": "Country risk: Medium", "header1": "1-90", "header2": "Days past due"},
{"number_value": 725.0, "scale": "", "category": "Country risk: Medium", "header1": "91-180", "header2": "Days past due"},
{"number_value": 600.0, "scale": "", "category": "Country risk: Medium", "header1": "181-360", "header2": "Days past due"},
{"number_value": 819.0, "scale": "", "category": "Country risk: Medium", "header1": ">360", "header2": "Days past due"},
{"number_value": 3035.0, "scale": "", "category": "Country risk: Medium", "header1": "Total", "header2": "Days past due"},
{"number_value": 583.0, "scale": "", "category": "Country risk: High", "header1": "1-90", "header2": "Days past due"},
{"number_value": 365.0, "scale": "", "category": "Country risk: High", "header1": "91-180", "header2": "Days past due"},
{"number_value": 217.0, "scale": "", "category": "Country risk: High", "header1": "181-360", "header2": "Days past due"},
{"number_value": 1315.0, "scale": "", "category": "Country risk: High", "header1": ">360", "header2": "Days past due"},
{"number_value": 2480.0, "scale": "", "category": "Country risk: High", "header1": "Total", "header2": "Days past due"},
{"number_value": 2821.0, "scale": "", "category": "Total past due", "header1": "1-90", "header2": "Days past due"},
{"number_value": 1215.0, "scale": "", "category": "Total past due", "header1": "91-180", "header2": "Days past due"},
{"number_value": 944.0, "scale": "", "category": "Total past due", "header1": "181-360", "header2": "Days past due"},
{"number_value": 2447.0, "scale": "", "category": "Total past due", "header1": ">360", "header2": "Days past due"},
{"number_value": 2447.0, "scale": "", "category": "Total past due", "header1": ">360", "header2": "Days past due"}]

with open('./openai.api.key.2', 'r') as filek: 
            openai_key = filek.read()
            os.environ["OPENAI_API_KEY"] =  openai_key

llm = ChatOpenAI(model="gpt-3.5-turbo", 
    temperature=0,
        #max_tokens=150,
        top_p=1,
        frequency_penalty=0,
        presence_penalty=0,
        seed=123)
print(llm('Hi'))
#value_list = agent.get_value_list(table_data)
#agent.gen_code("How many?", value_list)

