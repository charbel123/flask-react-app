import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './Sidebar'; // Import the new Sidebar
import Chatbot from './Chatbot';
import SQLConfig from './SQLConfig';
import PromptConfig from './PromptConfig';
import LLMConfig from './LLMConfig';

import './App.css';

function App() {
  // SQL Server
  const [dbType, setDbType] = useState('sqlserver');
  const [serverName, setServerName] = useState('INT-PC3\\SQLSERVER2019');
  const [databaseName, setDatabaseName] = useState('HIS');

  // Postgres
  const [pgHost, setPgHost] = useState('localhost');
  const [pgPort, setPgPort] = useState('5432');
  const [pgUser, setPgUser] = useState('postgres');
  const [pgPassword, setPgPassword] = useState('password');
  const [pgDb, setPgDb] = useState('mydb');
  const [pgSchema, setPgSchema] = useState('public');

  // MySQL (New State Variables)
  const [mysqlHost, setMysqlHost] = useState('localhost');
  const [mysqlPort, setMysqlPort] = useState('3306');
  const [mysqlUser, setMysqlUser] = useState('root');
  const [mysqlPassword, setMysqlPassword] = useState('password');
  const [mysqlDb, setMysqlDb] = useState('mydb');

  const [systemPrompt, setSystemPrompt] = useState('');
  const [llmBaseUrl, setLlmBaseUrl] = useState('http://127.0.0.1:1234/v1');
  const [llmModel, setLlmModel] = useState('google/gemma-3-1b');
  const [availableLlmModels, setAvailableLlmModels] = useState(['google/gemma-3-1b']);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const response = await fetch('http://127.0.0.1:5000/get-config');
        if (!response.ok) {
          throw new Error('Failed to fetch configuration.');
        }
        const config = await response.json();
        setDbType(config.db_type);
        setServerName(config.server_name);
        setDatabaseName(config.database_name);
        setPgHost(config.postgres_host);
        setPgPort(config.postgres_port);
        setPgUser(config.postgres_user);
        setPgPassword(config.postgres_password);
        setPgDb(config.postgres_db);
        setPgSchema(config.postgres_schema);
        // Set MySQL config if available
        setMysqlHost(config.mysql_host || 'localhost');
        setMysqlPort(config.mysql_port || '3306');
        setMysqlUser(config.mysql_user || 'root');
        setMysqlPassword(config.mysql_password || 'password');
        setMysqlDb(config.mysql_db || 'mydb');

        setSystemPrompt(config.system_prompt);
        setLlmBaseUrl(config.llm_base_url);
        setLlmModel(config.llm_model);
        setAvailableLlmModels(config.available_llm_models || []);
      } catch (error) {
        console.error('Error loading configuration:', error);
      }
    };

    fetchConfig();
  }, []);

  return (
    <Router>
      <div className="App">
        <Sidebar />
        <div className="main-content">
          <Routes>
            <Route path="/" element={<Chatbot />} />
            <Route
              path="/sql-config"
              element={
                <SQLConfig
                  dbType={dbType}
                  setDbType={setDbType}
                  serverName={serverName}
                  setServerName={setServerName}
                  databaseName={databaseName}
                  setDatabaseName={setDatabaseName}
                  pgHost={pgHost}
                  setPgHost={setPgHost}
                  pgPort={pgPort}
                  setPgPort={setPgPort}
                  pgUser={pgUser}
                  setPgUser={setPgUser}
                  pgPassword={pgPassword}
                  setPgPassword={setPgPassword}
                  pgDb={pgDb}
                  setPgDb={setPgDb}
                  pgSchema={pgSchema}
                  setPgSchema={setPgSchema}
                  // New MySQL props
                  mysqlHost={mysqlHost}
                  setMysqlHost={setMysqlHost}
                  mysqlPort={mysqlPort}
                  setMysqlPort={setMysqlPort}
                  mysqlUser={mysqlUser}
                  setMysqlUser={setMysqlUser}
                  mysqlPassword={mysqlPassword}
                  setMysqlPassword={setMysqlPassword}
                  mysqlDb={mysqlDb}
                  setMysqlDb={setMysqlDb}
                />
              }
            />
            <Route
              path="/prompt-config"
              element={
                <PromptConfig
                  systemPrompt={systemPrompt}
                  setSystemPrompt={setSystemPrompt}
                />
              }
            />
            <Route
              path="/llm-config"
              element={
                <LLMConfig
                  llmBaseUrl={llmBaseUrl}
                  setLlmBaseUrl={setLlmBaseUrl}
                  llmModel={llmModel}
                  setLlmModel={setLlmModel}
                  availableLlmModels={availableLlmModels}
                  setAvailableLlmModels={setAvailableLlmModels}
                />
              }
            />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;