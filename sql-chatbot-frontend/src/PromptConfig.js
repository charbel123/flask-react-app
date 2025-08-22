// src/PromptConfig.js
import React, { useState } from 'react';

function PromptConfig({ systemPrompt, setSystemPrompt }) {
  const [currentPrompt, setCurrentPrompt] = useState(systemPrompt);
  const [status, setStatus] = useState(null);

  React.useEffect(() => {
    setCurrentPrompt(systemPrompt); // Keep internal state in sync with prop
  }, [systemPrompt]);

  const handleSavePrompt = async (e) => {
    e.preventDefault();
    setStatus(null);
    try {
      const response = await fetch('http://127.0.0.1:5000/update-config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ system_prompt: currentPrompt }),
      });

      if (!response.ok) {
        throw new Error('Failed to update system prompt.');
      }

      const result = await response.json();
      setSystemPrompt(currentPrompt); // Update parent state
      setStatus({ type: 'success', message: 'تم تحديث موجه النظام بنجاح!' }); // Arabic success
      console.log('Prompt updated:', result);
    } catch (error) {
      setStatus({ type: 'error', message: `خطأ في تحديث موجه النظام: ${error.message}` }); // Arabic error
      console.error('Error updating prompt:', error);
    }
  };

  return (
    <div className="config-container">
      <h2>موجه النظام</h2> {/* Arabic title */}
      <form onSubmit={handleSavePrompt}>
        <div className="form-group">
          <label htmlFor="systemPrompt">موجه النظام الحالي:</label> {/* Arabic label */}
          <textarea
            id="systemPrompt"
            value={currentPrompt}
            onChange={(e) => setCurrentPrompt(e.target.value)}
            rows="15"
            dir="rtl"
          />
        </div>
        <button type="submit">حفظ موجه النظام</button> {/* Arabic button */}
        {status && <p className={`status-message ${status.type}`}>{status.message}</p>}
      </form>
    </div>
  );
}

export default PromptConfig;