from flask import Flask, jsonify
from flask_cors import CORS
import yfinance as yf
import numpy as np
import pandas as pd
import datetime as dt
import requests
from bs4 import BeautifulSoup as soup
from nltk.sentiment.vader import SentimentIntensityAnalyzer
from sklearn.preprocessing import MinMaxScaler
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import GRU, Dense
from sklearn.model_selection import train_test_split
import nltk
import warnings
warnings.filterwarnings("ignore")

nltk.download('vader_lexicon', quiet=True)

app = Flask(__name__)
CORS(app)

TICKERS = {
    # US Stocks
    "Apple": "AAPL", "Microsoft": "MSFT", "Tesla": "TSLA",
    "Amazon": "AMZN", "Google": "GOOG", "Meta": "META",
    "Netflix": "NFLX", "Nvidia": "NVDA", "Intel": "INTC",
    "IBM": "IBM", "Oracle": "ORCL", "Adobe": "ADBE",
    "PayPal": "PYPL", "Cisco": "CSCO", "AMD": "AMD",
    "Uber": "UBER", "Spotify": "SPOT", "Zoom": "ZM",
    # Indian Stocks
    "Zomato": "ZOMATO.NS",
    "Reliance": "RELIANCE.NS",
    "TCS": "TCS.NS",
    "Infosys": "INFY.NS",
    "Wipro": "WIPRO.NS",
    "HDFC Bank": "HDFCBANK.NS",
    "ICICI Bank": "ICICIBANK.NS",
    "SBI": "SBIN.NS",
    "Bajaj Finance": "BAJFINANCE.NS",
    "Tata Motors": "TATAMOTORS.NS",
    "Adani Ports": "ADANIPORTS.NS",
    "Asian Paints": "ASIANPAINT.NS",
    "Maruti": "MARUTI.NS",
    "Sun Pharma": "SUNPHARMA.NS",
    "HCL Tech": "HCLTECH.NS",
    "Airtel": "BHARTIARTL.NS",
    "Axis Bank": "AXISBANK.NS",
    "Kotak Bank": "KOTAKBANK.NS",
    "L&T": "LT.NS",
    "Titan": "TITAN.NS",
    "Nestle India": "NESTLEIND.NS",
    "Hindustan Unilever": "HINDUNILVR.NS",
    "ITC": "ITC.NS",
    "Power Grid": "POWERGRID.NS",
    "NTPC": "NTPC.NS",
    "Adani Green": "ADANIGREEN.NS",
    "Adani Enterprises": "ADANIENT.NS",
    "Tata Steel": "TATASTEEL.NS",
    "JSW Steel": "JSWSTEEL.NS",
    "Coal India": "COALINDIA.NS",
    "ONGC": "ONGC.NS",
    "Mahindra": "M&M.NS",
    "Hero MotoCorp": "HEROMOTOCO.NS",
    "Bajaj Auto": "BAJAJ-AUTO.NS",
    "Dr Reddys": "DRREDDY.NS",
    "Cipla": "CIPLA.NS",
    "Divis Labs": "DIVISLAB.NS",
    "Ultratech Cement": "ULTRACEMCO.NS",
    "Grasim": "GRASIM.NS",
    "Tata Consumer": "TATACONSUM.NS",
    "Indusind Bank": "INDUSINDBK.NS",
    "Tech Mahindra": "TECHM.NS",
}

def gru_predict(ticker):
    today = dt.datetime.now().strftime('%Y-%m-%d')
    one_year_ago = (dt.datetime.now() - dt.timedelta(days=365)).strftime('%Y-%m-%d')
    stock = yf.download(ticker, start=one_year_ago, end=today, interval="1d", progress=False)
    if stock.empty:
        return None, None, None
    data = stock[['Close']]
    actual_prices = data['Close'].tolist()
    actual_dates = [str(d.date()) for d in data.index]
    scaler = MinMaxScaler(feature_range=(0, 1))
    data_scaled = scaler.fit_transform(data)
    def create_sequences(data, time_steps=10):
        x, y = [], []
        for i in range(len(data) - time_steps):
            x.append(data[i:(i + time_steps), 0])
            y.append(data[i + time_steps, 0])
        return np.array(x), np.array(y)
    time_steps = 10
    x, y = create_sequences(data_scaled, time_steps)
    if len(x) < 10:
        return actual_prices, actual_dates, None
    x_train, x_test, y_train, y_test = train_test_split(x, y, test_size=0.2, random_state=42)
    x_train = x_train.reshape(x_train.shape[0], x_train.shape[1], 1)
    x_test  = x_test.reshape(x_test.shape[0], x_test.shape[1], 1)
    model = Sequential([
        GRU(units=50, activation='relu', input_shape=(x_train.shape[1], 1)),
        Dense(units=1)
    ])
    model.compile(optimizer='adam', loss='mean_squared_error')
    model.fit(x_train, y_train, epochs=20, batch_size=32, verbose=0)
    future_sequence = data_scaled[-time_steps:].reshape(1, time_steps, 1)
    future_predictions = []
    for _ in range(10):
        next_pred = model.predict(future_sequence, verbose=0)
        future_predictions.append(next_pred[0, 0])
        future_sequence = np.append(future_sequence[:, 1:, :], [[[next_pred[0, 0]]]], axis=1)
    future_predictions = scaler.inverse_transform(np.array(future_predictions).reshape(-1, 1)).flatten().tolist()
    last_date = data.index[-1]
    future_dates = [str((last_date + dt.timedelta(days=i+1)).date()) for i in range(10)]
    return (
        [round(float(p), 2) for p in actual_prices[-30:]],
        actual_dates[-30:],
        {"prices": [round(float(p), 2) for p in future_predictions], "dates": future_dates}
    )

def get_sentiment_news():
    try:
        site = "https://news.google.com/rss/search?q=stock+market"
        response = requests.get(site, timeout=10)
        sp_page = soup(response.text, "xml")
        titles = sp_page.find_all("title")[1:15]
        dates  = sp_page.find_all("pubDate")[:14]
        analyser = SentimentIntensityAnalyzer()
        news_list = []
        for i, t in enumerate(titles):
            text  = t.get_text()
            score = analyser.polarity_scores(text)["compound"]
            sentiment = "positive" if score >= 0.1 else "negative" if score <= -0.1 else "neutral"
            news_list.append({"title": text, "date": dates[i].get_text() if i < len(dates) else "", "sentiment": sentiment, "score": round(score, 3)})
        return news_list
    except Exception as e:
        return [{"title": f"News fetch error: {e}", "sentiment": "neutral", "score": 0}]

@app.route("/api/stock/<path:name>")
def get_stock(name):
    try:
        # Support any ticker directly — ZOMATO.NS, TATAMOTORS.NS, AAPL etc.
        ticker = TICKERS.get(name, name)
        stock = yf.Ticker(ticker)
        info = stock.info
        # Try multiple revenue fields for Indian stocks
        revenue = info.get("totalRevenue") or info.get("revenue") or 0
        profit = info.get("netIncomeToCommon") or info.get("netIncome") or 0
        market_cap = info.get("marketCap") or 0

        # India stocks — try financials if revenue is 0
        if revenue == 0:
            try:
                fin = stock.financials
                if fin is not None and not fin.empty:
                    for row in ["Total Revenue", "Revenue", "totalRevenue"]:
                        if row in fin.index:
                            revenue = float(fin.loc[row].iloc[0])
                            break
            except:
                pass

        if profit == 0:
            try:
                fin = stock.financials
                if fin is not None and not fin.empty:
                    for row in ["Net Income", "NetIncome", "netIncome"]:
                        if row in fin.index:
                            profit = float(fin.loc[row].iloc[0])
                            break
            except:
                pass

        # Revenue trend — last 4 years
        revenue_trend = []
        try:
            fin = stock.financials
            if fin is not None and not fin.empty:
                for row in ["Total Revenue", "Revenue"]:
                    if row in fin.index:
                        revenue_trend = [round(float(v)/1e6, 0) for v in fin.loc[row].values[:5] if v and str(v) != "nan"]
                        revenue_trend = list(reversed(revenue_trend))
                        break
        except:
            pass

        currency = info.get("currency", "USD")

        return jsonify({
            "name": name,
            "ticker": ticker,
            "price": round(float(info.get("currentPrice", 0) or info.get("regularMarketPrice", 0) or 0), 2),
            "marketCap": round(float(market_cap) / 1e6, 0),
            "pe": round(float(info.get("trailingPE", 0) or 0), 1),
            "revenue": round(float(revenue) / 1e6, 0),
            "profit": round(float(profit) / 1e6, 0),
            "growth": round(float(info.get("revenueGrowth", 0) or 0) * 100, 1),
            "roce": round(float(info.get("returnOnEquity", 0) or 0) * 100, 1),
            "sector": info.get("sector") or info.get("industry") or "Technology",
            "currency": currency,
            "revenueTrend": revenue_trend,
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/predict/<path:name>")
def predict(name):
    try:
        ticker = TICKERS.get(name, name)
        actual_prices, actual_dates, forecast = gru_predict(ticker)
        if actual_prices is None:
            return jsonify({"error": "No data"}), 404
        return jsonify({
            "ticker": ticker,
            "actual_prices": actual_prices,
            "actual_dates": actual_dates,
            "forecast": forecast,
            "algorithm": "GRU (Gated Recurrent Unit) + MinMaxScaler"
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/peers")
def get_peers():
    peers = []
    for name, ticker in TICKERS.items():
        try:
            info = yf.Ticker(ticker).info
            peers.append({
                "name": name, "ticker": ticker,
                "sector": info.get("sector", "Technology"),
                "marketCap": round(info.get("marketCap", 0) / 1e6, 0),
                "pe": round(info.get("trailingPE", 0) or 0, 1),
                "growth": round((info.get("revenueGrowth", 0) or 0) * 100, 1),
                "roce": round((info.get("returnOnEquity", 0) or 0) * 100, 1),
            })
        except:
            pass
    peers.sort(key=lambda x: x["marketCap"], reverse=True)
    for i, p in enumerate(peers):
        p["rank"] = i + 1
        p["status"] = "Leading" if i == 0 else "Active"
    return jsonify(peers)

@app.route("/api/news")
def get_news():
    return jsonify(get_sentiment_news())

if __name__ == "__main__":
    print("="*50)
    print("Finance Pulse API - GRU + VADER + yfinance")
    print("="*50)
    app.run(debug=True, port=5000)
