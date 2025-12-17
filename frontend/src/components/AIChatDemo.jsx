//import { useState } from "react";
import React, { useEffect, useState, useRef, useMemo } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { dark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { coy } from "react-syntax-highlighter/dist/esm/styles/prism";
import { vs } from "react-syntax-highlighter/dist/esm/styles/prism";
import { funky } from "react-syntax-highlighter/dist/esm/styles/prism";
import Split from "react-split";
//import "react-split/style.css";
import "./SidePanel.css";
export default function AIChatDemo() {

    const table1 = `[["Days past due", "1-90", "91-180", "181-360", ">360", "Total"],
["Country risk: Low", "1,347", "125", "127", "313", "1,912"],
["Country risk: Medium", "891", "725", "600", "819", "3,035"],
["Country risk: High", "583", "365", "217", "1,315", "2,480"],
["Total past due", "2,821", "1,215", "944", "2,447", "7,427"]]`;

    const baseRules = `If the question is about calculating the year average, you must calculate the average between the given year and the previous one. ex. 2015_average = (2015_value + 2014_value)/2
If the question is about calculating the change between year averages, apply the previous logic and take difference.
Expenses are revenue minus net income.
To calculate the difference, use absolute value.
To calculate proportion, do not calculate percentage.
Use all given year values if no year specified.`;
    const promptText = `[
                            ("system","You are a helpful assistant with a subtask in a question-answering pipeline. The questions are related to a financial report. "
                            "Financial report is stored as a list of annotated values. You will receive the financial report as an annotated value list and the question. "+
                            "Your task is to generate a Python function that can calculate a numeric value that is the answer for the received question. "
                            ),
                            (
                            "human",
                            "Here is the financial report as a list of annotated values: {"{"}value_list{"}"}"
                            ),
                            (
                            "ai",
                            "Ok, I received the value list."
                            ),
                            (
                            "human",
                            "Here is the question requires calculation on the financial report: {"{"}question{"}"}"
                            ),
                            (
                            "ai",
                            "Ok, I received the question."
                            ),
                            (
                            "human",
                            "Generate a Python function 'run(value_list)' that can answer the question using the list of annotated values! "+
                            "The function must return a tuple (number, scale). The resulting number is a float with accuracy to two decimal places. Scale usually is thousand, million, billion, percent or an empty string. "+
                            "The calculation usually involves two steps: a selection and a calculation on selected data. "+
                            "If the question is about calculating the year average, you must calculate the average between the given year and the previous one. ex. 2015_average = (2015_value + 2014_value)/2  "+
                            "If the question is about calculating the change between year averages, apply the previous logic and take difference. " +
                            "Expenses are revenue minus net income. " +
                            "To calculate the difference, use absolute value. " +
                            #"To calculate difference, use equation: difference = abs(signed_new_value - signed_old_value)." +
                            #"To calculate change, use equation: change = (2*signed_new_value - 2*signed_old_value)/2. "+
                            "To calculate percentage change, use equation: percentage_change = (2*signed_new_value - 2*signed_old_value)/2*signed_old_value * 100. " +
                            "To calculate proportion, do not calculate percentage. " +
                            "Use all given year values if no year specified. " +
                            "The code must be specific to the provided value list. " +
                            "Do not generate explanation, nor example code, just the function. "
                            ),
                            (
                            "ai",
                            "Ok, I have all the information. The Python function is as follows:"
                            ),
                            ]`;

    const [activeTab, setActiveTab] = useState("chat");  
    const [question, setQuestion] = useState("What is the difference between 181-360 and >360 due for all countries?");
    const [tableData, setTableData] = useState(table1);
    const [rules, setRules] = useState(baseRules);  // Szabalyok tarolasa
    const [vlist, setVlist] = useState("");
    const [code, setCode] = useState("");
    const [answer, setAnswer] = useState(null);
    const [showPanel, setShowPanel] = useState(false);
    const [exampleQids, setExamplQids] = useState(null);
    const [isStreaming, setIsStreaming] = useState(false);
    const [view, setView] = useState("json"); // "json" | "table"
    
    const parsedTable = useMemo(() => {
        try {
        const data = JSON.parse(tableData);
  
        if (!Array.isArray(data)) return { ok: false, error: "JSON root must be array." };

        return { ok: true, data };
        } catch (e) {
        return { ok: false, error: "Invalid JSON." };
        }
    }, [tableData]);

    const renderTable = () => {
        if (!parsedTable.ok) {
            return (
                <div className="alert alert-danger mb-0">
                {parsedTable.error} (Fix JSON to view Table.)
                </div>
            );
        }

        const data = parsedTable.data;

        
        if (data.length === 0) return <div className="text-muted">Empty table.</div>;        

        //  array of arrays
        if (Array.isArray(data[0])) {
            return (
                <div style={{ maxHeight: 260, overflow: "auto", border: "1px solid #ccc", borderRadius: 6 }}>
                <table className="table table-bordered table-sm mb-0">
                    <tbody>
                    {data.map((row, rIdx) => (
                        <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                            <td key={cIdx}>
                            {typeof cell === "object" ? JSON.stringify(cell) : String(cell)}
                            </td>
                        ))}
                        </tr>
                    ))}
                    </tbody>
                </table>
                </div>
            );
        }

        return (
        <div className="alert alert-warning mb-0">
            Unknown format. Use array of arrays.
        </div>
        );
    };

    //useEffect(() => {
    //    fetch("/api/examples") // a proxy miatt a React ezt továbbítja a backendnek
    //   .then((response) => response.json())
    //   .then((json) => setExamplQids(json))
    //   .catch((error) => console.error("Error loading examples:", error));
    //}, []);

    
    const controllerRef = useRef(null); // a controller-t itt tároljuk
    
    const stopStream = () => {
        controllerRef.current?.abort();
        setIsStreaming(false);
    };

    const handleStream = async () => {
        setIsStreaming(true);

        if (controllerRef.current) {
            controllerRef.current.abort();
        }
        
        setVlist("value_list = ");
        setCode("");
        setAnswer(null);

        const controller = new AbortController();
        controllerRef.current = controller;
       //const response = await fetch("https://localhost:7028/api/ai/stream", {
        const response = await fetch("/api/ai/stream", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question, tableData, rules }),
            signal: controller.signal, // fontos!
        });

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

       

        let filling = "vlist";
        try {

            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                let text = decoder.decode(value)
                if (text.includes("CODE_CHUNKS|") ) {
                    //text = text.replace("CODE_CHUNKS|", "");
                    let parts = text.split("CODE_CHUNKS|") 
                    setVlist((prev) => prev + parts[0]);
                    text = parts[1];                
                    filling = "code_chunk";
                }

                if (text.includes("CODE|") ) {
                    //text = text.replace("CODE|", "");
                    let parts = text.split("CODE|");
                    setCode(parts[1]);
                    //text = parts[1];                
                    filling = "code";
                }
                else if (text.startsWith("RESULT|")) {
                    text = text.replace("RESULT|", "");
                    filling = "answer";
                }


                switch (filling) {
                    case "vlist":
                        setVlist((prev) => prev + text);
                        break;
                    case "code_chunk":                        
                        setCode((prev) => prev + text);
                        break;
                    case "answer":
                        const jsonResponse = JSON.parse(text)
                        setAnswer(jsonResponse);
                        break;
                    default:

                }

                //setAnswer((prev) => prev + decoder.decode(value));
            }
        } catch (e) {
            if (e.name === "AbortError") {
                console.log("Stream megszakítva");
            } else {
                console.error("Hiba:", e);
            }
        } finally {
        setIsStreaming(false);
      }
    };

    return (
        <main>          
            {/* Main Content */}
            <Split                
                sizes={[30, 70]}
                direction="horizontal"
                className="split"   
                gutterSize={4}             
                >               
                {/* Left Panel */}                
                <div style={{ padding: "0px", overflow: "auto" }} >
                    <div className="appTitle">Code Q&A Agent</div>    
                    <div className="container mt-4">
                        <ul className="nav nav-tabs">
                            <li className="nav-item">
                                <button
                                    className={`nav-link ${activeTab === "chat" ? "active" : ""}`}
                                    onClick={() => setActiveTab("chat")}
                                >
                                    Chat
                                </button>
                            </li>
                            <li className="nav-item">
                                <button
                                    className={`nav-link ${activeTab === "rules" ? "active" : ""}`}
                                    onClick={() => setActiveTab("rules")}
                                >
                                    Rules
                                </button>
                            </li>
                        </ul>


                        <div className="tab-content mt-3">
                            {activeTab === "chat" && (
                                <div>
                                    <div className="mb-3">
                                        <div className="d-flex align-items-center justify-content-between">
                                            <label className="form-label mb-1">Table:</label>

                                            <button
                                            type="button"
                                            className="btn btn-sm btn-outline-primary"
                                            onClick={() => setView((v) => (v === "json" ? "table" : "json"))}
                                            disabled={!parsedTable.ok && view === "json"} // ha már table nézetben vagy és hibás, úgyis hiba üzenet lesz
                                            >
                                            {view === "json" ? "Table View" : "JSON View"}
                                            </button>
                                        </div>

                                        {view === "json" ? (
                                            <>
                                            <textarea
                                                style={{
                                                height: "130px",
                                                overflowY: "auto",
                                                border: "1px solid #ccc",
                                                padding: "10px",
                                                whiteSpace: "pre-wrap",
                                                fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                                                }}
                                                className="form-control"
                                                value={tableData}
                                                onChange={(e) => setTableData(e.target.value)}
                                            />

                                            {!parsedTable.ok && <div className="text-danger mt-2">{parsedTable.error}</div>}
                                            </>
                                        ) : (
                                            <div className="mt-2">{renderTable()}</div>
                                        )}
                                        </div>
                                    
                                    <div className="mb-3">
                                        <label className="form-label">Question:</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={question}
                                            onChange={(e) => setQuestion(e.target.value)}
                                        />
                                    </div>
                                    {!isStreaming ? (
                                    <button type="button" className="btn btn-secondary" onClick={handleStream}>
                                        Submit
                                    </button>       ):(                             
                                    <button type="button" className="btn btn-secondary" onClick={stopStream}>
                                        Stop
                                    </button>  )}
                                    {answer && (
                                        <div className="mt-3 alert alert-info" style={{
                                            backgroundColor:
                                              answer.equal === "True"
                                                ? "lightgreen"
                                                : answer.equal === "False"
                                                ? "lightpink" // close to light red
                                                : "lightyellow",
                                          }}>
                                            <span>True Answer:</span>
                                            <strong style={{ marginRight: "50px" }}>
                                                {answer.true}
                                            </strong>
                                            <br/>
                                            <span>Predicted Answer:</span>
                                            <strong style={{ marginRight: "50px" }}>
                                                {answer.predicted}
                                            </strong>
                                            <br/>
                                            <span>Match:</span>
                                            <strong>
                                                {answer.equal}
                                            </strong>
                                        </div>
                                    )}
                                </div>
                            )}
                            {activeTab === "rules" && (
                                <div>
                                    <div className="mb-3">
                                        <label className="form-label">Rules:</label>
                                        <textarea
                                            className="form-control"
                                            rows="10"
                                            value={rules}
                                            onChange={(e) => setRules(e.target.value)}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                </div>
                {/* Middle Panel */}
                {/*<div style={{ padding: "10px", overflow: "auto" }} > */}
                <div style={{ padding: "10px", overflow: "auto" }} > 
                               
                               <div className="mb-3" style={{
                                   //height: "200px",
                                   //overflowY: "auto",
                                   //borderBottom: "1px solid #ccc",
                                   //padding: "10px",
                                   //whiteSpace: "pre-wrap",
                               }}>
                                   <span className="secTitle">Restructured Data:</span>
                                   <SyntaxHighlighter language="python" style={coy} showLineNumbers="true">
                                       {vlist}
                                   </SyntaxHighlighter>
           
                               </div>
                               <div className="mb-3" style={{
                                   //height: "200px",
                                   //overflowY: "auto",
                                   //borderBottom: "1px solid #ccc",
                                   //padding: "10px",
                                   //whiteSpace: "pre-wrap",
                               }}>
                               <span className="secTitle">Generated Code:</span>
                                   <SyntaxHighlighter language="python" style={coy} showLineNumbers="true">
                                       {code}
                                   </SyntaxHighlighter>
           
                               </div>
                           </div>
                {/*</div>*/}

                {/* Side Panel */}
                {/* <div className={`side-panel ${showPanel ? "open" : ""}`}>
                    <div className="panel-content">
                        <SyntaxHighlighter language="python" style={dark}> {promptText}</SyntaxHighlighter>
                    </div>
                    <button
                        className="btn btn-danger close-btn"
                        onClick={() => setShowPanel(false)}
                    >
                        Close
                    </button>
                </div> */}
            </Split>
            {/* Toggle Button */}
            {/* <button
                className="btn btn-info toggle-btn"
                onClick={() => setShowPanel(!showPanel)}
            >
                {showPanel ? "Hide Prompt Info" : "Show Prompt Info"}
            </button> */}
        </main>
    );
}
