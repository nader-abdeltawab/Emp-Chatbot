FROM python:3.10-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Expose the port
EXPOSE 50051

# Run the application
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "50051"]
