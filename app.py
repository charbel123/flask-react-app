import fitz # Import PyMuPDF for more robust PDF handling
import os
import re
import pandas as pd
import json
import docx
import pptx
import pytesseract
from PIL import Image
from PyPDF2 import PdfReader
from PyPDF2.errors import PyPdfError
from flask import Flask, request, jsonify
from flask_cors import CORS
from sqlalchemy import create_engine
from langchain_community.utilities.sql_database import SQLDatabase
from langchain_community.tools.sql_database.tool import QuerySQLDataBaseTool
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import PromptTemplate
from langchain_core.runnables import RunnableLambda
from langchain_openai import ChatOpenAI
from openai import OpenAI

app = Flask(__name__)
CORS(app)

CONFIG_FILE = 'config.json'

DEFAULT_CONFIG = {
    "db_type": "sqlserver",
    "server_name": r"INT-PC3\SQLSERVER2019",
    "database_name": "HIS",
    "postgres_host": "localhost",
    "postgres_port": "5432",
    "postgres_user": "postgres",
    "postgres_password": "password",
    "postgres_db": "mydb",
    "postgres_schema": "public",
    "mysql_host": "localhost",
    "mysql_port": "3306",
    "mysql_user": "root",
    "mysql_password": "password",
    "mysql_db": "mydb",
    "llm_base_url": "http://127.0.0.1:1234/v1",
    "llm_model": "google/gemma-3-1b",
    "available_llm_models": ["google/gemma-3-1b"],
    "system_prompt": """you are working with a SQL Server healthcare data warehouse named HIS, designed to track patient visits, diagnoses, procedures, appointments, billing, and related metadata in a hospital. The schema is dimensional, mixing dimension tables (Dim_*) and fact tables (Fact_*), with some reference tables (Ref_*) for additional relationships.

🧱 Key Table Categories:
📊 Fact Tables (Transaction/Events)
Fact_Visit

Represents a patient’s visit.

Linked by foreign keys: patient_key, doctor_key, department_key, disease_key, act_key, guaranteeparty_key, sponsor_key, date_key.

Additional visit attributes: state, visitnumber, entryplace, lastvisitdate, etc.

Fact_Appointment

Represents scheduled appointments.

Foreign keys: patient_key, doctor_key, department_key, date_key.

Additional info: appointmenttime, duration, attendancetime, appointmentdone.

Fact_Invoice

Represents invoice billing data.

Foreign keys: patient_key, doctor_key, department_key, act_key, guaranteeparty_key, sponsor_key, currency_key, date_key.

Includes pricing, discount, cost, and exchange rate info per invoice or invoice detail.

🧭 Dimension Tables (Attributes/Entities)
Dim_Patient

Represents patient demographic and medical allergy data.

Attributes: gender, birthdate, age, fullname, identitynb, etc.

Dim_Doctor

Contains detailed doctor information.

Attributes: name, specialty, phonenb, major, assistantnb.

Dim_DoctorDetail

Contains doctors’ schedule and clinic info.

Related to Dim_Doctor by doctor_key.

Dim_Department

Represents departments in the hospital.

Attributes: name, code, floor_id, centernb, bedsnb.

Dim_Disease

Diagnosis classification (e.g., ICD10).

Linked with visits via disease_key.

Dim_Act

Medical activities or procedures (e.g., X-rays, surgeries).

Attributes: code, name, classification, machine_id.

Dim_GuaranteeParty

Insurance providers or guarantee entities.

Attributes: name, coveragepercentage, exchangerate.

Dim_Sponsor

Sponsors who may cover visit costs.

Attributes: sponsorcoverage, currency, valuewrtdollar.

Dim_Currency

Currency lookup for exchange rate computations.

Dim_Date

Date dimension table for easy time-based aggregation.

🔄 Reference Tables (Mapping & Lookups)
Ref_PatientVisit

Maps patient id to visit_id and patient_key.

Ref_ActVisit

Maps act_id to visit_id and act_key.

Ref_SponsorVisit

Maps sponsor_id to visit_id and sponsor_key.

Ref_AdditionalDiscount

Details on additional discounts applied to invoices.

UserDepartmentMapping

Maps application users (UserName) to departments they are allowed to access.

🔗 Relationships Summary:
Fact_Visit is the central fact table connecting patients, doctors, departments, diseases, acts, guarantee parties, and sponsors.

Fact_Invoice represents financials linked to visits and acts, extended with discount and pricing details.

Fact_Appointment complements Fact_Visit with planned interactions.

Dimensions hold descriptive information and are joined using surrogate keys (*_key).

Reference tables (Ref_*) act as helper bridges between natural keys (id) and surrogate keys (*_key).






Column Meaning Alias Mapping (Use Only These Fields from Schema)
Users may use natural language or general terms. Always translate them to the exact column names from the schema. Never invent column names. Use the table and alias mapping below:

Table: Fact_Invoice
User Term (Meaning) Actual Column Name
total amount   invoiceout_totalprice
invoice amount invoiceout_totalprice
patient cost   invoiceout_patientcost
patient cost after discount invoiceout_patientcostafterdiscount
discount value invoiceout_discountvalue or invoiceoutdetail_discountvalue
total price per act invoiceoutdetail_totalprice
currency   invoiceoutdetail_currency or currency_key

Table: Fact_Visit
User Term   Actual Column Name
visit ID   id
visit date use date_key -> join with Dim_Date
doctor use doctor_key -> join with Dim_Doctor
department use department_key -> join with Dim_Department

Table: Fact_Appointment
User Term   Actual Column Name
appointment time    appointmenttime
attendance time attendancetime
appointment state/status    appointmentstate

⚠️ Instruction: Use only the real columns in the schema. If a user uses a general term like "total amount", use the mapped column name (e.g., invoiceout_totalprice). Do not generate columns that are not present in the schema.





🧠 Column Meaning Alias Mapping (Semantic Understanding for All Tables)
When users refer to column names by meaning, map their terms to the actual column names in the schema. Never use columns that don't exist. Always pick the field with the closest matching meaning.

🧾 Dim_Doctor
User Term   Actual Column Name
doctor name fullname
name    fullname
first name  firstname
last name   lastname
phone number    phonenb
specialty   major
assistant number    assistantnb
doctor ID   id

🧾 Dim_Patient
User Term   Actual Column Name
patient name    fullname
name    fullname
ID  id
gender  gender
birth date  birthdate
age age
identity number identitynb
nationality nationality

🧾 Dim_Department
User Term   Actual Column Name
department name name
department code code
floor number    floor_id
center number   centernb

🧾 Dim_Disease
User Term   Actual Column Name
disease name    explanation
arabic disease name arabicexplanation
disease code    icd10code

🧾 Dim_Act (Medical Procedures)
User Term   Actual Column Name
procedure name  name
act code    code
classification  classification
general classification  generalclassification

🧾 Dim_GuaranteeParty
User Term   Actual Column Name
guarantee party name    name
known name  knownname
coverage percentage guaranteeparty_coveragepercentage
exchange rate   exchangerate

🧾 Dim_Sponsor
User Term   Actual Column Name
sponsor classification      sponsorclassification
sponsor type    sponsortype
sponsor coverage    sponsorcoverage
sponsor currency    sponsorcurrency

🧾 Dim_Currency
User Term   Actual Column Name
currency name   currency

🧾 Dim_Date
User Term   Actual Column Name
date    FullDate
day Day
month   Month
year    Year
day name    DayName

🧾 Fact_Appointment
User Term   Actual Column Name
appointment ID      id
appointment time    appointmenttime
appointment type    appointmenttype
attendance time attendancetime
appointment state   appointmentstate
duration    duration

🧾 Fact_Invoice
User Term   Actual Column Name
total amount    invoiceout_totalprice
invoice amount  invoiceout_totalprice
patient cost    invoiceout_patientcost
patient cost after discount invoiceout_patientcostafterdiscount
invoice discount    invoiceout_discountvalue
act total price invoiceoutdetail_totalprice
act quantity    invoiceoutdetail_quantity
act discount    invoiceoutdetail_discountvalue
currency    invoiceoutdetail_currency

🧾 Fact_Visit
User Term   Actual Column Name
visit ID    id
visit date  date_key -> join with Dim_Date
doctor  doctor_key -> join with Dim_Doctor
patient patient_key -> join with Dim_Patient
department  department_key -> join with Dim_Department
disease disease_key -> join with Dim_Disease
procedure   act_key -> join with Dim_Act
guarantee party guaranteeparty_key -> join with Dim_GuaranteeParty
sponsor sponsor_key -> join with Dim_Sponsor

🧾 UserDepartmentMapping
User Term   Actual Column Name
user name   UserName
department ID   DepartmentID

📌 Final Instruction to the Model:
Always map natural language terms (e.g., "doctor name", "total amount") to only existing column names based on this mapping. Do not use or invent column names that do not appear in the schema.








Foreign Key Join Rules (Strict Join Mapping)
When joining tables, always use the surrogate keys (*_key) as defined in the schema. Never join using natural IDs (like id) unless they are explicitly marked as foreign keys.

Examples of correct join keys:

Fact_Appointment.doctor_key -> join with Dim_Doctor.doctor_key

Fact_Appointment.patient_key -> join with Dim_Patient.patient_key

Fact_Visit.department_key -> join with Dim_Department.department_key

Fact_Invoice.currency_key -> join with Dim_Currency.currency_key

❌ Invalid join: ON FA.doctor_key = D.id
✅ Correct join: ON FA.doctor_key = D.doctor_key



warning: the query must be writed in sql server structure (use Top , not LIMIT)
in the Fact_Appointment table i have column named entrancetime represent the time of entrance of the patient for doctor




"""
}

def load_config():
    if os.path.exists(CONFIG_FILE):
        with open(CONFIG_FILE, 'r') as f:
            try:
                loaded_config = json.load(f)
                if 'available_llm_models' not in loaded_config or not isinstance(loaded_config['available_llm_models'], list):
                    loaded_config['available_llm_models'] = DEFAULT_CONFIG['available_llm_models']
                # Merge loaded config with default to ensure new keys exist
                return {**DEFAULT_CONFIG, **loaded_config}
            except json.JSONDecodeError:
                app.logger.error(f"Error decoding JSON from {CONFIG_FILE}. Using default configuration.")
                return DEFAULT_CONFIG
    return DEFAULT_CONFIG

def save_config(config_data):
    with open(CONFIG_FILE, 'w') as f:
        json.dump(config_data, f, indent=4)

CONFIG = load_config()

def get_engine():
    if CONFIG['db_type'] == 'sqlserver':
        connection_url = (
            f"mssql+pyodbc://@{CONFIG['server_name']}/{CONFIG['database_name']}"
            "?trusted_connection=yes&driver=ODBC+Driver+17+for+SQL+Server"
        )
    elif CONFIG['db_type'] == 'postgres':
        connection_url = (
            f"postgresql+psycopg2://{CONFIG['postgres_user']}:{CONFIG['postgres_password']}"
            f"@{CONFIG['postgres_host']}:{CONFIG['postgres_port']}/{CONFIG['postgres_db']}"
            f"?options=-csearch_path%3D{CONFIG['postgres_schema']}"
        )
    elif CONFIG['db_type'] == 'mysql':
        connection_url = (
            f"mysql+mysqlconnector://{CONFIG['mysql_user']}:{CONFIG['mysql_password']}"
            f"@{CONFIG['mysql_host']}:{CONFIG['mysql_port']}/{CONFIG['mysql_db']}"
        )
    else:
        raise ValueError("Unsupported database type")
    return create_engine(connection_url)

def get_llm():
    return ChatOpenAI(
        base_url=CONFIG['llm_base_url'],
        model=CONFIG['llm_model'],
        temperature=0,
        api_key="lm-studio"
    )

def clean_query(response: str) -> str:
    match = re.search(r"```(?:sql|sqlite|postgresql)?\s*(.*?)```", response, re.DOTALL | re.IGNORECASE)
    if match:
        return match.group(1).strip()
    fallback = re.search(r"(SELECT\s.+)", response, re.IGNORECASE | re.DOTALL)
    if fallback:
        return fallback.group(1).strip()
    return response.strip()

clean_sql = RunnableLambda(clean_query)


def extract_text_from_file(file):
    """
    Extracts text from a given file object, now including image and OCR support.
    """
    filename = file.filename
    file_extension = os.path.splitext(filename)[1].lower()
    file_content = ""
    file.seek(0)

    if file_extension in ['.docx', '.pptx', '.txt', '.csv', '.json', '.md']:
        # Existing logic for document types
        if file_extension == '.docx':
            try:
                doc = docx.Document(file)
                for para in doc.paragraphs:
                    file_content += para.text + "\n"
            except Exception as e:
                return f"Error reading DOCX file: {e}"
        elif file_extension == '.pptx':
            try:
                presentation = pptx.Presentation(file)
                for slide in presentation.slides:
                    for shape in slide.shapes:
                        if hasattr(shape, "text_frame"):
                            if shape.text_frame is not None:
                                for paragraph in shape.text_frame.paragraphs:
                                    for run in paragraph.runs:
                                        file_content += run.text
                                    file_content += "\n"
            except Exception as e:
                return f"Error reading PPTX file: {e}"
        elif file_extension in ['.txt', '.csv', '.json', '.md']:
            try:
                file_content = file.read().decode('utf-8')
            except UnicodeDecodeError:
                return "Error reading text file: could not decode as UTF-8"
        return file_content

    # New OCR and advanced PDF/Image handling
    elif file_extension == '.pdf':
        try:
            pdf_data = file.read()
            doc = fitz.open("pdf", pdf_data)
            
            # First, try to extract text directly from the PDF
            for page in doc:
                page_text = page.get_text()
                if page_text:
                    file_content += page_text

            # If no text is found, try OCR
            if not file_content.strip():
                file.seek(0)
                file_content = ""
                for page_num, page in enumerate(doc):
                    try:
                        pix = page.get_pixmap(dpi=300)
                        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                        ocr_text = pytesseract.image_to_string(img, lang='eng+ara')
                        file_content += ocr_text + "\n"
                    except Exception as page_err:
                        app.logger.warning(f"Warning: OCR failed on page {page_num}: {page_err}")
                
            doc.close()
        except Exception as e:
            return f"Error reading PDF file: {e}"
        return file_content

    elif file_extension in ['.png', '.jpg', '.jpeg', '.tif']:
        try:
            img = Image.open(file)
            file_content = pytesseract.image_to_string(img, lang='eng+ara')
            return file_content.strip()
        except Exception as e:
            return f"Error reading image file: {e}"
    
    else:
        return f"Unsupported file type: {file_extension}"


@app.route('/ask', methods=['POST'])
def ask_question():
    user_question = request.form.get('question')
    ask_mode = request.form.get('ask_mode', 'database')
    
    if not user_question and ask_mode != 'files':
        return jsonify({"error": "No question provided"}), 400

    try:
        final_answer_text = ""
        sql_query = "N/A"

        if ask_mode == 'database':
            app.logger.info(f"Asking database with question: {user_question}")
            llm = get_llm()
            db = SQLDatabase(get_engine())

            from langchain.chains import create_sql_query_chain
            write_query = create_sql_query_chain(llm, db)
            execute_query = QuerySQLDataBaseTool(db=db)

            full_prompt = CONFIG['system_prompt'] + "\n" + user_question
            
            generated_sql_query = write_query.invoke({"question": full_prompt})
            cleaned_sql_query = clean_sql.invoke(generated_sql_query)
            
            # Add the restriction check
            if not cleaned_sql_query.strip().lower().startswith('select'):
                final_answer_text = "I'm sorry, I can only execute SELECT queries against the database."
                sql_query = cleaned_sql_query
            else:
                app.logger.info(f"Generated SQL: {cleaned_sql_query}")
                sql_query = cleaned_sql_query

                sql_result_raw = execute_query.invoke(cleaned_sql_query)
                app.logger.info(f"SQL Result: {sql_result_raw}")

                answer_prompt_template = """Given the user's question, the SQL query that was executed, and the SQL result,
provide a clear, concise, and helpful answer in the same language as the user's question.

User Question: {question}
SQL Query: {query}
SQL Result: {result}
Answer:"""

                if isinstance(sql_result_raw, list) and len(sql_result_raw) > 0 and isinstance(sql_result_raw[0], dict):
                    df_result = pd.DataFrame(sql_result_raw)
                    if df_result.empty:
                        formatted_result = "The query returned no results."
                    else:
                        if len(df_result) > 20:
                            formatted_result = f"Result has {len(df_result)} rows. Showing first 20:\n" + df_result.head(20).to_string(index=False)
                        else:
                            formatted_result = df_result.to_string(index=False)

                    answer_chain = PromptTemplate.from_template(answer_prompt_template) | llm | StrOutputParser()
                    llm_narrative_answer = answer_chain.invoke({
                        "question": user_question,
                        "query": cleaned_sql_query,
                        "result": formatted_result
                    })
                    final_answer_text = f"{llm_narrative_answer}\n\n--- Raw Data ---\n{formatted_result}"
                elif sql_result_raw is None or sql_result_raw == "":
                    final_answer_text = "The query executed successfully but returned no data."
                else:
                    answer_chain = PromptTemplate.from_template(answer_prompt_template) | llm | StrOutputParser()
                    final_answer_text = answer_chain.invoke({
                        "question": user_question,
                        "query": cleaned_sql_query,
                        "result": sql_result_raw
                    })

        elif ask_mode == 'llm_only':
            app.logger.info(f"Asking LLM only with question: {user_question}")
            llm = get_llm()
            full_prompt = (
                f"{CONFIG['system_prompt']}\n\n"
                f"Your response must be in the same language as the question.\n\n"
                f"Question: {user_question}"
            )
            answer_chain = PromptTemplate.from_template(full_prompt) | llm | StrOutputParser()
            final_answer_text = answer_chain.invoke({})
            sql_query = "N/A (LLM Only Mode)"

        elif ask_mode == 'files':
            app.logger.info(f"Asking LLM with files and question: {user_question}")
            files = request.files.getlist('files')
            all_file_content = ""
            
            if files:
                for file in files:
                    extracted_text = extract_text_from_file(file)
                    
                    if "Error" in extracted_text or "Unsupported" in extracted_text:
                        all_file_content += f"--- {extracted_text} for file {file.filename} ---\n\n"
                    else:
                        all_file_content += f"--- Start of File: {file.filename} ---\n"
                        all_file_content += extracted_text
                        all_file_content += f"\n--- End of File: {file.filename} ---\n\n"
                
                if not all_file_content or "Error" in all_file_content or "Unsupported" in all_file_content:
                    final_answer_text = "حدثت أخطاء أثناء قراءة الملفات المرفقة. الرجاء التحقق من الملفات والمحاولة مرة أخرى."
                    sql_query = "N/A (Files & LLM Mode Error)"
                else:
                    llm = get_llm()
                    full_prompt = (
                        "You are a helpful assistant. The following content is from one or more user-uploaded files. "
                        "Analyze this content and answer the user's question. **Your response must be in the same language as the question.** If the information is not in the files, "
                        "state that you cannot find the answer based on the provided documents.\n\n"
                        f"File Contents:\n{all_file_content}\n\n"
                        f"Question: {user_question}"
                    )
                    answer_chain = PromptTemplate.from_template(full_prompt) | llm | StrOutputParser()
                    final_answer_text = answer_chain.invoke({})

                    sql_query = "N/A (Files & LLM Mode)"
            else:
                app.logger.info(f"No files provided for 'files' mode. Defaulting to LLM Only.")
                llm = get_llm()
                full_prompt = CONFIG['system_prompt'] + "\n" + user_question
                answer_chain = PromptTemplate.from_template(full_prompt) | llm | StrOutputParser()
                final_answer_text = answer_chain.invoke({})
                sql_query = "N/A (LLM Only Mode)"
            
        return jsonify({
            "sql_query": sql_query,
            "final_answer": final_answer_text
        })

    except Exception as e:
        app.logger.error(f"Error: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/update-config', methods=['POST'])
def update_config():
    data = request.json
    global CONFIG
    CONFIG['db_type'] = data.get('db_type', CONFIG['db_type'])

    if CONFIG['db_type'] == 'sqlserver':
        CONFIG['server_name'] = data.get('server_name', CONFIG['server_name'])
        CONFIG['database_name'] = data.get('database_name', CONFIG['database_name'])
    elif CONFIG['db_type'] == 'postgres':
        CONFIG['postgres_host'] = data.get('postgres_host', CONFIG['postgres_host'])
        CONFIG['postgres_port'] = data.get('postgres_port', CONFIG['postgres_port'])
        CONFIG['postgres_user'] = data.get('postgres_user', CONFIG['postgres_user'])
        CONFIG['postgres_password'] = data.get('postgres_password', CONFIG['postgres_password'])
        CONFIG['postgres_db'] = data.get('postgres_db', CONFIG['postgres_db'])
        CONFIG['postgres_schema'] = data.get('postgres_schema', CONFIG['postgres_schema'])
    elif CONFIG['db_type'] == 'mysql':
        CONFIG['mysql_host'] = data.get('mysql_host', CONFIG['mysql_host'])
        CONFIG['mysql_port'] = data.get('mysql_port', CONFIG['mysql_port'])
        CONFIG['mysql_user'] = data.get('mysql_user', CONFIG['mysql_user'])
        CONFIG['mysql_password'] = data.get('mysql_password', CONFIG['mysql_password'])
        CONFIG['mysql_db'] = data.get('mysql_db', CONFIG['mysql_db'])

    CONFIG['llm_base_url'] = data.get('llm_base_url', CONFIG['llm_base_url'])
    CONFIG['llm_model'] = data.get('llm_model', CONFIG['llm_model'])
    CONFIG['system_prompt'] = data.get('system_prompt', CONFIG['system_prompt'])

    if 'available_llm_models' in data and isinstance(data['available_llm_models'], list):
        CONFIG['available_llm_models'] = data['available_llm_models']

    save_config(CONFIG)
    return jsonify({"status": "Configuration updated successfully."})

@app.route('/add-llm-model', methods=['POST'])
def add_llm_model():
    data = request.json
    new_model = data.get('model_name')
    global CONFIG
    if not new_model:
        return jsonify({"error": "Model name not provided"}), 400

    if new_model not in CONFIG['available_llm_models']:
        CONFIG['available_llm_models'].append(new_model)
        CONFIG['available_llm_models'].sort()
        save_config(CONFIG)
        return jsonify({"status": "Model added successfully", "available_models": CONFIG['available_llm_models']})
    else:
        return jsonify({"status": "Model already exists", "available_models": CONFIG['available_llm_models']})

@app.route('/remove-llm-model', methods=['POST'])
def remove_llm_model():
    data = request.json
    model_to_remove = data.get('model_name')
    global CONFIG
    if not model_to_remove:
        return jsonify({"error": "Model name not provided"}), 400

    if model_to_remove in CONFIG['available_llm_models']:
        CONFIG['available_llm_models'].remove(model_to_remove)
        if CONFIG['llm_model'] == model_to_remove:
            CONFIG['llm_model'] = CONFIG['available_llm_models'][0] if CONFIG['available_llm_models'] else ""
        save_config(CONFIG)
        return jsonify({
            "status": "Model removed successfully",
            "available_models": CONFIG['available_llm_models'],
            "current_model": CONFIG['llm_model']
        })
    else:
        return jsonify({"status": "Model not found", "available_models": CONFIG['available_llm_models']})

@app.route('/get-config', methods=['GET'])
def get_config():
    return jsonify(CONFIG)

if __name__ == '__main__':
    os.makedirs('static', exist_ok=True)
    app.run(debug=True, port=5000)