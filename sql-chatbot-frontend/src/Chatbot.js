import React, { useState, useEffect, useRef } from 'react';
import { FaPaperclip, FaTimes } from 'react-icons/fa';
import { FaChevronDown, FaChevronRight } from 'react-icons/fa';

function Chatbot() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [askMode, setAskMode] = useState('database');
  const [fileError, setFileError] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [expandedQueries, setExpandedQueries] = useState({}); // track expanded/collapsed

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleFileChange = (e) => {
    const newFiles = Array.from(e.target.files);
    const uniqueNewFiles = newFiles.filter(
      (newFile) => !selectedFiles.some((existingFile) => existingFile.name === newFile.name)
    );
    setSelectedFiles((prevFiles) => [...prevFiles, ...uniqueNewFiles]);
    setFileError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = null;
    }
  };

  const handleFileAttachClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleRemoveFile = (fileName) => {
    setSelectedFiles((prevFiles) => prevFiles.filter((file) => file.name !== fileName));
  };

  const toggleQueryVisibility = (index) => {
    setExpandedQueries((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (askMode === 'files' && selectedFiles.length === 0) {
      setFileError("الرجاء تحديد ملف واحد على الأقل لاستخدام وضع 'اسأل الملفات'.");
      return;
    }
    if (!question.trim() && (askMode === 'database' || askMode === 'llm_only')) {
      return;
    }

    const userMessage = {
      type: 'user',
      text: question,
      files: selectedFiles.map((f) => f.name),
    };
    setMessages((prev) => [...prev, userMessage]);
    setQuestion('');
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append('question', question);
      formData.append('ask_mode', askMode);
      selectedFiles.forEach((file) => {
        formData.append('files', file);
      });

      const response = await fetch('http://127.0.0.1:5000/ask', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const aiMessage = {
        type: 'ai',
        text: data.final_answer,
        sql_query: data.sql_query,
        ask_mode: askMode, // store mode for rendering
      };
      setMessages((prev) => [...prev, aiMessage]);
      setSelectedFiles([]);
    } catch (error) {
      console.error('Error asking question:', error);
      setMessages((prev) => [
        ...prev,
        {
          type: 'ai',
          text: `حدث خطأ: ${error.message}. الرجاء المحاولة مرة أخرى.`,
          sql_query: 'N/A',
          ask_mode: askMode,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="chatbot-container">
      <h2 className="chatbot-title">روبوت الدردشة</h2>
      <div className="messages-display">
        {messages.map((msg, index) => (
          <div key={index} className={`message-bubble ${msg.type}`}>
            <p>{msg.text}</p>

            {msg.type === 'user' && msg.files?.length > 0 && (
              <div className="attached-files">
                <p>الملفات المرفقة:</p>
                <ul>
                  {msg.files.map((fileName, i) => (
                    <li key={i}>{fileName}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Collapsible SQL query only if askMode === database */}
            {msg.type === 'ai' && msg.ask_mode === 'database' && msg.sql_query && !msg.sql_query.startsWith('N/A') && (
              <div className="sql-query-section">
                <button
                  className="toggle-query-btn"
                  onClick={() => toggleQueryVisibility(index)}
                >
                  {expandedQueries[index] ? <FaChevronDown /> : <FaChevronRight />} عرض/إخفاء الاستعلام
                </button>
                {expandedQueries[index] && (
                  <pre className="sql-query-box">{msg.sql_query}</pre>
                )}
              </div>
            )}

            {msg.type === 'ai' && msg.sql_query?.startsWith('N/A') && (
              <div >
            
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSendMessage} className="input-area">
        <div className={`mode-and-input-wrapper ${askMode === 'files' ? 'files-mode' : ''}`}>
          <select
            value={askMode}
            onChange={(e) => {
              setAskMode(e.target.value);
              setSelectedFiles([]);
            }}
            disabled={isLoading}
            dir="rtl"
          >
            <option value="database">اسأل قاعدة البيانات</option>
            <option value="llm_only">اسأل النموذج فقط</option>
            <option value="files">اسأل الملفات</option>
          </select>

          {askMode === 'files' && (
            <div className="file-attach-container">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                style={{ display: 'none' }}
                multiple
              />
              <button
                type="button"
                onClick={handleFileAttachClick}
                className="file-attach-button"
                disabled={isLoading}
                title="إرفاق ملفات"
              >
                <FaPaperclip />
              </button>
            </div>
          )}

          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="اكتب سؤالك هنا..."
            disabled={isLoading}
            dir="rtl"
          />
          <button type="submit" disabled={isLoading}>
            {isLoading ? 'جارٍ الإرسال...' : 'إرسال'}
          </button>
        </div>

        {askMode === 'files' && selectedFiles.length > 0 && (
          <div className="selected-files-list">
            {selectedFiles.map((file, index) => (
              <div key={index} className="selected-file-item">
                <span>{file.name}</span>
                <button type="button" onClick={() => handleRemoveFile(file.name)}>
                  <FaTimes />
                </button>
              </div>
            ))}
          </div>
        )}
        {fileError && <div className="file-error">{fileError}</div>}
      </form>
    </div>
  );
}

export default Chatbot;
