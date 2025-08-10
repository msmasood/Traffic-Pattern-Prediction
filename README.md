# Real-Time Traffic Pattern Prediction

**Overview**
Demo pipeline that simulates GPS telemetry, trains a toy LSTM model for short-term traffic volume forecasting, and provides a Streamlit dashboard to visualize predictions.

## Quickstart
```bash
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python src/generate_sample.py
python src/train_model.py
streamlit run src/dashboard.py
```
