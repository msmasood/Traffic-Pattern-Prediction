import pandas as pd, numpy as np
dates = pd.date_range('2024-01-01', periods=500, freq='H')
traffic = 100 + (np.sin(np.arange(len(dates))/24*2*np.pi)*20) + np.random.randn(len(dates))*5
df = pd.DataFrame({'datetime': dates, 'traffic_count': traffic.astype(int)})
df.to_csv('data/sample_traffic.csv', index=False)
print('Sample traffic written to data/sample_traffic.csv')
