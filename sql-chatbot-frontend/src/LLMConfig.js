// src/LLMConfig.js
import React, { useState } from 'react';

function LLMConfig({ llmBaseUrl, setLlmBaseUrl, llmModel, setLlmModel, availableLlmModels, setAvailableLlmModels }) {
  const [currentLlmBaseUrl, setCurrentLlmBaseUrl] = useState(llmBaseUrl);
  const [currentLlmModel, setCurrentLlmModel] = useState(llmModel);
  const [newModelName, setNewModelName] = useState('');
  const [status, setStatus] = useState(null);

  // Sync internal states with props on initial load or prop changes
  React.useEffect(() => {
    setCurrentLlmBaseUrl(llmBaseUrl);
    setCurrentLlmModel(llmModel);
  }, [llmBaseUrl, llmModel]);

  const handleSaveLlmConfig = async (e) => {
    e.preventDefault();
    setStatus(null);
    try {
      const response = await fetch('http://127.0.0.1:5000/update-config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          llm_base_url: currentLlmBaseUrl,
          llm_model: currentLlmModel,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update LLM configuration.');
      }

      const result = await response.json();
      setLlmBaseUrl(currentLlmBaseUrl);
      setLlmModel(currentLlmModel);
      setStatus({ type: 'success', message: 'تم تحديث إعدادات نموذج اللغة بنجاح!' }); // Arabic success
      console.log('LLM config updated:', result);
    } catch (error) {
      setStatus({ type: 'error', message: `خطأ في تحديث إعدادات نموذج اللغة: ${error.message}` }); // Arabic error
      console.error('Error updating LLM config:', error);
    }
  };

  const handleAddLlmModel = async (e) => {
    e.preventDefault();
    setStatus(null);
    if (!newModelName.trim()) {
      setStatus({ type: 'error', message: 'الرجاء إدخال اسم النموذج.' }); // Arabic error
      return;
    }
    try {
      const response = await fetch('http://127.0.0.1:5000/add-llm-model', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ model_name: newModelName }),
      });

      if (!response.ok) {
        throw new Error('Failed to add LLM model.');
      }

      const result = await response.json();
      setAvailableLlmModels(result.available_models); // Update parent state
      setNewModelName(''); // Clear input
      setStatus({ type: 'success', message: 'تمت إضافة النموذج بنجاح!' }); // Arabic success
    } catch (error) {
      setStatus({ type: 'error', message: `خطأ في إضافة النموذج: ${error.message}` }); // Arabic error
      console.error('Error adding model:', error);
    }
  };

  const handleRemoveLlmModel = async (modelToRemove) => {
    setStatus(null);
    try {
      const response = await fetch('http://127.0.0.1:5000/remove-llm-model', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ model_name: modelToRemove }),
      });

      if (!response.ok) {
        throw new Error('Failed to remove LLM model.');
      }

      const result = await response.json();
      setAvailableLlmModels(result.available_models); // Update parent state
      setLlmModel(result.current_model); // Update current model if removed
      setStatus({ type: 'success', message: 'تم حذف النموذج بنجاح!' }); // Arabic success
    } catch (error) {
      setStatus({ type: 'error', message: `خطأ في حذف النموذج: ${error.message}` }); // Arabic error
      console.error('Error removing model:', error);
    }
  };


  return (
    <div className="config-container">
      <h2>إعدادات نموذج اللغة (LLM)</h2> {/* Arabic title */}

      <form onSubmit={handleSaveLlmConfig}>
        <div className="form-group">
          <label htmlFor="llmBaseUrl">عنوان URL الأساسي لـ LLM:</label> {/* Arabic label */}
          <input
            type="text"
            id="llmBaseUrl"
            value={currentLlmBaseUrl}
            onChange={(e) => setCurrentLlmBaseUrl(e.target.value)}
            required
            dir="ltr" // LLM URLs are typically LTR
          />
        </div>
        <div className="form-group">
          <label htmlFor="llmModel">النموذج الحالي لـ LLM:</label> {/* Arabic label */}
          <select
            id="llmModel"
            value={currentLlmModel}
            onChange={(e) => setCurrentLlmModel(e.target.value)}
            required
            dir="rtl"
          >
            {availableLlmModels.map((model) => (
              <option key={model} value={model}>{model}</option>
            ))}
          </select>
        </div>
        <button type="submit">حفظ إعدادات LLM</button> {/* Arabic button */}
      </form>

      <hr style={{ margin: '30px 0', borderColor: '#eee' }} />

      <h3>إدارة النماذج المتاحة</h3> {/* Arabic title */}
      <form onSubmit={handleAddLlmModel} style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '20px', flexDirection: 'row-reverse' }}>
        <input
          type="text"
          value={newModelName}
          onChange={(e) => setNewModelName(e.target.value)}
          placeholder="أدخل اسم نموذج جديد..."
          style={{ flexGrow: 1, textAlign: 'right' }}
          dir="rtl"
        />
        <button type="submit" style={{ width: 'auto', margin: 0 }}>إضافة نموذج</button> {/* Arabic button */}
      </form>

      <div className="form-group">
        <label>النماذج المتاحة:</label> {/* Arabic label */}
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {availableLlmModels.map((model) => (
            <li key={model} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #eee' }}>
              <span dir="ltr">{model}</span> {/* Keep model names LTR */}
              <button
                type="button"
                onClick={() => handleRemoveLlmModel(model)}
                style={{ background: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', padding: '5px 10px', cursor: 'pointer', fontSize: '0.9em' }}
              >
                حذف
              </button>
            </li>
          ))}
        </ul>
      </div>

      {status && <p className={`status-message ${status.type}`}>{status.message}</p>}
    </div>
  );
}

export default LLMConfig;