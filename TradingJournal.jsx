import { useState, useMemo, useEffect } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from "recharts";

const SAMPLE_TRADES = [
  {id:1,date:"2025-01-06",symbol:"AAPL",asset:"Stocks",side:"Long",entry:222.5,exit:231.8,size:80,sl:218,tp:235,confidence:8,setup:"Breakout",emotion:"Confident",reason:"Bull flag breakout on daily after earnings gap-up hold. Volume surging above 20-day avg.",notes:"Perfect entry, should have held longer.",pnl:744},
  {id:2,date:"2025-01-10",symbol:"EUR/USD",asset:"Forex",side:"Short",entry:1.092,exit:1.0855,size:50000,sl:1.096,tp:1.082,confidence:7,setup:"Reversal",emotion:"Calm",reason:"Double top on H4 at key resistance. RSI divergence. ECB dovish tone.",notes:"Textbook setup. Managed risk well.",pnl:325},
  {id:3,date:"2025-01-14",symbol:"BTC/USD",asset:"Crypto",side:"Long",entry:94500,exit:91200,size:0.5,sl:92000,tp:100000,confidence:4,setup:"Trend-Follow",emotion:"FOMO",reason:"Chasing breakout above 94k. Didn't wait for retest.",notes:"Entered impulsively. FOMO trade, classic mistake.",pnl:-1650},
  {id:4,date:"2025-01-17",symbol:"ES1!",asset:"Futures",side:"Long",entry:5880,exit:5924,size:2,sl:5860,tp:5940,confidence:9,setup:"Trend-Follow",emotion:"Calm",reason:"Opening range breakout on strong NFP print. Macro tailwind. Clean structure.",notes:"Best trade of the month. Process was perfect.",pnl:4400},
  {id:5,date:"2025-01-22",symbol:"NVDA",asset:"Stocks",side:"Short",entry:138.5,exit:142.8,size:60,sl:142,tp:130,confidence:5,setup:"Reversal",emotion:"Anxious",reason:"Overextended on daily, bearish engulfing. Sector rotation signal.",notes:"Stopped out. Don't fight momentum.",pnl:-258},
  {id:6,date:"2025-01-28",symbol:"GBP/USD",asset:"Forex",side:"Long",entry:1.244,exit:1.251,size:30000,sl:1.24,tp:1.254,confidence:8,setup:"News Catalyst",emotion:"Confident",reason:"BoE hawkish surprise. Entered on 15m pullback.",notes:"News catalyst trade executed well.",pnl:210},
  {id:7,date:"2025-02-03",symbol:"ETH/USD",asset:"Crypto",side:"Long",entry:3180,exit:3420,size:2,sl:3050,tp:3500,confidence:7,setup:"Breakout",emotion:"Calm",reason:"Multi-week consolidation breakout. Strong on-chain metrics.",notes:"Good patience waiting for the breakout.",pnl:480},
  {id:8,date:"2025-02-07",symbol:"SPY",asset:"Stocks",side:"Short",entry:601.5,exit:594.2,size:100,sl:605,tp:590,confidence:6,setup:"Reversal",emotion:"Confident",reason:"Distribution pattern. Low-vol up days, high-vol down days.",notes:"Good read on tape. Covered slightly early.",pnl:730},
  {id:9,date:"2025-02-12",symbol:"NQ1!",asset:"Futures",side:"Long",entry:21350,exit:21180,size:1,sl:21200,tp:21600,confidence:3,setup:"Breakout",emotion:"Anxious",reason:"Tried to catch gap fill. Structure wasn't clear enough.",notes:"Forced setup. No clear edge.",pnl:-850},
  {id:10,date:"2025-02-18",symbol:"TSLA",asset:"Stocks",side:"Long",entry:352,exit:378.5,size:40,sl:340,tp:385,confidence:8,setup:"Trend-Follow",emotion:"Calm",reason:"Weekly uptrend intact. Strong relative strength. Cup & handle.",notes:"Patient trade. Let winners run this time.",pnl:1060},
];

const SETUPS=["Breakout","Reversal","Trend-Follow","News Catalyst","Scalp","Mean Reversion","Other"];
const EMOTIONS=["Calm","Confident","Anxious","FOMO","Fearful","Neutral"];
const ASSETS=["Stocks","Forex","Crypto","Futures"];
const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];

function fmt(v){const a=Math.abs(v).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});return(v>=0?"+":"-")+"$"+a;}
function fmtS(v){if(Math.abs(v)>=1000)return(v>=0?"+":"-")+"$"+(Math.abs(v)/1e3).toFixed(1)+"k";return fmt(v);}

const S=`
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;600;700&family=Barlow+Condensed:wght@400;600;700;900&display=swap');
*{box-sizing:border-box;margin:0;padding:0;}
:root{--bg:#060a0f;--s1:#0a1018;--s2:#0f1822;--b:#1c2e42;--b2:#243a52;--cyan:#00d4ff;--cyan2:#0099bb;--green:#00e87a;--green2:#00a855;--red:#ff3355;--red2:#cc1133;--yellow:#ffc947;--purple:#9b6dff;--text:#b8d4e8;--dim:#4a6a82;--bright:#dceef8;--mono:'IBM Plex Mono',monospace;--display:'Barlow Condensed',sans-serif;}
body{background:var(--bg);overflow-x:hidden;}
.app{min-height:100vh;background:var(--bg);color:var(--text);font-family:var(--mono);font-size:12px;}
.app::before{content:'';position:fixed;inset:0;pointer-events:none;z-index:9999;background:repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,212,255,0.012) 3px,rgba(0,212,255,0.012) 4px);}
.hdr{display:flex;align-items:center;justify-content:space-between;padding:16px 28px;border-bottom:1px solid var(--b);background:linear-gradient(180deg,rgba(0,212,255,0.05),transparent);position:sticky;top:0;z-index:100;backdrop-filter:blur(8px);}
.hdr-logo{font-family:var(--display);font-size:20px;font-weight:900;color:var(--bright);}
.hdr-logo em{color:var(--cyan);font-style:normal;}
.hdr-sub{font-size:9px;letter-spacing:3px;text-transform:uppercase;color:var(--dim);margin-top:2px;}
.hdr-r{display:flex;align-items:center;gap:20px;}
.hs{text-align:right;}
.hs-v{font-family:var(--display);font-size:22px;font-weight:700;}
.hs-l{font-size:9px;letter-spacing:2px;color:var(--dim);}
.div1{width:1px;height:36px;background:var(--b);}
.sbadge{font-size:9px;padding:4px 10px;border-radius:12px;letter-spacing:1px;}
.sbadge.ok{background:rgba(0,232,122,0.1);color:var(--green);border:1px solid rgba(0,232,122,0.3);}
.sbadge.go{background:rgba(0,212,255,0.1);color:var(--cyan);border:1px solid rgba(0,212,255,0.3);}
.nav{display:flex;border-bottom:1px solid var(--b);padding:0 28px;background:var(--s1);}
.ntab{padding:12px 20px;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:var(--dim);cursor:pointer;border-bottom:2px solid transparent;transition:all .15s;white-space:nowrap;}
.ntab:hover{color:var(--text);}
.ntab.on{color:var(--cyan);border-bottom-color:var(--cyan);}
.content{padding:24px 28px;}
.krow{display:grid;grid-template-columns:repeat(6,1fr);gap:12px;margin-bottom:24px;}
.kpi{background:var(--s1);border:1px solid var(--b);border-radius:6px;padding:14px 16px;position:relative;overflow:hidden;transition:border-color .2s;}
.kpi:hover{border-color:var(--b2);}
.kpi::after{content:'';position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,var(--ka,var(--cyan)),transparent);opacity:.6;}
.kl{font-size:8px;letter-spacing:3px;text-transform:uppercase;color:var(--dim);margin-bottom:8px;}
.kv{font-family:var(--display);font-size:26px;font-weight:700;line-height:1;}
.ks{font-size:9px;color:var(--dim);margin-top:5px;}
.pos{color:var(--green);} .neg{color:var(--red);} .neu{color:var(--cyan);} .wrn{color:var(--yellow);} .prp{color:var(--purple);}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;}
.g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin-bottom:16px;}
.g73{display:grid;grid-template-columns:1fr 340px;gap:16px;}
.panel{background:var(--s1);border:1px solid var(--b);border-radius:8px;overflow:hidden;margin-bottom:0;}
.ph{display:flex;align-items:center;justify-content:space-between;padding:12px 18px;border-bottom:1px solid var(--b);background:var(--s2);}
.pt{font-family:var(--display);font-size:11px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:var(--cyan);}
.pb{padding:18px;}
.ctt{background:var(--s2);border:1px solid var(--b2);border-radius:4px;padding:8px 12px;font-family:var(--mono);font-size:11px;}
.eqc{height:180px;padding:8px 18px 18px;}
.bkr{display:flex;align-items:center;gap:10px;margin-bottom:9px;}
.bkl{font-size:10px;color:var(--dim);width:80px;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.bkt{flex:1;height:16px;background:var(--bg);border-radius:2px;overflow:hidden;}
.bkf{height:100%;display:flex;align-items:center;padding-left:6px;border-radius:2px;min-width:2px;}
.bkfp{background:rgba(0,232,122,.2);border-left:2px solid var(--green);}
.bkfn{background:rgba(255,51,85,.2);border-left:2px solid var(--red);}
.bkv{font-size:9px;font-weight:700;white-space:nowrap;}
.bww{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:14px;}
.bwc{background:var(--bg);border:1px solid var(--b);border-radius:6px;padding:14px;}
.bws{font-family:var(--display);font-size:18px;font-weight:900;color:var(--bright);}
.bwp{font-family:var(--display);font-size:20px;font-weight:700;}
.bwd{font-size:10px;color:var(--dim);line-height:1.7;}
/* CALENDAR */
.cal-mb{margin-bottom:16px;}
.cal-nav{display:flex;align-items:center;gap:10px;}
.cal-nb{background:none;border:1px solid var(--b);color:var(--dim);border-radius:3px;cursor:pointer;padding:4px 12px;font-family:var(--mono);font-size:14px;transition:all .15s;line-height:1.3;}
.cal-nb:hover{border-color:var(--cyan);color:var(--cyan);}
.cal-ml{font-family:var(--display);font-size:17px;font-weight:700;color:var(--bright);letter-spacing:1px;min-width:165px;text-align:center;}
.cal-sm{font-size:10px;color:var(--dim);}
.cal-grid{display:grid;grid-template-columns:repeat(7,1fr) 130px;gap:1px;background:var(--b);}
.cal-dh{background:var(--s2);padding:8px 4px;text-align:center;font-size:8px;letter-spacing:2px;text-transform:uppercase;color:var(--dim);}
.cal-wh{background:var(--s2);padding:8px 4px;text-align:center;font-size:8px;letter-spacing:1px;text-transform:uppercase;color:var(--cyan);}
.cal-day{background:var(--bg);min-height:78px;padding:7px 8px;position:relative;transition:background .1s;}
.cal-day:hover{background:var(--s2);}
.cal-emp{opacity:.22;}
.cal-td{outline:1px solid rgba(0,212,255,.55);outline-offset:-1px;}
.cal-dn{font-size:10px;color:var(--dim);margin-bottom:4px;}
.cal-td .cal-dn{color:var(--cyan);font-weight:700;}
.cal-dp{font-family:var(--display);font-size:17px;font-weight:700;line-height:1.15;}
.cal-dm{font-size:9px;color:var(--dim);margin-top:2px;}
.cal-db{position:absolute;bottom:0;left:0;right:0;height:3px;}
.cal-wc{background:var(--s1);padding:10px;display:flex;flex-direction:column;justify-content:center;}
.cal-wl{font-size:8px;letter-spacing:2px;text-transform:uppercase;color:var(--dim);margin-bottom:4px;}
.cal-wp{font-family:var(--display);font-size:14px;font-weight:700;}
.cal-wt{font-size:9px;color:var(--dim);margin-top:2px;}
/* FORM */
.fgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
.fg{display:flex;flex-direction:column;gap:5px;}
.fg.full{grid-column:1/-1;}
.fg label{font-size:8px;letter-spacing:3px;text-transform:uppercase;color:var(--dim);}
.fg input,.fg select,.fg textarea{background:var(--bg);border:1px solid var(--b);border-radius:3px;color:var(--text);font-family:var(--mono);font-size:11px;padding:8px 10px;outline:none;transition:border-color .15s,box-shadow .15s;}
.fg input:focus,.fg select:focus,.fg textarea:focus{border-color:var(--cyan);box-shadow:0 0 0 2px rgba(0,212,255,.08);}
.fg textarea{resize:vertical;min-height:60px;}
select option{background:#0f1822;}
.ctr{display:flex;gap:4px;align-items:center;}
.ctr input[type=range]{flex:1;-webkit-appearance:none;height:4px;border-radius:2px;background:linear-gradient(90deg,var(--green),var(--yellow),var(--red));border:none;padding:0;}
.egrid{display:flex;flex-wrap:wrap;gap:4px;}
.ebtn{padding:5px 10px;border-radius:3px;border:1px solid var(--b);background:var(--bg);color:var(--dim);font-family:var(--mono);font-size:10px;cursor:pointer;transition:all .12s;}
.ebtn:hover{border-color:var(--cyan);color:var(--cyan);}
.ebtn.e-calm{border-color:var(--green);background:rgba(0,232,122,.1);color:var(--green);}
.ebtn.e-confident{border-color:var(--cyan);background:rgba(0,212,255,.1);color:var(--cyan);}
.ebtn.e-anxious{border-color:var(--yellow);background:rgba(255,201,71,.1);color:var(--yellow);}
.ebtn.e-fomo{border-color:var(--red);background:rgba(255,51,85,.1);color:var(--red);}
.ebtn.e-fearful{border-color:var(--purple);background:rgba(155,109,255,.1);color:var(--purple);}
.ebtn.e-neutral{border-color:var(--dim);background:rgba(74,106,130,.1);color:var(--text);}
.pprev{background:var(--bg);border:1px solid var(--b);border-radius:4px;padding:10px 14px;margin-top:12px;display:flex;justify-content:space-between;align-items:center;}
.btnlog{width:100%;padding:12px;background:var(--cyan);color:#060a0f;border:none;border-radius:4px;font-family:var(--display);font-weight:700;font-size:14px;letter-spacing:2px;cursor:pointer;margin-top:12px;transition:all .15s;text-transform:uppercase;}
.btnlog:hover{background:var(--cyan2);transform:translateY(-1px);}
/* LOG */
.tfilters{display:flex;gap:8px;padding:12px 18px;border-bottom:1px solid var(--b);flex-wrap:wrap;align-items:center;}
.fi{background:var(--bg);border:1px solid var(--b);border-radius:3px;color:var(--text);font-family:var(--mono);font-size:11px;padding:6px 10px;outline:none;}
.fi:focus{border-color:var(--cyan);}
.thr{display:grid;grid-template-columns:90px 70px 65px 60px 75px 75px 80px 70px 70px 28px;padding:8px 16px;font-size:8px;letter-spacing:2px;text-transform:uppercase;color:var(--dim);border-bottom:1px solid var(--b);background:var(--s2);cursor:pointer;}
.thr div:hover{color:var(--cyan);}
.trr{display:grid;grid-template-columns:90px 70px 65px 60px 75px 75px 80px 70px 70px 28px;padding:10px 16px;border-bottom:1px solid rgba(28,46,66,.5);font-size:11px;align-items:center;cursor:pointer;transition:background .1s;}
.trr:hover{background:var(--s2);}
.trr.win{border-left:2px solid var(--green);}
.trr.loss{border-left:2px solid var(--red);}
.trexp{grid-column:1/-1;background:var(--s2);border-radius:4px;padding:14px;margin-top:8px;font-size:11px;line-height:1.8;display:grid;grid-template-columns:1fr 1fr;gap:12px;border:1px solid var(--b);}
.exl{font-size:8px;letter-spacing:2px;text-transform:uppercase;color:var(--dim);margin-bottom:4px;}
.badge{display:inline-block;padding:2px 7px;border-radius:2px;font-size:9px;letter-spacing:1px;}
.bl{background:rgba(0,232,122,.15);color:var(--green);border:1px solid rgba(0,232,122,.3);}
.bs{background:rgba(255,51,85,.15);color:var(--red);border:1px solid rgba(255,51,85,.3);}
.be{background:rgba(0,212,255,.1);color:var(--cyan);}
.delbtn{background:none;border:1px solid var(--b);color:var(--dim);border-radius:2px;cursor:pointer;font-size:9px;padding:2px 5px;transition:all .12s;}
.delbtn:hover{border-color:var(--red);color:var(--red);}
.empty{text-align:center;padding:48px;color:var(--dim);}
.loading{text-align:center;padding:80px;color:var(--cyan);font-size:13px;letter-spacing:3px;}
.qsr{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--b);padding-bottom:10px;margin-bottom:10px;}
.qsl{font-size:10px;color:var(--dim);}
.qsv{font-family:var(--display);font-size:16px;font-weight:700;}
::-webkit-scrollbar{width:4px;height:4px;}
::-webkit-scrollbar-track{background:var(--bg);}
::-webkit-scrollbar-thumb{background:var(--b2);border-radius:2px;}
@keyframes fi{from{opacity:0;transform:translateY(4px);}to{opacity:1;transform:translateY(0);}}
.kpi{animation:fi .3s ease both;}
.kpi:nth-child(1){animation-delay:.05s;}.kpi:nth-child(2){animation-delay:.1s;}.kpi:nth-child(3){animation-delay:.15s;}.kpi:nth-child(4){animation-delay:.2s;}.kpi:nth-child(5){animation-delay:.25s;}.kpi:nth-child(6){animation-delay:.3s;}
`;

const CTT=({active,payload,label})=>{
  if(!active||!payload?.length)return null;
  const v=payload[0].value;
  return <div className="ctt"><div style={{color:"var(--dim)",fontSize:10,marginBottom:4}}>{label}</div><div style={{color:v>=0?"var(--green)":"var(--red)",fontWeight:700}}>{fmt(v)}</div></div>;
};

export default function App(){
  const [trades,setTrades]=useState([]);
  const [loading,setLoading]=useState(true);
  const [saveStatus,setSaveStatus]=useState("ok");
  const [tab,setTab]=useState("dashboard");
  const [nextId,setNextId]=useState(100);
  const [expanded,setExpanded]=useState(null);
  const [sortCol,setSortCol]=useState("date");
  const [sortDir,setSortDir]=useState("desc");
  const [fSym,setFSym]=useState("");
  const [fAsset,setFAsset]=useState("All");
  const [fSetup,setFSetup]=useState("All");
  const [calYear,setCalYear]=useState(new Date().getFullYear());
  const [calMonth,setCalMonth]=useState(new Date().getMonth());
  const [form,setForm]=useState({
    date:new Date().toISOString().slice(0,10),symbol:"",asset:"Stocks",side:"Long",
    entry:"",exit:"",size:"",sl:"",tp:"",confidence:7,setup:"Breakout",emotion:"Calm",reason:"",notes:""
  });

  useEffect(()=>{
    async function load(){
      try{
        const r=await window.storage.get("alphadesk-v3");
        if(r&&r.value){const d=JSON.parse(r.value);setTrades(d.trades||SAMPLE_TRADES);setNextId(d.nextId||100);}
        else setTrades([...SAMPLE_TRADES]);
      }catch(e){setTrades([...SAMPLE_TRADES]);}
      setLoading(false);
    }
    load();
  },[]);

  useEffect(()=>{
    if(loading)return;
    setSaveStatus("go");
    const t=setTimeout(async()=>{
      try{await window.storage.set("alphadesk-v3",JSON.stringify({trades,nextId}));}catch(e){}
      setSaveStatus("ok");
    },600);
    return()=>clearTimeout(t);
  },[trades,nextId,loading]);

  const stats=useMemo(()=>{
    if(!trades.length)return{totalPnL:0,winRate:0,avgWin:0,avgLoss:0,pf:0,maxDD:0,n:0};
    const wins=trades.filter(t=>t.pnl>0),losses=trades.filter(t=>t.pnl<0);
    const gw=wins.reduce((a,t)=>a+t.pnl,0),gl=Math.abs(losses.reduce((a,t)=>a+t.pnl,0));
    let pk=0,dd=0,run=0;
    [...trades].sort((a,b)=>a.date.localeCompare(b.date)).forEach(t=>{run+=t.pnl;if(run>pk)pk=run;const d=pk-run;if(d>dd)dd=d;});
    return{totalPnL:parseFloat(trades.reduce((a,t)=>a+t.pnl,0).toFixed(2)),winRate:wins.length/trades.length*100,avgWin:wins.length?gw/wins.length:0,avgLoss:losses.length?gl/losses.length:0,pf:gl>0?gw/gl:gw>0?99:0,maxDD:dd,n:trades.length};
  },[trades]);

  const equityCurve=useMemo(()=>{let r=0;return[...trades].sort((a,b)=>a.date.localeCompare(b.date)).map(t=>{r+=t.pnl;return{date:t.date.slice(5),eq:parseFloat(r.toFixed(2))};});},[trades]);

  const weeklyPnL=useMemo(()=>{
    const m={};
    trades.forEach(t=>{const d=new Date(t.date),dy=d.getDay(),df=d.getDate()-dy+(dy===0?-6:1);const mn=new Date(d);mn.setDate(df);const k=mn.toISOString().slice(5,10);m[k]=(m[k]||0)+t.pnl;});
    return Object.entries(m).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>({week:"W"+k,pnl:parseFloat(v.toFixed(2))}));
  },[trades]);

  const monthlyPnL=useMemo(()=>{const m={};trades.forEach(t=>{const k=t.date.slice(0,7);m[k]=(m[k]||0)+t.pnl;});return Object.entries(m).sort().map(([k,v])=>({month:k.slice(2),pnl:parseFloat(v.toFixed(2))}));},[trades]);

  function bkd(key){const m={};trades.forEach(t=>{m[t[key]]=(m[t[key]]||0)+t.pnl;});return Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,parseFloat(v.toFixed(2))]);}
  const byAsset=useMemo(()=>bkd("asset"),[trades]);
  const bySetup=useMemo(()=>bkd("setup"),[trades]);
  const byEmo=useMemo(()=>bkd("emotion"),[trades]);
  const byConf=useMemo(()=>{
    const m={"High (8-10)":0,"Med (5-7)":0,"Low (1-4)":0};
    trades.forEach(t=>{if(t.confidence>=8)m["High (8-10)"]+=t.pnl;else if(t.confidence>=5)m["Med (5-7)"]+=t.pnl;else m["Low (1-4)"]+=t.pnl;});
    return Object.entries(m).map(([k,v])=>[k,parseFloat(v.toFixed(2))]);
  },[trades]);

  const best=useMemo(()=>trades.length?trades.reduce((a,b)=>b.pnl>a.pnl?b:a,trades[0]):null,[trades]);
  const worst=useMemo(()=>trades.length?trades.reduce((a,b)=>b.pnl<a.pnl?b:a,trades[0]):null,[trades]);

  const calDayMap=useMemo(()=>{
    const m={};
    trades.forEach(t=>{
      if(!m[t.date])m[t.date]={pnl:0,count:0};
      m[t.date].pnl=parseFloat((m[t.date].pnl+t.pnl).toFixed(2));
      m[t.date].count+=1;
    });
    return m;
  },[trades]);

  function handleAdd(){
    if(!form.symbol||!form.entry||!form.exit||!form.size)return;
    const e=parseFloat(form.entry),x=parseFloat(form.exit),s=parseFloat(form.size);
    const mult=form.side==="Long"?1:-1;
    let pnl=(x-e)*s*mult;
    if(form.asset==="Forex")pnl=pnl*(form.symbol.includes("JPY")?100:10000)/1000;
    const t={id:nextId,...form,entry:e,exit:x,size:s,sl:parseFloat(form.sl)||0,tp:parseFloat(form.tp)||0,confidence:parseInt(form.confidence),pnl:parseFloat(pnl.toFixed(2))};
    setTrades(p=>[t,...p]);setNextId(n=>n+1);
    setForm(f=>({...f,symbol:"",entry:"",exit:"",size:"",sl:"",tp:"",reason:"",notes:""}));
    setTab("log");
  }

  const preview=useMemo(()=>{
    if(!form.entry||!form.exit||!form.size)return null;
    const e=parseFloat(form.entry),x=parseFloat(form.exit),s=parseFloat(form.size);
    let pnl=(x-e)*s*(form.side==="Long"?1:-1);
    if(form.asset==="Forex")pnl=pnl*(form.symbol.includes("JPY")?100:10000)/1000;
    return parseFloat(pnl.toFixed(2));
  },[form.entry,form.exit,form.size,form.side,form.asset,form.symbol]);

  const displayed=useMemo(()=>{
    let t=[...trades];
    if(fSym)t=t.filter(x=>x.symbol.toLowerCase().includes(fSym.toLowerCase()));
    if(fAsset!=="All")t=t.filter(x=>x.asset===fAsset);
    if(fSetup!=="All")t=t.filter(x=>x.setup===fSetup);
    t.sort((a,b)=>{let va=a[sortCol],vb=b[sortCol];if(typeof va==="string"){va=va.toLowerCase();vb=vb.toLowerCase();}return sortDir==="asc"?(va>vb?1:-1):(va<vb?1:-1);});
    return t;
  },[trades,fSym,fAsset,fSetup,sortCol,sortDir]);

  function doSort(c){if(sortCol===c)setSortDir(d=>d==="asc"?"desc":"asc");else{setSortCol(c);setSortDir("desc");}}
  const SI=({c})=><span style={{opacity:sortCol===c?1:.3,color:sortCol===c?"var(--cyan)":"inherit",marginLeft:2}}>{sortDir==="asc"&&sortCol===c?"↑":"↓"}</span>;

  function BKChart({data}){
    const mx=Math.max(...data.map(([,v])=>Math.abs(v)),1);
    return(
      <div className="pb">
        {data.map(([k,v])=>(
          <div className="bkr" key={k}>
            <div className="bkl" title={k}>{k}</div>
            <div className="bkt">
              <div className={"bkf "+(v>=0?"bkfp":"bkfn")} style={{width:Math.max(2,(Math.abs(v)/mx)*100)+"%"}}>
                <span className={"bkv "+(v>=0?"pos":"neg")}>{fmtS(v)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  function Calendar(){
    const today=new Date();
    const todayStr=today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0")+"-"+String(today.getDate()).padStart(2,"0");
    const firstDay=new Date(calYear,calMonth,1).getDay();
    const startOff=firstDay===0?6:firstDay-1;
    const daysInMo=new Date(calYear,calMonth+1,0).getDate();
    const totalCells=Math.ceil((startOff+daysInMo)/7)*7;
    const numWeeks=totalCells/7;

    const weeks=Array.from({length:numWeeks},(_,w)=>{
      let pnl=0,count=0;
      for(let d=0;d<7;d++){
        const dn=w*7+d-startOff+1;
        if(dn>=1&&dn<=daysInMo){
          const ds=calYear+"-"+String(calMonth+1).padStart(2,"0")+"-"+String(dn).padStart(2,"0");
          if(calDayMap[ds]){pnl+=calDayMap[ds].pnl;count+=calDayMap[ds].count;}
        }
      }
      return{pnl:parseFloat(pnl.toFixed(2)),count};
    });

    const pfx=calYear+"-"+String(calMonth+1).padStart(2,"0");
    const moTotal=parseFloat(Object.entries(calDayMap).filter(([k])=>k.startsWith(pfx)).reduce((a,[,v])=>a+v.pnl,0).toFixed(2));

    const prevMo=()=>{if(calMonth===0){setCalMonth(11);setCalYear(y=>y-1);}else setCalMonth(m=>m-1);};
    const nextMo=()=>{if(calMonth===11){setCalMonth(0);setCalYear(y=>y+1);}else setCalMonth(m=>m+1);};

    const cells=Array.from({length:totalCells},(_,i)=>{
      const dn=i-startOff+1;
      if(dn<1||dn>daysInMo)return null;
      const ds=calYear+"-"+String(calMonth+1).padStart(2,"0")+"-"+String(dn).padStart(2,"0");
      return{dn,ds,data:calDayMap[ds]||null};
    });

    const rows=[];
    for(let w=0;w<numWeeks;w++){
      for(let d=0;d<7;d++){
        const cell=cells[w*7+d];
        const isTd=cell&&cell.ds===todayStr;
        rows.push(
          <div key={"c"+w+"-"+d} className={"cal-day"+(cell?"":" cal-emp")+(isTd?" cal-td":"")}>
            {cell&&<>
              <div className="cal-dn">{cell.dn}</div>
              {cell.data&&<>
                <div className={"cal-dp "+(cell.data.pnl>=0?"pos":"neg")}>
                  {cell.data.pnl>=0?"+":""}{Math.abs(cell.data.pnl)>=1000?(cell.data.pnl/1000).toFixed(1)+"k":Math.abs(cell.data.pnl)<10?cell.data.pnl.toFixed(1):cell.data.pnl.toFixed(0)}
                </div>
                <div className="cal-dm">{cell.data.count} trade{cell.data.count!==1?"s":""}</div>
                <div className="cal-db" style={{background:cell.data.pnl>=0?"var(--green)":"var(--red)",opacity:.5}}/>
              </>}
            </>}
          </div>
        );
      }
      rows.push(
        <div key={"wk"+w} className="cal-wc">
          <div className="cal-wl">Week {w+1}</div>
          <div className={"cal-wp "+(weeks[w].pnl>=0?"pos":"neg")}>
            {weeks[w].count>0?fmt(weeks[w].pnl):<span style={{color:"var(--dim)"}}>—</span>}
          </div>
          {weeks[w].count>0&&<div className="cal-wt">{weeks[w].count} trades</div>}
        </div>
      );
    }

    return(
      <div className="panel cal-mb">
        <div className="ph">
          <div className="cal-nav">
            <button className="cal-nb" onClick={prevMo}>‹</button>
            <div className="cal-ml">{MONTHS[calMonth]} {calYear}</div>
            <button className="cal-nb" onClick={nextMo}>›</button>
          </div>
          <div className="cal-sm">Monthly P&L: <span className={moTotal>=0?"pos":"neg"} style={{fontWeight:700}}>{fmt(moTotal)}</span></div>
        </div>
        <div className="cal-grid">
          {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=><div key={d} className="cal-dh">{d}</div>)}
          <div className="cal-wh">Weekly</div>
          {rows}
        </div>
      </div>
    );
  }

  const confColor=form.confidence>=8?"var(--green)":form.confidence>=5?"var(--yellow)":"var(--red)";

  if(loading)return(<><style>{S}</style><div className="app"><div className="loading">LOADING YOUR JOURNAL...</div></div></>);

  return(
    <>
      <style>{S}</style>
      <div className="app">
        <div className="hdr">
          <div>
            <div className="hdr-logo">ALPHA<em>DESK</em> JOURNAL</div>
            <div className="hdr-sub">// Professional Trading Performance Tracker</div>
          </div>
          <div className="hdr-r">
            <div className={"sbadge "+(saveStatus==="go"?"go":"ok")}>{saveStatus==="go"?"● SAVING...":"✓ AUTO-SAVED"}</div>
            <div className="div1"/>
            <div className="hs"><div className={"hs-v "+(stats.totalPnL>=0?"pos":"neg")}>{fmt(stats.totalPnL)}</div><div className="hs-l">Total P&L</div></div>
            <div className="div1"/>
            <div className="hs"><div className="hs-v wrn">{stats.winRate.toFixed(1)}%</div><div className="hs-l">Win Rate</div></div>
            <div className="div1"/>
            <div className="hs"><div className="hs-v neu">{stats.pf.toFixed(2)}</div><div className="hs-l">Prof. Factor</div></div>
          </div>
        </div>

        <div className="nav">
          {[["dashboard","Dashboard"],["log","Trade Log"],["add","+ Log Trade"]].map(([id,lb])=>(
            <div key={id} className={"ntab "+(tab===id?"on":"")} onClick={()=>setTab(id)}>{lb}</div>
          ))}
        </div>

        {tab==="dashboard"&&(
          <div className="content">
            <div className="krow">
              <div className="kpi" style={{"--ka":stats.totalPnL>=0?"var(--green)":"var(--red)"}}>
                <div className="kl">Total P&L</div><div className={"kv "+(stats.totalPnL>=0?"pos":"neg")}>{fmt(stats.totalPnL)}</div><div className="ks">{stats.n} trades</div>
              </div>
              <div className="kpi" style={{"--ka":"var(--yellow)"}}>
                <div className="kl">Win Rate</div><div className="kv wrn">{stats.winRate.toFixed(1)}%</div><div className="ks">of {stats.n} trades</div>
              </div>
              <div className="kpi" style={{"--ka":"var(--green)"}}>
                <div className="kl">Avg Win</div><div className="kv pos">{fmt(stats.avgWin)}</div><div className="ks">per winner</div>
              </div>
              <div className="kpi" style={{"--ka":"var(--red)"}}>
                <div className="kl">Avg Loss</div><div className="kv neg">{fmt(stats.avgLoss)}</div><div className="ks">per loser</div>
              </div>
              <div className="kpi" style={{"--ka":"var(--cyan)"}}>
                <div className="kl">Profit Factor</div><div className="kv neu">{stats.pf.toFixed(2)}</div><div className="ks">gross W/L</div>
              </div>
              <div className="kpi" style={{"--ka":"var(--purple)"}}>
                <div className="kl">Max Drawdown</div><div className="kv prp">-{fmt(stats.maxDD)}</div><div className="ks">peak to trough</div>
              </div>
            </div>

            <div className="g2">
              <div className="panel">
                <div className="ph"><div className="pt">Equity Curve</div></div>
                <div className="eqc">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={equityCurve}>
                      <XAxis dataKey="date" tick={{fill:"#4a6a82",fontSize:9,fontFamily:"IBM Plex Mono"}} axisLine={false} tickLine={false}/>
                      <YAxis tick={{fill:"#4a6a82",fontSize:9,fontFamily:"IBM Plex Mono"}} axisLine={false} tickLine={false} tickFormatter={v=>"$"+v.toLocaleString()}/>
                      <Tooltip content={<CTT/>}/>
                      <Line type="monotone" dataKey="eq" stroke="var(--cyan)" strokeWidth={2} dot={false} activeDot={{r:4,fill:"var(--cyan)"}}/>
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="panel">
                <div className="ph"><div className="pt">Weekly P&L</div></div>
                <div className="eqc">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyPnL} barSize={16}>
                      <XAxis dataKey="week" tick={{fill:"#4a6a82",fontSize:9,fontFamily:"IBM Plex Mono"}} axisLine={false} tickLine={false}/>
                      <YAxis tick={{fill:"#4a6a82",fontSize:9,fontFamily:"IBM Plex Mono"}} axisLine={false} tickLine={false}/>
                      <Tooltip content={<CTT/>}/>
                      <Bar dataKey="pnl" radius={[2,2,0,0]}>
                        {weeklyPnL.map((e,i)=><Cell key={i} fill={e.pnl>=0?"var(--green2)":"var(--red2)"}/>)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="g2">
              <div className="panel">
                <div className="ph"><div className="pt">Monthly P&L</div></div>
                <div className="eqc">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyPnL} barSize={28}>
                      <XAxis dataKey="month" tick={{fill:"#4a6a82",fontSize:9,fontFamily:"IBM Plex Mono"}} axisLine={false} tickLine={false}/>
                      <YAxis tick={{fill:"#4a6a82",fontSize:9,fontFamily:"IBM Plex Mono"}} axisLine={false} tickLine={false}/>
                      <Tooltip content={<CTT/>}/>
                      <Bar dataKey="pnl" radius={[3,3,0,0]}>
                        {monthlyPnL.map((e,i)=><Cell key={i} fill={e.pnl>=0?"var(--green2)":"var(--red2)"}/>)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="panel"><div className="ph"><div className="pt">By Asset Class</div></div><BKChart data={byAsset}/></div>
            </div>

            <div className="g3">
              <div className="panel"><div className="ph"><div className="pt">By Setup Type</div></div><BKChart data={bySetup}/></div>
              <div className="panel"><div className="ph"><div className="pt">By Emotional State</div></div><BKChart data={byEmo}/></div>
              <div className="panel"><div className="ph"><div className="pt">By Confidence</div></div><BKChart data={byConf}/></div>
            </div>

            {best&&worst&&(
              <div className="panel" style={{marginBottom:16}}>
                <div className="ph"><div className="pt">Best & Worst Trades</div></div>
                <div className="bww">
                  <div className="bwc" style={{borderColor:"rgba(0,232,122,.3)"}}>
                    <div style={{fontSize:8,letterSpacing:3,textTransform:"uppercase",color:"var(--green)",marginBottom:8}}>🏆 Best Trade</div>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                      <div className="bws">{best.symbol}</div><div className="bwp pos">{fmt(best.pnl)}</div>
                    </div>
                    <div className="bwd">
                      <div><span style={{color:"var(--dim)"}}>Date: </span>{best.date} · {best.setup} · {best.side}</div>
                      <div><span style={{color:"var(--dim)"}}>Conf: </span>{best.confidence}/10 · {best.emotion}</div>
                      <div style={{marginTop:6,color:"var(--text)",fontSize:10}}>{best.reason}</div>
                    </div>
                  </div>
                  <div className="bwc" style={{borderColor:"rgba(255,51,85,.3)"}}>
                    <div style={{fontSize:8,letterSpacing:3,textTransform:"uppercase",color:"var(--red)",marginBottom:8}}>💀 Worst Trade</div>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                      <div className="bws">{worst.symbol}</div><div className="bwp neg">{fmt(worst.pnl)}</div>
                    </div>
                    <div className="bwd">
                      <div><span style={{color:"var(--dim)"}}>Date: </span>{worst.date} · {worst.setup} · {worst.side}</div>
                      <div><span style={{color:"var(--dim)"}}>Conf: </span>{worst.confidence}/10 · {worst.emotion}</div>
                      <div style={{marginTop:6,color:"var(--text)",fontSize:10}}>{worst.notes}</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <Calendar/>
          </div>
        )}

        {tab==="log"&&(
          <div className="content">
            <div className="panel">
              <div className="tfilters">
                <input className="fi" placeholder="Search symbol..." value={fSym} onChange={e=>setFSym(e.target.value)} style={{width:150}}/>
                <select className="fi" value={fAsset} onChange={e=>setFAsset(e.target.value)}>
                  <option>All</option>{ASSETS.map(a=><option key={a}>{a}</option>)}
                </select>
                <select className="fi" value={fSetup} onChange={e=>setFSetup(e.target.value)}>
                  <option>All</option>{SETUPS.map(s=><option key={s}>{s}</option>)}
                </select>
                <div style={{marginLeft:"auto",fontSize:10,color:"var(--dim)"}}>{displayed.length} trades</div>
              </div>
              <div className="thr">
                {[["date","Date"],["symbol","Symbol"],["asset","Asset"],["side","Side"],["entry","Entry"],["exit","Exit"],["pnl","P&L"],["setup","Setup"],["emotion","State"],["",""]].map(([c,l])=>(
                  <div key={c+l} onClick={()=>c&&doSort(c)}>{l}{c&&<SI c={c}/>}</div>
                ))}
              </div>
              {displayed.length===0&&<div className="empty">No trades found.</div>}
              {displayed.map(t=>(
                <div key={t.id}>
                  <div className={"trr "+(t.pnl>=0?"win":"loss")} onClick={()=>setExpanded(expanded===t.id?null:t.id)}>
                    <div style={{color:"var(--dim)",fontSize:10}}>{t.date}</div>
                    <div style={{fontWeight:700,color:"var(--bright)"}}>{t.symbol}</div>
                    <div style={{color:"var(--dim)",fontSize:10}}>{t.asset}</div>
                    <div><span className={"badge "+(t.side==="Long"?"bl":"bs")}>{t.side}</span></div>
                    <div>{t.entry.toLocaleString()}</div>
                    <div>{t.exit.toLocaleString()}</div>
                    <div style={{fontWeight:700,color:t.pnl>=0?"var(--green)":"var(--red)"}}>{fmt(t.pnl)}</div>
                    <div style={{color:"var(--dim)",fontSize:10}}>{t.setup}</div>
                    <div><span className="badge be">{t.emotion}</span></div>
                    <div onClick={e=>{e.stopPropagation();setTrades(p=>p.filter(x=>x.id!==t.id));setExpanded(null);}}>
                      <button className="delbtn">✕</button>
                    </div>
                  </div>
                  {expanded===t.id&&(
                    <div style={{padding:"0 16px 12px"}}>
                      <div className="trexp">
                        <div>
                          <div className="exl">Trade Thesis</div>
                          <div style={{color:"var(--text)"}}>{t.reason||"—"}</div>
                          <div style={{marginTop:12}}>
                            <div className="exl">Confidence</div>
                            <div style={{fontFamily:"var(--display)",fontSize:20,fontWeight:700,color:t.confidence>=8?"var(--green)":t.confidence>=5?"var(--yellow)":"var(--red)"}}>{t.confidence}/10</div>
                          </div>
                        </div>
                        <div>
                          <div className="exl">Notes & Lessons</div>
                          <div style={{color:"var(--text)"}}>{t.notes||"—"}</div>
                          <div style={{marginTop:12,display:"flex",gap:16}}>
                            <div><div className="exl">Stop Loss</div><div style={{color:"var(--red)"}}>{t.sl||"—"}</div></div>
                            <div><div className="exl">Take Profit</div><div style={{color:"var(--green)"}}>{t.tp||"—"}</div></div>
                            <div><div className="exl">Size</div><div>{t.size?.toLocaleString()}</div></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab==="add"&&(
          <div className="content">
            <div className="g73">
              <div className="panel">
                <div className="ph"><div className="pt">Log New Trade</div></div>
                <div className="pb">
                  <div className="fgrid">
                    <div className="fg"><label>Date</label><input type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))}/></div>
                    <div className="fg"><label>Symbol</label><input placeholder="AAPL, EUR/USD, BTC..." value={form.symbol} onChange={e=>setForm(f=>({...f,symbol:e.target.value.toUpperCase()}))}/></div>
                    <div className="fg"><label>Asset Class</label><select value={form.asset} onChange={e=>setForm(f=>({...f,asset:e.target.value}))}>{ASSETS.map(a=><option key={a}>{a}</option>)}</select></div>
                    <div className="fg"><label>Direction</label><select value={form.side} onChange={e=>setForm(f=>({...f,side:e.target.value}))}><option>Long</option><option>Short</option></select></div>
                    <div className="fg"><label>Entry Price</label><input type="number" step="any" placeholder="0.00" value={form.entry} onChange={e=>setForm(f=>({...f,entry:e.target.value}))}/></div>
                    <div className="fg"><label>Exit Price</label><input type="number" step="any" placeholder="0.00" value={form.exit} onChange={e=>setForm(f=>({...f,exit:e.target.value}))}/></div>
                    <div className="fg"><label>Position Size</label><input type="number" step="any" placeholder="100" value={form.size} onChange={e=>setForm(f=>({...f,size:e.target.value}))}/></div>
                    <div className="fg"><label>Setup Type</label><select value={form.setup} onChange={e=>setForm(f=>({...f,setup:e.target.value}))}>{SETUPS.map(s=><option key={s}>{s}</option>)}</select></div>
                    <div className="fg"><label>Stop Loss</label><input type="number" step="any" placeholder="0.00" value={form.sl} onChange={e=>setForm(f=>({...f,sl:e.target.value}))}/></div>
                    <div className="fg"><label>Take Profit</label><input type="number" step="any" placeholder="0.00" value={form.tp} onChange={e=>setForm(f=>({...f,tp:e.target.value}))}/></div>
                    <div className="fg full">
                      <label>Confidence: <span style={{color:confColor,fontWeight:700}}>{form.confidence}/10</span></label>
                      <div className="ctr">
                        <span style={{fontSize:9,color:"var(--red)"}}>1</span>
                        <input type="range" min="1" max="10" value={form.confidence} onChange={e=>setForm(f=>({...f,confidence:parseInt(e.target.value)}))}/>
                        <span style={{fontSize:9,color:"var(--green)"}}>10</span>
                      </div>
                    </div>
                    <div className="fg full">
                      <label>Emotional State</label>
                      <div className="egrid">
                        {EMOTIONS.map(em=>(
                          <button key={em} className={"ebtn "+(form.emotion===em?"e-"+em.toLowerCase():"")} onClick={()=>setForm(f=>({...f,emotion:em}))}>{em}</button>
                        ))}
                      </div>
                    </div>
                    <div className="fg full"><label>Trade Thesis / Reason</label><textarea placeholder="Why are you taking this trade? What's your edge?" value={form.reason} onChange={e=>setForm(f=>({...f,reason:e.target.value}))}/></div>
                    <div className="fg full"><label>Post-Trade Notes & Lessons</label><textarea placeholder="What went right or wrong? Lessons learned..." value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} style={{minHeight:50}}/></div>
                  </div>
                  {preview!==null&&(
                    <div className="pprev">
                      <span style={{fontSize:9,letterSpacing:2,textTransform:"uppercase",color:"var(--dim)"}}>Estimated P&L</span>
                      <span style={{fontFamily:"var(--display)",fontWeight:700,fontSize:22,color:preview>=0?"var(--green)":"var(--red)"}}>{fmt(preview)}</span>
                    </div>
                  )}
                  <button className="btnlog" onClick={handleAdd}>Log Trade →</button>
                </div>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:14}}>
                <div className="panel">
                  <div className="ph"><div className="pt">Quick Stats</div></div>
                  <div className="pb">
                    {[["Total P&L",fmt(stats.totalPnL),stats.totalPnL>=0?"pos":"neg"],["Win Rate",stats.winRate.toFixed(1)+"%","wrn"],["Profit Factor",stats.pf.toFixed(2),"neu"],["Avg Win",fmt(stats.avgWin),"pos"],["Avg Loss",fmt(stats.avgLoss),"neg"],["Trades",stats.n,"neu"]].map(([l,v,c])=>(
                      <div key={l} className="qsr"><span className="qsl">{l}</span><span className={"qsv "+c}>{v}</span></div>
                    ))}
                  </div>
                </div>
                <div className="panel">
                  <div className="ph"><div className="pt">Reminders</div></div>
                  <div className="pb" style={{fontSize:10,color:"var(--dim)",lineHeight:2.2}}>
                    <div>📌 Log trades immediately after exit</div>
                    <div>📌 Be honest about emotional state</div>
                    <div>📌 High confidence ≠ better outcome</div>
                    <div>📌 Review calendar every Friday</div>
                    <div>✓ All trades auto-saved to cloud</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}