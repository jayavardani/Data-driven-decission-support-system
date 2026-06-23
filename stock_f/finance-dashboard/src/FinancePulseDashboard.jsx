import { useState, useEffect, useRef, useCallback } from "react";

const COMPANY_NAMES = ["Apple","Microsoft","Tesla","Amazon","Google","Meta","Netflix","Nvidia","Intel","IBM","Oracle","Adobe","PayPal","Cisco","AMD","Uber","Spotify","Zoom"];

const FALLBACK = {
  Apple:{sector:"Technology",revenue:4000,profit:5100,marketCap:60750,pe:40,roce:9,growth:12,revenueTrend:[47650,48320,50130,49780,52400]},
  Microsoft:{sector:"Finance",revenue:28400,profit:9800,marketCap:25497,pe:35,roce:18,growth:15,revenueTrend:[23879,25000,26500,27000,28400]},
  Tesla:{sector:"Healthcare",revenue:23600,profit:9500,marketCap:73852,pe:55,roce:14,growth:18,revenueTrend:[20344,21000,22500,21800,23600]},
  Amazon:{sector:"Energy",revenue:39000,profit:7000,marketCap:53980,pe:48,roce:11,growth:20,revenueTrend:[34421,35000,37000,36500,39000]},
  Google:{sector:"Consumer",revenue:35000,profit:4500,marketCap:112906,pe:28,roce:16,growth:14,revenueTrend:[29959,31000,32500,33000,35000]},
  Meta:{sector:"Technology",revenue:45000,profit:7200,marketCap:144107,pe:45,roce:23,growth:-10,revenueTrend:[39696,41000,42500,43000,45000]},
  Netflix:{sector:"Finance",revenue:30000,profit:2100,marketCap:168837,pe:21,roce:7,growth:14,revenueTrend:[26183,27000,28000,28500,30000]},
  Nvidia:{sector:"Healthcare",revenue:62000,profit:18000,marketCap:185206,pe:18,roce:24,growth:30,revenueTrend:[43549,46000,50000,55000,62000]},
  Intel:{sector:"Energy",revenue:15000,profit:5500,marketCap:40241,pe:22,roce:12,growth:8,revenueTrend:[13645,14000,13500,14200,15000]},
  IBM:{sector:"Consumer",revenue:24800,profit:3100,marketCap:110831,pe:19,roce:15,growth:6,revenueTrend:[22641,23000,23500,24000,24800]},
  Oracle:{sector:"Technology",revenue:29000,profit:4000,marketCap:58164,pe:32,roce:17,growth:22,revenueTrend:[22981,24000,25500,27000,29000]},
  Adobe:{sector:"Finance",revenue:13500,profit:2100,marketCap:61561,pe:38,roce:19,growth:16,revenueTrend:[10407,11000,11800,12500,13500]},
  PayPal:{sector:"Healthcare",revenue:12800,profit:4200,marketCap:120851,pe:20,roce:15,growth:21,revenueTrend:[10571,11000,11500,12000,12800]},
  Cisco:{sector:"Energy",revenue:13500,profit:7000,marketCap:151123,pe:23,roce:31,growth:25,revenueTrend:[11278,11800,12200,12800,13500]},
  AMD:{sector:"Consumer",revenue:14000,profit:5000,marketCap:160541,pe:56,roce:15,growth:29,revenueTrend:[9277,10000,11000,12500,14000]},
  Uber:{sector:"Technology",revenue:52000,profit:9500,marketCap:192012,pe:36,roce:12,growth:27,revenueTrend:[42215,44000,46000,48000,52000]},
  Spotify:{sector:"Finance",revenue:52000,profit:3500,marketCap:98941,pe:42,roce:8,growth:19,revenueTrend:[43873,45000,47000,49000,52000]},
  Zoom:{sector:"Energy",revenue:5500,profit:1100,marketCap:148503,pe:23,roce:17,growth:6,revenueTrend:[4600,4800,5000,5200,5500]},
};

const FALLBACK_NEWS = [
  {title:"AI stocks are leading today's market.",sentiment:"positive"},
  {title:"Technology sector shows strong momentum.",sentiment:"positive"},
  {title:"Investors focus on quarterly earnings.",sentiment:"neutral"},
  {title:"Global market remains volatile.",sentiment:"neutral"},
  {title:"Healthcare shares gain attention.",sentiment:"positive"},
  {title:"S&P 500 posts another record high.",sentiment:"positive"},
  {title:"Federal Reserve holds interest rates steady.",sentiment:"neutral"},
  {title:"Oil prices drop amid supply concerns.",sentiment:"negative"},
];

const C = {bg:"#0d1117",card:"#161b22",border:"#21262d",blue:"#58a6ff",green:"#3fb950",orange:"#f78166",purple:"#bc8cff",text:"#e6edf3",muted:"#8b949e",dim:"#30363d"};
const fmtM = (n) => `$${Number(n).toLocaleString()}M`;
const API = "http://127.0.0.1:5000";

export default function App() {
  const [company1, setCompany1] = useState("Apple");
  const [company2, setCompany2] = useState("Microsoft");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [stockData, setStockData] = useState(FALLBACK);
  const [peers, setPeers] = useState([]);
  const [news, setNews] = useState(FALLBACK_NEWS);
  const [prediction, setPrediction] = useState(null);
  const [aiInsight, setAiInsight] = useState("");
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [liveStatus, setLiveStatus] = useState("checking");
  const [loadingPred, setLoadingPred] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const revChartRef = useRef(null);
  const peerChartRef = useRef(null);
  const donutRef = useRef(null);
  const predRef = useRef(null);
  const charts = useRef({});

  const DEFAULT_DATA = {sector:"Technology",revenue:0,profit:0,marketCap:0,pe:0,roce:0,growth:0,revenueTrend:[0,0,0,0,0]};
  const c1 = stockData[company1] || FALLBACK[company1] || DEFAULT_DATA;
  const c2 = stockData[company2] || FALLBACK[company2] || DEFAULT_DATA;

  const fetchStock = useCallback(async (name, setLive) => {
    try {
      const res = await fetch(`${API}/api/stock/${name}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setStockData(prev => ({ ...prev, [name]: { ...prev[name], ...data } }));
      if (setLive) setLiveStatus("live");
    } catch {
      if (setLive) setLiveStatus("offline");
    }
  }, []);

  const fetchPrediction = useCallback(async (name) => {
    setLoadingPred(true);
    try {
      const res = await fetch(`${API}/api/predict/${name}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setPrediction(data);
    } catch {
      setPrediction(null);
    }
    setLoadingPred(false);
  }, []);

  const fetchPeers = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/peers`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setPeers(data);
    } catch {
      const fb = Object.entries(FALLBACK)
        .map(([name, d]) => ({ name, ...d }))
        .sort((a, b) => b.marketCap - a.marketCap)
        .map((c, i) => ({ ...c, rank: i + 1, status: i === 0 ? "Leading" : "Active" }));
      setPeers(fb);
    }
  }, []);

  const fetchNews = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/news`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setNews(data);
    } catch {
      setNews(FALLBACK_NEWS);
    }
  }, []);

  useEffect(() => {
    fetchStock(company1, true);
    fetchStock(company2, false);
    fetchPrediction(company1);
    fetchPeers();
    fetchNews();
    const interval = setInterval(() => {
      fetchStock(company1, true);
      fetchStock(company2, false);
      fetchNews();
    }, 60000);
    return () => clearInterval(interval);
  }, [company1, company2, fetchStock, fetchPrediction, fetchPeers, fetchNews]);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js";
    script.onload = () => initCharts();
    document.head.appendChild(script);
    return () => { if (document.head.contains(script)) document.head.removeChild(script); };
  }, []); // eslint-disable-line

  useEffect(() => {
    if (window.Chart) initCharts();
  }, [company1, company2, stockData, prediction]); // eslint-disable-line

  function destroyAll() {
    Object.values(charts.current).forEach(c => { try { c.destroy(); } catch {} });
    charts.current = {};
  }

  function initCharts() {
    if (!window.Chart) return;
    destroyAll();
    const trend = c1.revenueTrend || [47650,48320,50130,49780,52400];
    const trendLabels = [2021,2022,2023,2024,2025];

    // Revenue Trend
    if (revChartRef.current) {
      charts.current.rev = new window.Chart(revChartRef.current, {
        type: "line",
        data: { labels: trendLabels, datasets: [{ label: company1, data: trend, borderColor: C.blue, backgroundColor: "rgba(88,166,255,0.1)", fill: true, tension: 0.4, pointRadius: 4, pointBackgroundColor: C.blue }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: C.muted, boxWidth: 12, font: { size: 11 } } } }, scales: { x: { ticks: { color: C.muted, font:{size:10} }, grid: { color: C.dim } }, y: { ticks: { color: C.muted, font:{size:10}, callback: v => `${(v/1000).toFixed(0)}k` }, grid: { color: C.dim } } } }
      });
    }

    // Peer Comparison
    if (peerChartRef.current) {
      charts.current.peer = new window.Chart(peerChartRef.current, {
        type: "bar",
        data: { labels: ["Revenue","Profit","Mkt Cap/100","ROCE×100"], datasets: [
          { label: company1, data: [c1.revenue, c1.profit, Math.round(c1.marketCap/100), c1.roce*100], backgroundColor: "rgba(88,166,255,0.75)" },
          { label: company2, data: [c2.revenue, c2.profit, Math.round(c2.marketCap/100), c2.roce*100], backgroundColor: "rgba(63,185,80,0.75)" }
        ]},
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: C.muted, boxWidth: 12, font:{size:11} } } }, scales: { x: { ticks: { color: C.muted, font:{size:10} }, grid: { color: C.dim } }, y: { ticks: { color: C.muted, font:{size:10} }, grid: { color: C.dim } } } }
      });
    }

    // Donut
    if (donutRef.current) {
      const r = c1.revenue;
      charts.current.donut = new window.Chart(donutRef.current, {
        type: "doughnut",
        data: { labels: ["COGS","Opex","Net Income"], datasets: [{ data: [Math.round(r*.42), Math.round(r*.35), Math.round(r*.23)], backgroundColor: ["#f78166","#58a6ff","#3fb950"], borderWidth: 2, borderColor: C.card }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: "60%", plugins: { legend: { position:"top", labels: { color: C.muted, boxWidth:10, font:{size:10} } } } }
      });
    }

    // GRU Prediction Chart
    if (predRef.current) {
      let histPrices, histDates, forecastPrices, forecastDates;
      if (prediction && prediction.actual_prices) {
        histPrices = prediction.actual_prices.slice(-20);
        histDates = prediction.actual_dates.slice(-20).map(d => d.slice(5));
        forecastPrices = prediction.forecast ? prediction.forecast.prices : [];
        forecastDates = prediction.forecast ? prediction.forecast.dates.map(d => d.slice(5)) : [];
      } else {
        histPrices = trend;
        histDates = trendLabels.map(String);
        forecastPrices = trend.slice(-3).map((v,i) => Math.round(v * (1 + (i+1)*0.03)));
        forecastDates = ["F1","F2","F3"];
      }
      const allLabels = [...histDates, ...forecastDates];
      const histData = [...histPrices, ...forecastDates.map(()=>null)];
      const foreData = [...histDates.map(()=>null), histPrices[histPrices.length-1], ...forecastPrices];
      charts.current.pred = new window.Chart(predRef.current, {
        type: "line",
        data: { labels: allLabels, datasets: [
          { label:"Historical", data: histData, borderColor: "#bc8cff", pointRadius: 0, tension: 0.3, borderWidth: 2, spanGaps: false },
          { label:"GRU Forecast", data: foreData, borderColor: "#f78166", borderDash:[5,4], pointRadius: 3, pointBackgroundColor:"#f78166", tension: 0.3, borderWidth: 2, spanGaps: false }
        ]},
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: C.muted, boxWidth:12, font:{size:11} } } }, scales: { x: { ticks: { color: C.muted, font:{size:9}, maxTicksLimit:6 }, grid: { color: C.dim } }, y: { ticks: { color: C.muted, font:{size:10}, callback: v=>`$${v}` }, grid: { color: C.dim } } } }
      });
    }
  }

  async function fetchInsight() {
    setLoadingInsight(true);
    setAiInsight("");
    try {
      const prompt = `You are a financial analyst. Give a crisp 3-sentence insight comparing ${company1} vs ${company2}:
${company1}: Revenue $${c1.revenue}M, Profit $${c1.profit}M, Market Cap $${c1.marketCap}M, P/E ${c1.pe}, ROCE ${c1.roce}%, Growth ${c1.growth}%.
${company2}: Revenue $${c2.revenue}M, Profit $${c2.profit}M, Market Cap $${c2.marketCap}M, P/E ${c2.pe}, ROCE ${c2.roce}%, Growth ${c2.growth}%.
Mention GRU neural network used for price prediction and VADER for sentiment. Be specific.`;
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, messages: [{ role: "user", content: prompt }] })
      });
      const data = await res.json();
      setAiInsight(data.content?.map(b => b.text||"").join("") || "Unable to fetch.");
    } catch { setAiInsight("AI insight unavailable."); }
    setLoadingInsight(false);
  }

  const ALL_COMPANIES = [
    // US
    ...COMPANY_NAMES,
    // India — directly by name!
    "Zomato","Reliance","TCS","Infosys","Wipro","HDFC Bank","ICICI Bank",
    "SBI","Bajaj Finance","Tata Motors","Adani Ports","Asian Paints","Maruti",
    "Sun Pharma","HCL Tech","Airtel","Axis Bank","Kotak Bank","L&T","Titan",
    "Nestle India","Hindustan Unilever","ITC","Power Grid","NTPC","Adani Green",
    "Adani Enterprises","Tata Steel","JSW Steel","Coal India","ONGC","Mahindra",
    "Hero MotoCorp","Bajaj Auto","Dr Reddys","Cipla","Divis Labs",
    "Ultratech Cement","Grasim","Tata Consumer","Indusind Bank","Tech Mahindra",
  ];

  const TICKER_MAP = {
    "Reliance":"RELIANCE.NS","TCS":"TCS.NS","Infosys":"INFY","Wipro":"WIPRO.NS",
    "HDFC Bank":"HDFCBANK.NS","ICICI Bank":"ICICIBANK.NS","SBI":"SBIN.NS","Bajaj Finance":"BAJFINANCE.NS",
    "Samsung":"005930.KS","Sony":"SONY","Toyota":"TM","Honda":"HMC","BMW":"BMW.DE","Mercedes":"MBG.DE","Volkswagen":"VOW3.DE",
    "TSMC":"TSM","Qualcomm":"QCOM","Broadcom":"AVGO","Texas Instruments":"TXN","Micron":"MU",
    "JPMorgan":"JPM","Goldman Sachs":"GS","Morgan Stanley":"MS","Bank of America":"BAC","Wells Fargo":"WFC",
    "Johnson & Johnson":"JNJ","Pfizer":"PFE","Moderna":"MRNA","AstraZeneca":"AZN","Novartis":"NVS",
    "Berkshire Hathaway":"BRK-B","Visa":"V","Mastercard":"MA","American Express":"AXP",
    "Disney":"DIS","Warner Bros":"WBD","Snap":"SNAP","Twitter":"X","Pinterest":"PINS",
    "Shopify":"SHOP","Salesforce":"CRM","ServiceNow":"NOW","Workday":"WDAY","Snowflake":"SNOW","Palantir":"PLTR",
  };

  const handleSearch = (val) => {
    setSearchQuery(val);
    if (val.trim() === "") { setSearchResults([]); setShowDropdown(false); return; }
    const results = ALL_COMPANIES.filter(n => n.toLowerCase().includes(val.toLowerCase()));
    setSearchResults(results.slice(0, 8));
    setShowDropdown(true);
  };

  const selectFromSearch = (name) => {
    const ticker = TICKER_MAP[name] || name.toUpperCase();
    const displayName = name;
    // Add empty placeholder so no undefined error
    setStockData(prev => ({
      ...prev,
      [displayName]: prev[displayName] || { sector:"Loading...", revenue:0, profit:0, marketCap:0, pe:0, roce:0, growth:0, revenueTrend:[0,0,0,0,0] }
    }));
    setCompany1(displayName);
    // Fetch live data using ticker
    fetch(`${API}/api/stock/${ticker}`)
      .then(r => r.json())
      .then(data => {
        setStockData(prev => ({ ...prev, [displayName]: { ...DEFAULT_DATA, ...data, name: displayName } }));
        setLiveStatus("live");
      })
      .catch(() => setLiveStatus("offline"));
    fetch(`${API}/api/predict/${ticker}`)
      .then(r => r.json())
      .then(data => setPrediction(data))
      .catch(() => setPrediction(null));
    setSearchQuery(displayName);
    setShowDropdown(false);
  };

  const card = { background:C.card, border:`1px solid ${C.border}`, borderRadius:10, padding:"14px 16px" };
  const tabBtn = (t) => ({ padding:"6px 16px", borderRadius:6, cursor:"pointer", fontSize:12, fontWeight:500, background: activeTab===t ? C.blue : "transparent", color: activeTab===t ? "#fff" : C.muted, border:`1px solid ${activeTab===t ? C.blue : C.border}` });

  const peersToShow = peers.length > 0 ? peers : Object.entries(FALLBACK).map(([name,d])=>({name,...d})).sort((a,b)=>b.marketCap-a.marketCap).map((c,i)=>({...c,rank:i+1,status:i===0?"Leading":"Active"}));

  return (
    <div style={{background:C.bg,minHeight:"100vh",color:C.text,fontFamily:"'Segoe UI',sans-serif"}}>
      {/* Header */}
      <div style={{background:C.card,borderBottom:`1px solid ${C.border}`,padding:"14px 20px",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10}}>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <h1 style={{margin:0,fontSize:18,fontWeight:700}}>Finance Pulse Dashboard</h1>
            <span style={{fontSize:11,padding:"3px 8px",borderRadius:12,background:liveStatus==="live"?"rgba(63,185,80,0.15)":"rgba(247,129,102,0.15)",color:liveStatus==="live"?C.green:C.orange,border:`1px solid ${liveStatus==="live"?C.green:C.orange}`}}>
              {liveStatus==="live"?"● LIVE DATA":liveStatus==="checking"?"● Connecting...":"● Demo Mode"}
            </span>
          </div>
          <p style={{margin:"3px 0 0",fontSize:12,color:C.muted}}>Realtime financial analytics dashboard with live peer comparison.</p>
        </div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
          {/* Search Bar */}
          <div style={{position:"relative"}}>
            <div style={{display:"flex",alignItems:"center",background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,padding:"5px 10px",gap:6}}>
              <span style={{color:C.muted,fontSize:13}}>🔍</span>
              <input
                type="text"
                placeholder="Search company or ticker (eg: ZOMATO.NS)..."
                value={searchQuery}
                onChange={e => handleSearch(e.target.value)}
                onFocus={() => searchQuery && setShowDropdown(true)}
                onBlur={() => setTimeout(() => setShowDropdown(false), 300)}
                onKeyDown={e => {
                  if (e.key === "Enter" && searchQuery.trim()) {
                    selectFromSearch(searchQuery.trim());
                  }
                }}
                style={{background:"transparent",border:"none",outline:"none",color:C.text,fontSize:12,width:240}}
              />
              {searchQuery && (
                <span onClick={()=>{setSearchQuery("");setSearchResults([]);setShowDropdown(false);}} style={{color:C.muted,cursor:"pointer",fontSize:13}}>✕</span>
              )}
            </div>
            {showDropdown && searchResults.length > 0 && (
              <div style={{position:"absolute",top:"100%",left:0,right:0,background:C.card,border:`1px solid ${C.border}`,borderRadius:6,zIndex:999,marginTop:4,maxHeight:200,overflowY:"auto",minWidth:280}}>
                {searchResults.map(name => (
                  <div key={name} onMouseDown={() => selectFromSearch(name)}
                    style={{padding:"8px 12px",fontSize:12,cursor:"pointer",color:C.text,borderBottom:`1px solid ${C.dim}`,display:"flex",justifyContent:"space-between"}}
                    onMouseEnter={e => e.currentTarget.style.background="#21262d"}
                    onMouseLeave={e => e.currentTarget.style.background="transparent"}
                  >
                    <span>{name}</span>
                    <span style={{color:C.muted,fontSize:10}}>{TICKER_MAP[name] || name}</span>
                  </div>
                ))}
                <div style={{padding:"6px 12px",fontSize:10,color:C.muted,borderTop:`1px solid ${C.dim}`}}>
                  💡 Any ticker type panni Enter press pannalum! Eg: ZOMATO.NS, TATAMOTORS.NS, AAPL
                </div>
              </div>
            )}
            {showDropdown && searchResults.length === 0 && searchQuery.trim() !== "" && (
              <div style={{position:"absolute",top:"100%",left:0,background:C.card,border:`1px solid ${C.border}`,borderRadius:6,zIndex:999,marginTop:4,padding:"10px 12px",minWidth:280}}>
                <div style={{fontSize:11,color:C.muted,marginBottom:6}}>No match found — Enter press pannina live fetch pannudu!</div>
                <div style={{fontSize:10,color:C.dim}}>
                  💡 India stocks: ZOMATO.NS, TATAMOTORS.NS, RELIANCE.NS<br/>
                  💡 US stocks: AAPL, TSLA, NVDA<br/>
                  💡 Enter press pannina yfinance fetch pannudu!
                </div>
              </div>
            )}
          </div>
          <select style={{background:C.card,border:`1px solid ${C.border}`,color:C.text,borderRadius:6,padding:"5px 10px",fontSize:12}} value={company1} onChange={e=>{setCompany1(e.target.value);fetchPrediction(e.target.value);}}>
            {COMPANY_NAMES.map(n=><option key={n}>{n}</option>)}
          </select>
          <select style={{background:C.card,border:`1px solid ${C.border}`,color:C.text,borderRadius:6,padding:"5px 10px",fontSize:12}} value={company2} onChange={e=>setCompany2(e.target.value)}>
            {COMPANY_NAMES.map(n=><option key={n}>{n}</option>)}
          </select>
          <button onClick={()=>{fetchStock(company1,true);fetchStock(company2,false);fetchPrediction(company1);fetchNews();}} style={{background:"transparent",border:`1px solid ${C.border}`,color:C.muted,borderRadius:6,padding:"5px 12px",fontSize:12,cursor:"pointer"}}>↻ Refresh</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{padding:"10px 20px",display:"flex",gap:6,borderBottom:`1px solid ${C.border}`}}>
        {["dashboard","peers","analytics","snapshot"].map(t=>(
          <button key={t} style={tabBtn(t)} onClick={()=>setActiveTab(t)}>{t.charAt(0).toUpperCase()+t.slice(1)}</button>
        ))}
      </div>

      <div style={{padding:"16px 20px"}}>

        {activeTab==="dashboard" && <>
          {/* Algorithm badges */}
          <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap",padding:"8px 12px",background:"rgba(188,140,255,0.05)",border:"1px solid rgba(188,140,255,0.2)",borderRadius:8}}>
            <span style={{fontSize:11,color:C.purple,fontWeight:600}}>Algorithms:</span>
            {[["GRU Neural Network","#bc8cff"],["MinMaxScaler","#58a6ff"],["VADER Sentiment","#3fb950"],["yfinance Live","#f78166"]].map(([label,col])=>(
              <span key={label} style={{fontSize:10,padding:"2px 8px",borderRadius:4,background:`${col}22`,color:col,border:`1px solid ${col}44`}}>{label}</span>
            ))}
          </div>

          {/* KPIs */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:16}}>
            {[
              {label:"Revenue",value:fmtM(c1.revenue)},
              {label:"Profit",value:fmtM(c1.profit)},
              {label:"P/E Ratio",value:c1.pe},
              {label:"ROCE",value:`${c1.roce}%`},
            ].map(({label,value})=>(
              <div key={label} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:8,padding:"12px 16px"}}>
                <div style={{fontSize:11,color:C.muted,marginBottom:6}}>{label}</div>
                <div style={{fontSize:22,fontWeight:700}}>{value}</div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
            <div style={card}>
              <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>Revenue Trend</div>
              <div style={{position:"relative",height:220}}><canvas ref={revChartRef} role="img" aria-label="Revenue trend"></canvas></div>
            </div>
            <div style={card}>
              <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>Peer Comparison Chart</div>
              <div style={{position:"relative",height:220}}><canvas ref={peerChartRef} role="img" aria-label="Peer comparison"></canvas></div>
            </div>
          </div>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:14,marginBottom:14}}>
            <div style={card}>
              <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>Profitability Mix</div>
              <div style={{position:"relative",height:180}}><canvas ref={donutRef} role="img" aria-label="Profitability"></canvas></div>
            </div>
            <div style={card}>
              <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>
                GRU Price Prediction
                <span style={{marginLeft:6,fontSize:10,padding:"2px 6px",borderRadius:4,background:"rgba(188,140,255,0.15)",color:C.purple}}>GRU+MinMaxScaler</span>
              </div>
              {loadingPred && <div style={{fontSize:11,color:C.muted,textAlign:"center",paddingTop:60}}>GRU Model Running...</div>}
              <div style={{position:"relative",height:180}}><canvas ref={predRef} role="img" aria-label="GRU prediction"></canvas></div>
            </div>
            <div style={card}>
              <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>
                Live Stock News
                <span style={{marginLeft:6,fontSize:10,color:liveStatus==="live"?C.green:C.muted}}>{liveStatus==="live"?"● VADER Live":"● Demo"}</span>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:8,maxHeight:180,overflowY:"auto"}}>
                {news.map((n,i)=>(
                  <div key={i} style={{fontSize:11,color:C.muted,paddingBottom:7,borderBottom:`1px solid ${C.dim}`,lineHeight:1.5}}>
                    <span style={{marginRight:5,color:n.sentiment==="positive"?C.green:n.sentiment==="negative"?C.orange:C.muted}}>
                      {n.sentiment==="positive"?"▲":n.sentiment==="negative"?"▼":"●"}
                    </span>
                    {n.title}
                    {n.score!==undefined && <span style={{float:"right",fontSize:9,color:n.score>0?C.green:n.score<0?C.orange:C.muted}}>{n.score>0?"+":""}{Number(n.score).toFixed(2)}</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Peer Table in Dashboard */}
          <div style={{...card,marginBottom:14}}>
            <div style={{fontSize:13,fontWeight:600,marginBottom:12}}>Peer Comparison Table</div>
            <div style={{overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                <thead>
                  <tr style={{borderBottom:`1px solid ${C.border}`}}>
                    {["Rank","Company","Sector","Market Cap","P/E","Growth %","ROCE %","Status"].map(h=>(
                      <th key={h} style={{padding:"8px 12px",textAlign:"left",color:C.blue,fontWeight:600,whiteSpace:"nowrap"}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {peersToShow.slice(0,8).map((c,i)=>(
                    <tr key={c.name} style={{borderBottom:`1px solid ${C.dim}`,background:i%2===0?"transparent":"rgba(255,255,255,0.02)"}}>
                      <td style={{padding:"8px 12px",color:C.muted}}>{c.rank}</td>
                      <td style={{padding:"8px 12px",color:C.blue,fontWeight:500}}>{c.name}</td>
                      <td style={{padding:"8px 12px",color:C.muted}}>{c.sector}</td>
                      <td style={{padding:"8px 12px"}}>{fmtM(c.marketCap)}</td>
                      <td style={{padding:"8px 12px"}}>{c.pe}</td>
                      <td style={{padding:"8px 12px",color:c.growth>0?C.green:C.orange,fontWeight:600}}>{c.growth>0?"+":""}{c.growth}%</td>
                      <td style={{padding:"8px 12px"}}>{c.roce}%</td>
                      <td style={{padding:"8px 12px",color:c.rank===1?C.green:C.muted,fontWeight:c.rank===1?700:400}}>{c.status}{c.rank===1?" 🚀":""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* AI Insight */}
          <div style={card}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <div style={{fontSize:13,fontWeight:600}}>AI Analyst Insight — {company1} vs {company2}</div>
              <button onClick={fetchInsight} disabled={loadingInsight} style={{background:C.blue,color:"#fff",border:"none",borderRadius:6,padding:"6px 14px",fontSize:11,cursor:"pointer",opacity:loadingInsight?0.6:1}}>
                {loadingInsight?"Analyzing...":"Generate Insight"}
              </button>
            </div>
            {aiInsight && <p style={{margin:0,fontSize:12,color:C.muted,lineHeight:1.7}}>{aiInsight}</p>}
            {!aiInsight && !loadingInsight && <p style={{margin:0,fontSize:12,color:C.dim}}>Click Generate Insight for AI-powered analysis.</p>}
          </div>
        </>}

        {activeTab==="peers" && (
          <div style={card}>
            <div style={{fontSize:15,fontWeight:700,marginBottom:14}}>Peer Comparison</div>
            <div style={{overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                <thead>
                  <tr style={{borderBottom:`1px solid ${C.border}`}}>
                    {["Rank","Company","Sector","Market Cap","P/E","Growth %","ROCE %","Status"].map(h=>(
                      <th key={h} style={{padding:"10px 12px",textAlign:"left",color:C.blue,fontWeight:600}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {peersToShow.map((c,i)=>(
                    <tr key={c.name} style={{borderBottom:`1px solid ${C.dim}`,background:i%2===0?"transparent":"rgba(255,255,255,0.02)"}}>
                      <td style={{padding:"10px 12px",color:C.muted}}>{c.rank}</td>
                      <td style={{padding:"10px 12px",color:C.blue,fontWeight:500}}>{c.name}</td>
                      <td style={{padding:"10px 12px",color:C.muted}}>{c.sector}</td>
                      <td style={{padding:"10px 12px"}}>{fmtM(c.marketCap)}</td>
                      <td style={{padding:"10px 12px"}}>{c.pe}</td>
                      <td style={{padding:"10px 12px",color:c.growth>0?C.green:C.orange,fontWeight:600}}>{c.growth>0?"+":""}{c.growth}%</td>
                      <td style={{padding:"10px 12px"}}>{c.roce}%</td>
                      <td style={{padding:"10px 12px",color:c.rank===1?C.green:C.muted,fontWeight:c.rank===1?700:400}}>{c.status}{c.rank===1?" 🚀":""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab==="analytics" && (
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
            {[company1,company2].map((name,idx)=>{
              const d = stockData[name]||FALLBACK[name];
              const col = idx===0?C.blue:C.green;
              return (
                <div key={name} style={card}>
                  <div style={{fontSize:13,fontWeight:600,color:col,marginBottom:12}}>{name}</div>
                  {[["Revenue",fmtM(d.revenue)],["Profit",fmtM(d.profit)],["Market Cap",fmtM(d.marketCap)],["P/E",d.pe],["ROCE",`${d.roce}%`],["Growth",`${d.growth>0?"+":""}${d.growth}%`],["Sector",d.sector]].map(([l,v])=>(
                    <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:`1px solid ${C.dim}`,fontSize:12}}>
                      <span style={{color:C.muted}}>{l}</span>
                      <span style={{fontWeight:600,color:col}}>{v}</span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}

        {activeTab==="snapshot" && (
          <div style={card}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <div style={{fontSize:15,fontWeight:700}}>Company Snapshot</div>
              <div style={{fontSize:11,color:C.muted}}>Realtime Overview</div>
            </div>
            <div style={{overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                <thead>
                  <tr style={{borderBottom:`1px solid ${C.border}`}}>
                    {["Company","Sector","Revenue","Profit","Market Cap","Growth"].map(h=>(
                      <th key={h} style={{padding:"8px 12px",textAlign:"left",color:C.muted,fontWeight:500}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(stockData).map(([name,d],i)=>(
                    <tr key={name} style={{borderBottom:`1px solid ${C.dim}`,background:i%2===0?"transparent":"rgba(255,255,255,0.015)"}}>
                      <td style={{padding:"8px 12px",fontWeight:500}}>{name}</td>
                      <td style={{padding:"8px 12px",color:C.muted}}>{d.sector}</td>
                      <td style={{padding:"8px 12px"}}>{fmtM(d.revenue)}</td>
                      <td style={{padding:"8px 12px"}}>{fmtM(d.profit)}</td>
                      <td style={{padding:"8px 12px",color:C.blue}}>{fmtM(d.marketCap)}</td>
                      <td style={{padding:"8px 12px",color:d.growth>0?C.green:C.orange}}>{d.growth>0?"+":""}{d.growth}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse{0%,80%,100%{opacity:.2;transform:scale(.8)}40%{opacity:1;transform:scale(1)}}
        select option{background:#161b22;color:#e6edf3;}
        ::-webkit-scrollbar{width:5px;height:5px;}
        ::-webkit-scrollbar-track{background:#0d1117;}
        ::-webkit-scrollbar-thumb{background:#30363d;border-radius:3px;}
      `}</style>
    </div>
  );
}
