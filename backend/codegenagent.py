import table_convert
import prompt_versions
import pandas as pd
import os


from langchain.globals import set_llm_cache
from langchain_community.cache import SQLiteCache
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_openai import ChatOpenAI

class CodeGenAgent:
    def __init__(self, llm, prompt_version):
        #with open('keys/openai.api.key.2', 'r') as filek: 
        #    openai_key = filek.read()
        #    os.environ["OPENAI_API_KEY"] =  openai_key

        set_llm_cache(SQLiteCache(database_path=".langchain.db"))

        
        self.devdf = pd.read_json('tatqa_dataset_dev.json')
        self.llm = llm
        self.prompt_version = prompt_version
        #self.llm = ChatOpenAI(model="gpt-3.5-turbo", 
        #    temperature=0,
        #        #max_tokens=150,
        #        top_p=1,
        #        frequency_penalty=0,
        #        presence_penalty=0,
        #        seed=123)
        
    def get_question(self, qid):
        for i, item in self.devdf.iterrows():
            for q in item['questions']:        
                if q['uid'] == qid:
                    #table = item['table']['table']
                    return (item['table']['table'], q)
        return (None, None)

   
    def gen_code_inner(self, llm, messages, question, value_list): 
        
        prompt = ChatPromptTemplate.from_messages(messages)

        output_parser = StrOutputParser()

        chain = prompt | llm | output_parser
        
        response = chain.invoke({"value_list": value_list, "question":question})
        code =  response.replace('```python','').replace('```','')
        
        return (prompt.format(value_list = value_list, question = question), code)
    
    def gen_code(self, question, value_list): 
        return self.gen_code_inner(self.llm, prompt_versions.prompt_versions['V2'], question, value_list)
    
    def exec_code(self, code, value_list):  
            try: 
                loc = locals()   
                if not "run()" in code:
                    exec(code + f"\nr = run({value_list})\n", globals(), loc)
                else: 
                    exec(code + "\nr = run()\n", globals(), loc)
                return loc['r']
            except Exception as e:
                    s = '[Error]'+ str(e)
                    print(s)
                    return (s,'')
    
    def get_value_list(self, table_list):
        values = table_convert.convert_multitable(table_list)     
        return values
         
    def get_answer(self, qid):
        (table, question) = self.get_question(qid)
        values = table_convert.convert_multitable(table)    
        p, code = self.gen_code(self.llm, prompt_versions.prompt_versions[self.prompt_version], question, values)
        #print(code)
        (v, s) = self.exec_code(code, values)
        return  (v, s, code)