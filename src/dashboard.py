import streamlit as st, pandas as pd, numpy as np, folium
st.title('Traffic Prediction Dashboard (Demo)')
df = pd.read_csv('data/sample_traffic.csv', parse_dates=['datetime'])
st.line_chart(df.set_index('datetime')['traffic_count'].tail(200))
st.write('Run training to update model predictions (demo).')
