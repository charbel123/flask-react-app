// src/SQLConfig.js
import React, { useState } from 'react';

function SQLConfig({
  dbType, setDbType, serverName, setServerName, databaseName, setDatabaseName,
  pgHost, setPgHost, pgPort, setPgPort, pgUser, setPgUser, pgPassword, setPgPassword, pgDb, setPgDb, pgSchema, setPgSchema,
  // New MySQL props
  mysqlHost, setMysqlHost, mysqlPort, setMysqlPort, mysqlUser, setMysqlUser, mysqlPassword, setMysqlPassword, mysqlDb, setMysqlDb
}) {
  const [status, setStatus] = useState(null);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setStatus(null); // Clear previous status
    try {
      let configData = {
        db_type: dbType,
      };

      if (dbType === 'sqlserver') {
        configData = {
          ...configData,
          server_name: serverName,
          database_name: databaseName,
        };
      } else if (dbType === 'postgres') {
        configData = {
          ...configData,
          postgres_host: pgHost,
          postgres_port: pgPort,
          postgres_user: pgUser,
          postgres_password: pgPassword,
          postgres_db: pgDb,
          postgres_schema: pgSchema,
        };
      } else if (dbType === 'mysql') {
        configData = {
          ...configData,
          mysql_host: mysqlHost,
          mysql_port: mysqlPort,
          mysql_user: mysqlUser,
          mysql_password: mysqlPassword,
          mysql_db: mysqlDb,
        };
      }

      const response = await fetch('http://127.0.0.1:5000/update-config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(configData),
      });

      if (!response.ok) {
        throw new Error('Failed to update configuration.');
      }

      const result = await response.json();
      setStatus({ type: 'success', message: 'تم تحديث إعدادات قاعدة البيانات بنجاح!' });
      console.log('Config updated:', result);
    } catch (error) {
      setStatus({ type: 'error', message: `خطأ في تحديث الإعدادات: ${error.message}` });
      console.error('Error updating config:', error);
    }
  };

  return (
    <div className="config-container">
      <h2>إعدادات قاعدة البيانات</h2>
      <form onSubmit={handleSaveConfig}>
        <div className="form-group">
          <label htmlFor="dbType">نوع قاعدة البيانات:</label>
          <select id="dbType" value={dbType} onChange={(e) => setDbType(e.target.value)}>
            <option value="sqlserver">SQL Server</option>
            <option value="postgres">PostgreSQL</option>
            <option value="mysql">MySQL</option> {/* New Option */}
          </select>
        </div>

        {dbType === 'sqlserver' && (
          <>
            <div className="form-group">
              <label htmlFor="serverName">اسم الخادم:</label>
              <input
                type="text"
                id="serverName"
                value={serverName}
                onChange={(e) => setServerName(e.target.value)}
                required
                dir="rtl"
              />
            </div>
            <div className="form-group">
              <label htmlFor="databaseName">اسم قاعدة البيانات:</label>
              <input
                type="text"
                id="databaseName"
                value={databaseName}
                onChange={(e) => setDatabaseName(e.target.value)}
                required
                dir="rtl"
              />
            </div>
          </>
        )}

        {dbType === 'postgres' && (
          <>
            <div className="form-group">
              <label htmlFor="pgHost">مضيف PostgreSQL:</label>
              <input
                type="text"
                id="pgHost"
                value={pgHost}
                onChange={(e) => setPgHost(e.target.value)}
                required
                dir="rtl"
              />
            </div>
            <div className="form-group">
              <label htmlFor="pgPort">منفذ PostgreSQL:</label>
              <input
                type="text"
                id="pgPort"
                value={pgPort}
                onChange={(e) => setPgPort(e.target.value)}
                required
                dir="rtl"
              />
            </div>
            <div className="form-group">
              <label htmlFor="pgUser">مستخدم PostgreSQL:</label>
              <input
                type="text"
                id="pgUser"
                value={pgUser}
                onChange={(e) => setPgUser(e.target.value)}
                required
                dir="rtl"
              />
            </div>
            <div className="form-group">
              <label htmlFor="pgPassword">كلمة مرور PostgreSQL:</label>
              <input
                type="password"
                id="pgPassword"
                value={pgPassword}
                onChange={(e) => setPgPassword(e.target.value)}
                dir="rtl"
              />
            </div>
            <div className="form-group">
              <label htmlFor="pgDb">قاعدة بيانات PostgreSQL:</label>
              <input
                type="text"
                id="pgDb"
                value={pgDb}
                onChange={(e) => setPgDb(e.target.value)}
                required
                dir="rtl"
              />
            </div>
            <div className="form-group">
              <label htmlFor="pgSchema">مخطط PostgreSQL (اختياري):</label>
              <input
                type="text"
                id="pgSchema"
                value={pgSchema}
                onChange={(e) => setPgSchema(e.target.value)}
                dir="rtl"
              />
            </div>
          </>
        )}

        {/* New MySQL Configuration Section */}
        {dbType === 'mysql' && (
          <>
            <div className="form-group">
              <label htmlFor="mysqlHost">مضيف MySQL:</label>
              <input
                type="text"
                id="mysqlHost"
                value={mysqlHost}
                onChange={(e) => setMysqlHost(e.target.value)}
                required
                dir="rtl"
              />
            </div>
            <div className="form-group">
              <label htmlFor="mysqlPort">منفذ MySQL:</label>
              <input
                type="text"
                id="mysqlPort"
                value={mysqlPort}
                onChange={(e) => setMysqlPort(e.target.value)}
                required
                dir="rtl"
              />
            </div>
            <div className="form-group">
              <label htmlFor="mysqlUser">مستخدم MySQL:</label>
              <input
                type="text"
                id="mysqlUser"
                value={mysqlUser}
                onChange={(e) => setMysqlUser(e.target.value)}
                required
                dir="rtl"
              />
            </div>
            <div className="form-group">
              <label htmlFor="mysqlPassword">كلمة مرور MySQL:</label>
              <input
                type="password"
                id="mysqlPassword"
                value={mysqlPassword}
                onChange={(e) => setMysqlPassword(e.target.value)}
                dir="rtl"
              />
            </div>
            <div className="form-group">
              <label htmlFor="mysqlDb">قاعدة بيانات MySQL:</label>
              <input
                type="text"
                id="mysqlDb"
                value={mysqlDb}
                onChange={(e) => setMysqlDb(e.target.value)}
                required
                dir="rtl"
              />
            </div>
          </>
        )}
        <button type="submit">حفظ الإعدادات</button>
        {status && <p className={`status-message ${status.type}`}>{status.message}</p>}
      </form>
    </div>
  );
}

export default SQLConfig;