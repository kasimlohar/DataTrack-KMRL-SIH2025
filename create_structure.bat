@echo off
echo Creating directory structure...

REM Root project folder
mkdir ai-service

REM src directories
mkdir ai-service\src
mkdir ai-service\src\config
mkdir ai-service\src\models
mkdir ai-service\src\services
mkdir ai-service\src\utils
mkdir ai-service\src\schemas

REM Create files
type nul > ai-service\src\main.py

type nul > ai-service\src\config\settings.py
type nul > ai-service\src\config\prompts.py

type nul > ai-service\src\models\gemini_client.py
type nul > ai-service\src\models\vision_ocr.py
type nul > ai-service\src\models\embeddings.py

type nul > ai-service\src\services\classifier.py
type nul > ai-service\src\services\extractor.py
type nul > ai-service\src\services\scorer.py
type nul > ai-service\src\services\summarizer.py

type nul > ai-service\src\utils\cache.py
type nul > ai-service\src\utils\registry.py
type nul > ai-service\src\utils\monitoring.py

type nul > ai-service\src\schemas\requests.py
type nul > ai-service\src\schemas\responses.py

type nul > ai-service\requirements.txt
type nul > ai-service\.env.example
type nul > ai-service\Dockerfile

echo Directory structure created successfully!
pause
