# Use the official Python 3.12 slim image as the base
FROM python:3.12-slim

# Set working directory
WORKDIR /app

# Prevent .pyc files and enable unbuffered logs
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Ensure /usr/local/bin is in PATH (this is where global pip installs go)
ENV PATH="/usr/local/bin:$PATH"

# Install system dependencies
RUN apt-get update && \
    apt-get install -y build-essential libpq-dev && \
    rm -rf /var/lib/apt/lists/*

# Copy and install dependencies
COPY requirements.txt .
RUN pip install --upgrade pip wheel setuptools && \
    pip install --no-cache-dir -r requirements.txt && \
    pip install --no-cache-dir gunicorn uvicorn

# Copy the app
COPY ./web-app/backend/app ./app
#COPY ./web-app/backend ./app


# Expose port
EXPOSE 8000
ENV PORT=8000

# Run FastAPI via Gunicorn + Uvicorn worker
CMD ["python", "-m", "gunicorn", "-k", "uvicorn.workers.UvicornWorker", "app.main:app", "--bind", "0.0.0.0:8000", "--workers", "2"]