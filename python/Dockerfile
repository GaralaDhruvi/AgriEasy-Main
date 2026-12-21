FROM tensorflow/tensorflow:2.15.0
WORKDIR /app

# Install production dependencies
RUN pip install --no-cache-dir flask flask-cors pillow numpy gunicorn

# Copy local code into the container
COPY . .

# Expose backend API port
EXPOSE 5000

# Start production server using Gunicorn
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--timeout", "120", "app:app"]
