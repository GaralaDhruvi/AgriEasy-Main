from flask import Flask, request, jsonify
import numpy as np
from PIL import Image
import io
import time
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# Try loading tensorflow
MOCK_MODE = False
model = None

try:
    import tensorflow as tf
    # Load your trained model
    model = tf.keras.models.load_model("model2_84percentacc.h5")
    print("TensorFlow loaded successfully. Running in production mode.")
except Exception as e:
    print(f"Failed to load TensorFlow ({str(e)}). Switching to RESILIENT DEMO MODE.")
    MOCK_MODE = True

# Define sugarcane disease classes
disease_classes = ["Healthy", "Yellow", "RedRot", "Mosaic", "Rust"]

def preprocess_image(image):
    try:
        image = image.resize((224, 224))
        image_array = np.array(image) / 255.0
        if image_array.shape[-1] != 3:  # Ensure RGB
            return None
        image_array = np.expand_dims(image_array, axis=0)
        return image_array
    except Exception:
        return None

@app.route("/predict", methods=["POST"])
def predict():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    
    if MOCK_MODE:
        # Simulate processing delay
        time.sleep(1.5)
        # Select a random class index from 0 to 4
        predicted_class_idx = int(np.random.choice([0, 1, 2, 3, 4], p=[0.4, 0.15, 0.20, 0.10, 0.15]))
        predicted_class = disease_classes[predicted_class_idx]
        confidence = float(0.80 + np.random.rand() * 0.18)
        
        return jsonify({
          "prediction": predicted_class,
          "class_index": predicted_class_idx,
          "confidence": confidence,
          "mode": "Simulated"
        })

    try:
        image = Image.open(io.BytesIO(file.read()))
        processed_image = preprocess_image(image)
        
        if processed_image is None:
            return jsonify({"error": "Invalid image format or not a sugarcane leaf image"}), 400

        prediction = model.predict(processed_image)
        predicted_class_idx = np.argmax(prediction, axis=1)[0]
        
        if predicted_class_idx >= len(disease_classes):
            return jsonify({"error": "Prediction out of range"}), 500
            
        predicted_class = disease_classes[predicted_class_idx]
        confidence = float(prediction[0][predicted_class_idx])

        return jsonify({
            "prediction": predicted_class,
            "class_index": int(predicted_class_idx),
            "confidence": confidence,
            "mode": "Production"
        })
    except Exception as e:
        return jsonify({"error": f"Error processing image: {str(e)}"}), 500

if __name__ == "__main__":
    app.run(debug=True, port=5000)