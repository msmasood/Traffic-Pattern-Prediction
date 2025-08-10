import pandas as pd, numpy as np
from tensorflow.keras import Sequential
from tensorflow.keras.layers import LSTM, Dense
import joblib, os
def create_sequences(x, seq_len=24):
    X, y = [], []
    for i in range(len(x)-seq_len):
        X.append(x[i:i+seq_len])
        y.append(x[i+seq_len])
    return np.array(X), np.array(y)
if __name__ == '__main__':
    os.makedirs('models', exist_ok=True)
    df = pd.read_csv('data/sample_traffic.csv', parse_dates=['datetime'])
    series = df['traffic_count'].values.astype(float)
    X,y = create_sequences(series, 24)
    X = X.reshape((X.shape[0], X.shape[1], 1))
    model = Sequential([LSTM(32, input_shape=(X.shape[1],1)), Dense(1)])
    model.compile(optimizer='adam', loss='mse')
    model.fit(X,y,epochs=3,batch_size=32,verbose=1)
    model.save('models/traffic_lstm.h5')
    print('Model trained and saved to models/traffic_lstm.h5')
