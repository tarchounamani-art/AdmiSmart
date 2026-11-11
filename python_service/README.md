# Main Test AI Question Generator

This Python service generates questions for the main test based on:

- language
- educational level
- program name
- program snapshot
- question counts from `questionsPerType`
- duration
- interest topic

For the main test, the supported question types are:

- `QCM`
- `QROC`
- `WRITING`

## Setup

```bash
cd python_service
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Then update `.env` with your OpenAI key.

## Run

```bash
uvicorn app:app --reload --host 0.0.0.0 --port 8001
```

## Endpoint

```http
POST /generate-questions
```

Example body:

```json
{
  "language": "EN",
  "educationalLevel": "BACHELOR",
  "interest": "AI / software development",
  "duration": 45,
  "questionsPerType": {
    "QCM": 10,
    "QROC": 5,
    "WRITING": 2
  },
  "program": {
    "id": 4,
    "name": "IT with dimension",
    "description": "Informatique",
    "dimensions": [
      {
        "id": 1,
        "name": "COMMUNICATION",
        "weight": 35,
        "criteria": [
          {
            "id": 1,
            "name": "PRONONTIATION",
            "weight": 22,
            "order": 1
          }
        ]
      }
    ]
  }
}
```

The service returns a JSON object with a `questions` array, ready for the Node backend to save or send to the frontend.
