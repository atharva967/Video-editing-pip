// Kinetic-type reel for Buildify (1080x1920, 30fps). The stage is 1080x2040: room -> type behind -> cut-out person -> type in front,
// all under one moving camera. Inside a shot every animation is keyed to `s`, the time in the ORIGINAL video, so words land when spoken.
import React, { createContext, useContext, useEffect, useState } from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame } from "remotion";

const FPS = 30, CW = 1080, CH = 2040;
export const KINETIC_FRAMES = 796;
const faces: FontFace[] = [];
const font = (n: string, f: string, w: string) => { if (typeof document !== "undefined") { const x = new FontFace(n, `url('${staticFile("fonts/" + f)}') format('woff2')`, { weight: w }); document.fonts.add(x); x.load().catch(() => {}); faces.push(x); } return `"${n}"`; };
const BIG = font("Anton", "Anton.woff2", "400"), GEI = font("Geist", "Geist.woff2", "400 900");

type Shot = { id: string; seg: string; at: number; len: number; idx: number; src: number }; // src = original frame of idx 0 of the segment
const SHOTS: Shot[] = [
  { id: "A", seg: "A", at: 0, len: 129, idx: 0, src: 0 }, { id: "B1", seg: "B", at: 129, len: 42, idx: 0, src: 136 }, { id: "B2", seg: "B", at: 171, len: 53, idx: 57, src: 136 },
  { id: "C", seg: "C", at: 224, len: 101, idx: 1, src: 414 }, { id: "D", seg: "D", at: 325, len: 127, idx: 1, src: 527 },
  { id: "E1", seg: "E", at: 452, len: 96, idx: 0, src: 1554 }, { id: "E2", seg: "E", at: 548, len: 47, idx: 112, src: 1554 }, { id: "F", seg: "F", at: 595, len: 121, idx: 1, src: 1727 },
];
const S = createContext(0); const useS = () => useContext(S);
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const p = (s: number, a: number, d = 0.28) => interpolate(s, [a, a + d], [0, 1], { ...cl, easing: ease });
const pop = (s: number, a: number, damping = 11) => spring({ frame: Math.max(0, (s - a) * FPS), fps: FPS, config: { damping, stiffness: 190, mass: 0.7 } });
const BLUE = "linear-gradient(180deg,#DCE9FF 0%,#7FB0FF 24%,#3B7EFF 58%,#1746D6 100%)";
const ICE = "linear-gradient(180deg,#FFFFFF 0%,#FFFFFF 45%,#B9D2FF 100%)";

/* huge compressed word; rises, un-blurs and settles. h = drawn cap height in px */
const Huge: React.FC<{ t: string; a: number; out?: number; x?: number; y: number; h: number; w?: number; fill?: string; rot?: number; stagger?: number }> = ({ t, a, out = 1e9, x = CW / 2, y, h, w = 1010, fill = BLUE, rot = 0, stagger = 0.028 }) => {
  const s = useS(); if (s < a - 0.02 || s > out + 0.25) return null;
  const fs = h / 0.86, natural = t.length * fs * 0.455, sx = Math.min(w / natural, 1.35), o = p(s, out, 0.22);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,0) rotate(${rot}deg) scale(${sx * (1 + 0.012 * (s - a)) + o * 0.25},${1 + o * 0.25})`, opacity: 1 - o, filter: `blur(${o * 14}px) drop-shadow(0 14px 26px rgba(4,12,40,.55))`, display: "flex", whiteSpace: "pre", fontFamily: BIG, fontSize: fs, lineHeight: 1, height: h }}>
      {t.split("").map((c, i) => { const k = pop(s, a + i * stagger, 13), q = p(s, a + i * stagger, 0.16);
        return <span key={i} style={{ display: "inline-block", marginTop: -fs * 0.17, paddingTop: fs * 0.04, transform: `translateY(${(1 - k) * h * 0.55}px) scaleY(${0.55 + 0.45 * k})`, transformOrigin: "50% 100%", opacity: q, filter: q < 1 ? `blur(${(1 - q) * 12}px)` : undefined, backgroundImage: fill, WebkitBackgroundClip: "text", color: "transparent", WebkitTextStroke: "1.5px rgba(255,255,255,.55)" }}>{c}</span>; })}
    </div>);
};
/* tight white lower-case words, each on its own cue: [text, start][] ; stacked = one per line */
const Small: React.FC<{ ws: [string, number][]; x: number; y: number; size?: number; out?: number; stacked?: boolean; align?: "left" | "center" | "right"; hi?: string; rot?: number }> = ({ ws, x, y, size = 64, out = 1e9, stacked, align = "left", hi, rot = 0 }) => {
  const s = useS(); if (s < ws[0][1] - 0.02 || s > out + 0.2) return null; const o = p(s, out, 0.18);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translateX(${align === "center" ? -50 : align === "right" ? -100 : 0}%) rotate(${rot}deg)`, opacity: 1 - o, filter: `blur(${o * 10}px)`, display: "flex", flexDirection: stacked ? "column" : "row", alignItems: stacked ? (align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center") : "baseline", gap: stacked ? 0 : size * 0.24, fontFamily: GEI, fontWeight: 800, fontSize: size, lineHeight: 0.92, letterSpacing: "-0.055em", color: "#fff", whiteSpace: "nowrap", textShadow: "0 4px 18px rgba(3,8,28,.65)" }}>
      {ws.map(([t, a], i) => { const k = p(s, a, 0.24); return <span key={i} style={{ opacity: k, transform: `translateY(${(1 - k) * size * 0.5}px) scale(${1 + (1 - k) * 0.35})`, filter: k < 1 ? `blur(${(1 - k) * 14}px)` : undefined, color: t === hi ? "#8BB8FF" : undefined }}>{t}</span>; })}
    </div>);
};
/* words along a curve, revealed word by word */
const Curve: React.FC<{ d: string; ws: [string, number][]; size?: number; out?: number; hi?: string[]; id: string; slide?: number }> = ({ d, ws, size = 58, out = 1e9, hi = [], id, slide = 0 }) => {
  const s = useS(); if (s < ws[0][1] - 0.02 || s > out + 0.2) return null; const o = p(s, out, 0.18);
  return (
    <svg width={CW} height={CH} style={{ position: "absolute", inset: 0, opacity: 1 - o, filter: `blur(${o * 10}px) drop-shadow(0 4px 12px rgba(3,8,28,.7))`, overflow: "visible" }}>
      <path id={id} d={d} fill="none" />
      <text fontFamily="Geist" fontWeight={800} fontSize={size} letterSpacing="-0.035em" fill="#fff" textAnchor="middle">
        <textPath href={`#${id}`} startOffset={`${50 + slide * (1 - p(s, ws[0][1], 0.9))}%`}>
          {ws.map(([t, a], i) => <tspan key={i} opacity={p(s, a, 0.16)} fill={hi.includes(t) ? "#8BB8FF" : "#fff"}>{t + (i < ws.length - 1 ? " " : "")}</tspan>)}
        </textPath>
      </text>
    </svg>);
};
const Swoosh: React.FC<{ d: string; a: number; d2?: number; w?: number; color?: string; out?: number }> = ({ d, a, d2 = 0.3, w = 14, color = "#3B7EFF", out = 1e9 }) => {
  const s = useS(); if (s < a || s > out + 0.2) return null;
  return <svg width={CW} height={CH} style={{ position: "absolute", inset: 0, opacity: 1 - p(s, out, 0.18), overflow: "visible" }}><path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p(s, a, d2)} /></svg>;
};
const Logo: React.FC<{ size: number; k?: number; white?: boolean }> = ({ size, k = 1, white }) => (
  <svg width={size} height={size * 0.9} viewBox="0 0 20 18" style={{ overflow: "visible" }}>
    {[[0.75, 8.75, "#3B7EFF"], [4.75, 5.75, "#5B9AFF"], [8.75, 2.75, "#8BB8FF"]].map(([x, y, c], i) => { const q = Math.max(0, Math.min(1, k * 3 - i)); return <rect key={i} x={x as number} y={(y as number) - (1 - q) * 6} width={10.5} height={8.5} rx={2} fill={white ? "rgba(255,255,255,.18)" : "rgba(59,126,255,.18)"} stroke={white ? "#fff" : (c as string)} strokeWidth={1.5} opacity={q} />; })}
  </svg>);
const Cursor: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <svg width={64} height={64} viewBox="0 0 24 24" style={{ position: "absolute", left: x, top: y, transform: `scale(${s})`, transformOrigin: "10% 10%", filter: "drop-shadow(0 6px 10px rgba(0,0,0,.5))" }}><path d="M4 2 L20 13 L12.5 14.2 L16.5 22 L13.4 23.4 L9.5 15.6 L4 20 Z" fill="#fff" stroke="#111" strokeWidth={1.3} strokeLinejoin="round" /></svg>);

/* ---------- shots: behind the person / in front ---------- */
const headArc = (cx: number, cy: number, r: number) => `M ${cx - r} ${cy + r * 0.25} A ${r} ${r * 1.08} 0 0 1 ${cx + r} ${cy + r * 0.25}`;
const Deck: React.FC<{ name: string; a: number; x: number; y: number; rot: number; w?: number }> = ({ name, a, x, y, rot, w = 560 }) => {
  const s = useS(); if (s < a) return null; const k = pop(s, a, 12);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: w * 0.61, transform: `translate(-50%,-50%) rotate(${rot * k}deg) scale(${0.72 + 0.28 * k})`, background: "#fff", borderRadius: w * 0.036, boxShadow: "0 26px 60px rgba(3,8,28,.55)", padding: w * 0.055, fontFamily: GEI, color: "#121113", boxSizing: "border-box" }}>
      <div style={{ fontWeight: 800, fontSize: w * 0.066, letterSpacing: "-.03em" }}>{name}</div>
      {[0.86, 0.62].map((q, i) => <div key={i} style={{ height: w * 0.024, width: `${q * 100}%`, background: "#E3E6EC", borderRadius: 9, marginTop: w * 0.032 }} />)}
      <div style={{ display: "flex", alignItems: "flex-end", gap: w * 0.03, height: w * 0.2, marginTop: w * 0.045 }}>{[0.4, 0.62, 0.5, 0.95, 0.75].map((q, i) => <div key={i} style={{ width: w * 0.09, height: `${q * 100}%`, borderRadius: 6, background: i === 3 ? "#3B7EFF" : "#C9D3E6" }} />)}</div>
    </div>);
};
const App: React.FC = () => { // covers the old "100 decks / their idea" panel (canvas y 1487-1716, x 39-1040)
  const s = useS(), b = p(s, 15.5, 0.55), live = pop(s, 16.72, 9), cx = interpolate(s, [16.0, 16.62], [1010, 792], { ...cl, easing: Easing.inOut(Easing.cubic) }), cy = interpolate(s, [16.0, 16.62], [1790, 1655], { ...cl, easing: Easing.inOut(Easing.cubic) }), press = s > 16.68 && s < 16.8;
  const cell = (i: number) => p(s, 15.45 + i * 0.1, 0.3);
  return (<>
    <div style={{ position: "absolute", left: 18, top: 1452, width: 1044, height: 312, borderRadius: 34, background: "#0D0C10", border: "2px solid rgba(139,184,255,.45)", boxShadow: `0 30px 80px rgba(3,8,28,.7), 0 0 ${70 * live}px rgba(59,126,255,.75)`, overflow: "hidden", fontFamily: GEI }}>
      <div style={{ height: 58, background: "#17161C", display: "flex", alignItems: "center", gap: 12, padding: "0 24px" }}>
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <i key={c} style={{ width: 17, height: 17, borderRadius: 9, background: c }} />)}
        <span style={{ marginLeft: 14, color: "#9AA3B5", fontWeight: 600, fontSize: 25 }}>their-idea.app</span>
        <span style={{ marginLeft: "auto", transform: `scale(${live})`, background: "#1FA85A", color: "#fff", fontWeight: 800, fontSize: 24, padding: "5px 18px", borderRadius: 20 }}>● Live</span>
      </div>
      <div style={{ display: "flex", gap: 22, padding: 24 }}>
        {[0, 1, 2].map((i) => <div key={i} style={{ width: 200, height: 198, borderRadius: 20, border: `2.5px dashed rgba(139,184,255,${0.55 * (1 - cell(i))})`, position: "relative", overflow: "hidden" }}><div style={{ position: "absolute", inset: 0, opacity: cell(i), background: ["linear-gradient(135deg,#3B7EFF,#8BB8FF)", "linear-gradient(135deg,#6D4BFF,#3B7EFF)", "linear-gradient(135deg,#12B3C7,#5B9AFF)"][i] }} /><div style={{ position: "absolute", left: 18, bottom: 18, opacity: cell(i) }}><div style={{ width: 110, height: 15, borderRadius: 8, background: "#fff" }} /><div style={{ width: 70, height: 12, borderRadius: 8, background: "rgba(255,255,255,.6)", marginTop: 10 }} /></div></div>)}
        <div style={{ flex: 1 }}>
          <div style={{ height: 26, width: "92%", borderRadius: 10, background: b > 0.5 ? "#E8EDF7" : "#26252C", marginTop: 8 }} /><div style={{ height: 18, width: "70%", borderRadius: 10, background: b > 0.6 ? "#7F8AA0" : "#26252C", marginTop: 16 }} />
          <div style={{ marginTop: 34, height: 78, borderRadius: 22, background: b > 0.7 ? "#3B7EFF" : "#26252C", color: "#fff", fontWeight: 800, fontSize: 34, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${press ? 0.93 : 1})`, opacity: 1 }}>{b > 0.7 ? "Book now" : ""}</div>
        </div>
      </div>
    </div>
    {s > 15.95 && <Cursor x={cx} y={cy} s={press ? 0.85 : 1} />}
  </>);
};
const Tile: React.FC<{ t: string; a: number; x: number; from: number }> = ({ t, a, x, from }) => {
  const s = useS(); if (s < from) return null; const k = pop(s, from, 13), on = p(s, a, 0.2);
  return <div style={{ position: "absolute", left: x, top: 250, width: 490, height: 400, borderRadius: 44, transform: `scale(${0.8 + 0.2 * k}) translateY(${(1 - k) * 80}px)`, opacity: Math.min(1, k), background: `linear-gradient(160deg, rgba(91,154,255,${0.25 + 0.7 * on}), rgba(23,70,214,${0.25 + 0.72 * on}))`, border: "2px solid rgba(220,233,255,.55)", boxShadow: `0 30px 70px rgba(3,8,28,.45), 0 0 ${80 * on}px rgba(59,126,255,.6)`, display: "flex", alignItems: "flex-start", justifyContent: "center", paddingTop: 80, boxSizing: "border-box", fontFamily: BIG, fontSize: 124, color: `rgba(255,255,255,${0.35 + 0.65 * on})` }}>{t}</div>;
};
const CommentBar: React.FC = () => { // covers the old lime "COMMENT PROTOTYPE" pill (canvas y 1520-1735)
  const s = useS(), n = Math.max(0, Math.min(9, Math.floor((s - 58.04) / 0.055))), sent = pop(s, 58.72, 11), k = pop(s, 57.55, 14), dm = pop(s, 60.64, 12);
  return (<>
    <div style={{ position: "absolute", left: 34, top: 1492, width: 1012, height: 262, borderRadius: 48, transform: `scale(${0.985 + 0.015 * k})`, background: "#fff", boxShadow: "0 34px 90px rgba(3,8,28,.65)", fontFamily: GEI, color: "#121113", boxSizing: "border-box", padding: "30px 36px" }}>
      <div style={{ fontWeight: 700, fontSize: 30, color: "#7B8496", display: "flex", justifyContent: "space-between" }}><span>Add a comment…</span><span style={{ color: "#1FA85A", opacity: sent }}>Posted ✓</span></div>
      <div style={{ marginTop: 22, display: "flex", alignItems: "center", gap: 22 }}>
        <div style={{ flex: 1, height: 122, borderRadius: 61, background: "#EEF3FF", border: "4px solid #3B7EFF", boxSizing: "border-box", display: "flex", alignItems: "center", paddingLeft: 40, fontWeight: 800, fontSize: 68, letterSpacing: "-.04em", color: "#1746D6" }}>{"prototype".slice(0, n)}<span style={{ width: 5, height: 70, background: "#3B7EFF", marginLeft: 6, opacity: Math.floor(s * 4) % 2 ? 1 : 0.15 }} /></div>
        <div style={{ width: 122, height: 122, borderRadius: 61, background: "#3B7EFF", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${s > 58.68 && s < 58.82 ? 0.86 : 1})` }}><svg width={62} height={62} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg></div>
      </div>
    </div>
    {s > 60.6 && <div style={{ position: "absolute", right: 60, top: 1330, transform: `scale(${dm}) rotate(${-3 * dm}deg)`, transformOrigin: "100% 100%", background: "linear-gradient(135deg,#3B7EFF,#1746D6)", color: "#fff", fontFamily: GEI, fontWeight: 700, fontSize: 38, padding: "24px 34px", borderRadius: "34px 34px 8px 34px", boxShadow: "0 20px 50px rgba(3,8,28,.55)" }}>Here’s your prompt 👇</div>}
  </>);
};
const Behind: React.FC<{ id: string }> = ({ id }) => {
  const s = useS();
  if (id === "A") return (<>
    <Huge t="PROTOTYPE" a={0.32} out={1.98} y={330} h={420} />
    <Huge t="ONE" a={3.12} y={235} h={225} x={270} w={420} fill={ICE} /><Huge t="EVENING" a={3.4} y={480} h={390} />
  </>);
  if (id === "B1") return <Huge t="PITCHING" a={5.44} y={250} h={410} />;
  if (id === "B2") return (<><Huge t="PITCHING" a={4} y={250} h={410} out={6.5} />
    {[["v2.pptx", 6.86, 235, 460, -13], ["FINAL.pptx", 7.1, 850, 420, 11], ["v9.pptx", 7.32, 540, 350, -4], ["v31.pptx", 7.5, 195, 800, -9], ["last_one.pptx", 7.66, 890, 790, 10]].map(([n, a, x, y, r]) => <Deck key={n as string} name={n as string} a={a as number} x={x as number} y={y as number} rot={r as number} w={400} />)}</>);
  if (id === "C") return <Huge t="IDEA" a={15.64} y={225} h={500} w={860} />;
  if (id === "D") return (<>
    <div style={{ position: "absolute", left: 640, top: interpolate(s, [17.6, 20.6], [330, 215], cl), width: 270, height: 270, borderRadius: 200, background: "radial-gradient(circle at 38% 35%,#fff,#DCE9FF 45%,#9DBEFF)", boxShadow: "0 0 140px 40px rgba(139,184,255,.5)", opacity: p(s, 18.0, 0.35) * (1 - p(s, 20.95, 0.3)) }} />
    <Huge t="NIGHT" a={18.06} out={19.2} y={420} h={430} w={960} fill={ICE} />
    <Huge t="BUILDIFY" a={21.24} y={235} h={470} />
  </>);
  if (id === "E1") return (<><Tile t="CLIENTS" a={52.62} x={38} from={52.2} /><Tile t="INVESTORS" a={53.12} x={552} from={52.3} />{s > 52.45 && s < 53.9 && <Cursor x={interpolate(s, [52.5, 52.75, 53.0, 53.2], [560, 300, 300, 850], cl)} y={interpolate(s, [52.5, 52.75, 53.0, 53.2], [700, 520, 520, 500], cl)} />}</>);
  if (id === "E2") return <Huge t="WORKS." a={56.62} y={185} h={520} />;
  if (id === "F") return (<><Huge t="COMMENT" a={57.6} out={59.35} y={210} h={470} /><Huge t="PROMPT" a={60.6} y={210} h={470} /></>);
  return null;
};
const Front: React.FC<{ id: string }> = ({ id }) => {
  const s = useS();
  if (id === "A") return (<>
    <Small ws={[["this", 0]]} x={70} y={225} size={104} out={1.98} />
    <Small ws={[["won", 0.84], ["us a", 1.08]]} x={70} y={1500} size={104} out={1.98} />
    <Huge t="CLIENT" a={1.3} out={1.98} y={1610} h={300} w={940} />
    <Curve id="ca" d={headArc(690, 860, 350)} ws={[["and", 2.3], ["it", 2.62], ["took", 2.78], ["me", 2.98]]} size={74} out={3.34} />
    <Small ws={[["to", 3.62], ["build.", 3.84]]} x={540} y={1560} size={170} align="center" hi="build." />
  </>);
  if (id === "B1") return <Small ws={[["here’s", 4.62], ["the thing", 4.94], ["about", 5.22]]} x={60} y={700} size={86} stacked />;
  if (id === "B2") return (<><Deck name="Pitch_Deck.pptx" a={6.4} x={545} y={1655} rot={-3} w={740} />
    <Curve id="cb" d="M 30 1440 C 330 1425 700 1390 1060 1290" ws={[["every", 6.56], ["agency", 6.86], ["sends", 7.32], ["a", 7.6], ["DECK", 7.72]]} size={86} hi={["DECK"]} /></>);
  if (id === "C") return (<><App /><Curve id="cc" d={headArc(510, 830, 372)} ws={[["what", 13.88], ["they", 14.08], ["haven’t", 14.24], ["seen", 14.62]]} size={78} hi={["haven’t"]} out={15.6} />
    <Small ws={[["is their", 14.92], ["own", 15.42]]} x={64} y={1180} size={88} stacked hi="own" out={16.25} />
    <Small ws={[["already", 16.3]]} x={1010} y={1140} size={84} align="right" /><Small ws={[["working.", 16.72]]} x={1010} y={1222} size={126} align="right" hi="working." /></>);
  if (id === "D") return (<>
    <Small ws={[["so", 17.72], ["the", 17.96]]} x={60} y={330} size={96} out={19.2} />
    <Curve id="cd" d="M 10 1640 C 330 1760 760 1720 1075 1500" ws={[["before", 18.26], ["the", 18.48], ["pitch,", 18.66]]} size={150} hi={["pitch,"]} out={19.2} slide={10} />
    <Small ws={[["instead of", 19.4]]} x={70} y={1440} size={78} out={20.9} /><Small ws={[["polishing", 19.84], ["slides", 20.2]]} x={64} y={1530} size={150} out={20.9} />
    <Swoosh d="M 50 1625 C 330 1570 700 1650 1030 1585" a={20.42} w={20} color="#FF4D5E" out={20.9} />
    <Small ws={[["I", 21.0], ["opened", 21.08]]} x={70} y={1420} size={120} />
    {s > 21.24 && <div style={{ position: "absolute", left: 540, top: 1690, transform: `translate(-50%,-50%) scale(${pop(s, 21.24, 10)})`, width: 560, height: 210, borderRadius: 60, background: "#fff", boxShadow: "0 30px 90px rgba(3,8,28,.6), 0 0 120px rgba(59,126,255,.6)", display: "flex", alignItems: "center", justifyContent: "center", gap: 26, fontFamily: GEI, fontWeight: 800, fontSize: 92, letterSpacing: "-.05em", color: "#121113" }}><Logo size={112} k={p(s, 21.3, 0.5)} />buildify</div>}
  </>);
  if (id === "E1") return (<><Small ws={[["if you", 51.9], ["pitch to", 52.24]]} x={60} y={730} size={78} stacked out={53.8} /><Small ws={[["or", 52.94]]} x={540} y={400} size={96} align="center" out={53.8} />
    <Small ws={[["stop", 53.9], ["sending", 54.22]]} x={70} y={1400} size={140} /><Huge t="DECKS" a={54.54} y={1545} h={370} w={960} fill={ICE} /><Swoosh d="M 60 1830 C 380 1660 720 1720 1020 1580" a={54.78} d2={0.18} w={34} color="#FF4D5E" /></>);
  if (id === "E2") return <Small ws={[["send", 55.66], ["something", 55.84], ["that", 56.3]]} x={540} y={1500} size={150} stacked align="center" hi="something" />;
  if (id === "F") return (<><CommentBar /><Curve id="cf" d={headArc(565, 860, 352)} ws={[["and", 59.5], ["I’ll", 59.64], ["send", 59.78], ["you", 59.98], ["the", 60.14], ["exact", 60.26]]} size={74} hi={["exact"]} /></>);
  return null;
};
/* camera: [src time, focal x, focal y, zoom]; focal point stays at the same place in frame while zooming */
const CAM: Record<string, [number, number, number, number][]> = {
  A: [[0, 640, 1500, 1.32], [0.45, 600, 1200, 1.06], [1.25, 600, 900, 1.02], [1.95, 540, 700, 1.05], [2.12, 680, 950, 1.3], [3.0, 680, 950, 1.24], [3.35, 600, 1000, 1.0], [4.3, 540, 700, 1.02]],
  B1: [[4.53, 480, 950, 1.28], [5.3, 480, 950, 1.22], [5.6, 540, 1000, 1.0], [5.95, 540, 600, 1.02]], B2: [[6.43, 540, 1500, 1.1], [7.0, 540, 1400, 1.0], [7.6, 540, 1000, 1.0], [8.2, 540, 700, 1.02]],
  C: [[13.83, 510, 950, 1.24], [14.6, 510, 950, 1.16], [14.95, 540, 1000, 1.0], [16.4, 540, 600, 1.01], [16.75, 540, 900, 1.03], [17.2, 540, 900, 1.05]],
  D: [[17.6, 480, 900, 1.12], [18.3, 540, 1000, 1.0], [19.2, 540, 1200, 1.04], [19.45, 480, 1600, 1.16], [20.9, 480, 1600, 1.1], [21.25, 540, 1000, 1.0], [21.83, 540, 1000, 1.05]],
  E1: [[51.8, 450, 950, 1.14], [52.3, 540, 900, 1.0], [53.7, 540, 900, 1.05], [53.95, 500, 1600, 1.16], [54.55, 540, 1700, 1.06], [55, 540, 1600, 1.08]], E2: [[55.53, 480, 1100, 1.3], [56.5, 480, 1100, 1.24], [56.72, 540, 900, 1.0], [57.1, 540, 900, 1.06]],
  F: [[57.6, 540, 700, 1.04], [58.0, 540, 1500, 1.0], [58.9, 540, 1650, 1.06], [59.4, 570, 950, 1.2], [60.4, 570, 950, 1.16], [60.7, 540, 1100, 1.0], [61.63, 540, 1100, 1.04]],
};
const cam = (id: string, s: number) => { const k = CAM[id], T = k.map((q) => q[0]), v = (i: number) => interpolate(s, T, k.map((q) => q[i]), { ...cl, easing: Easing.inOut(Easing.cubic) }); return [v(1), v(2), v(3)]; };

const ShotView: React.FC<{ sh: Shot }> = ({ sh }) => {
  const f = useCurrentFrame(), n = String(Math.min(sh.idx + f, sh.idx + sh.len - 1)).padStart(4, "0"), s = (sh.src + sh.idx + f) / FPS;
  const [fx, fy, z] = cam(sh.id, s), [px, , pz] = cam(sh.id, s - 1 / FPS), v = Math.abs(z - pz) * 260 + Math.abs(fx - px) * 0.04;
  const y0 = 120; // resting viewport top inside the stage
  let tx = fx - fx * z, ty = fy - y0 - fy * z; tx = Math.min(0, Math.max(1080 - CW * z, tx)); ty = Math.min(0, Math.max(1920 - CH * z, ty));
  const flash = interpolate(f, [0, 5], [sh.at === 0 ? 0 : 0.55, 0], cl), blur = Math.min(9, v) + interpolate(f, [0, 5], [sh.at === 0 ? 22 : 9, 0], cl);
  const mid = sh.id === "A" ? interpolate(s, [1.94, 2.02, 2.2], [0, 0.7, 0], cl) : 0, night = sh.id === "D" ? 0.5 * p(s, 17.6, 0.4) * (1 - p(s, 20.95, 0.35)) : 0, hot = sh.id === "D" ? p(s, 21.2, 0.2) : 0;
  const par = (z - 1) * -26; // slight parallax between room and person
  const lay: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: CW, height: CH };
  return (
    <AbsoluteFill style={{ background: "#0D0C10", overflow: "hidden" }}><S.Provider value={s}>
      <div style={{ ...lay, transformOrigin: "0 0", transform: `translate(${tx}px,${ty}px) scale(${z})`, filter: blur > 0.6 ? `blur(${blur}px)` : undefined }}>
        <Img src={staticFile(`kinetic/bg/${sh.seg}/${n}.jpg`)} style={{ ...lay, transform: `translateY(${par}px) scale(1.03)`, filter: "brightness(.88) saturate(.95) contrast(1.04)" }} />
        <div style={{ ...lay, background: "radial-gradient(760px 720px at 50% 24%, rgba(59,126,255,.24), transparent 72%), linear-gradient(180deg, rgba(8,14,40,.42), transparent 42%)" }} />
        <div style={{ ...lay, background: "#0A1440", opacity: night }} />
        <Behind id={sh.id} />
        <Img src={staticFile(`kinetic/fg/${sh.seg}/${n}.webp`)} style={{ ...lay, filter: `brightness(${1.06 - night * 0.35 + hot * 0.05}) contrast(1.03) drop-shadow(0 0 34px rgba(4,10,34,.55))` }} />
        <div style={{ ...lay, background: "linear-gradient(180deg, transparent 58%, rgba(8,12,30,.62) 92%)" }} />
        <Front id={sh.id} />
      </div>
      <AbsoluteFill style={{ background: "#EAF2FF", opacity: Math.max(flash, mid) }} />
    </S.Provider></AbsoluteFill>);
};
const End: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS, k = p(t, 0.05, 0.75), g = p(t, 0.45, 0.5), w = (a: number) => p(t, a, 0.4);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(900px 900px at 50% 44%, rgba(59,126,255,${0.42 * g}), transparent 70%), #0D0C10`, alignItems: "center", justifyContent: "center", fontFamily: GEI, color: "#fff" }}>
      <div style={{ transform: `scale(${interpolate(t, [0, 0.8], [3.2, 1], { ...cl, easing: ease }) + t * 0.012})`, filter: `blur(${(1 - k) * 12}px) drop-shadow(0 0 ${50 * g}px rgba(59,126,255,.9))` }}><Logo size={300} k={k} /></div>
      <div style={{ marginTop: 44, fontWeight: 800, fontSize: 170, letterSpacing: "-.06em", lineHeight: 1, opacity: w(0.5), transform: `translateY(${(1 - w(0.5)) * 50}px)` }}>buildify</div>
      <div style={{ marginTop: 40, fontWeight: 700, fontSize: 60, letterSpacing: "-.03em", display: "flex", gap: 18 }}><span style={{ opacity: w(0.85) }}>Prototype fast.</span><span style={{ opacity: w(1.1), color: "#8BB8FF" }}>Spend less.</span></div>
      <div style={{ marginTop: 34, fontWeight: 600, fontSize: 42, color: "#9AA3B5", opacity: w(1.35) }}>buildify.sh</div>
    </AbsoluteFill>);
};
export const KineticReel: React.FC = () => {
  const [h] = useState(() => delayRender("fonts")); useEffect(() => { Promise.allSettled(faces.map((x) => x.loaded)).then(() => continueRender(h)); }, [h]);
  return (
    <AbsoluteFill style={{ background: "#0D0C10" }}>
      {SHOTS.map((sh) => <Sequence key={sh.id} from={sh.at} durationInFrames={sh.len}><ShotView sh={sh} /></Sequence>)}
      <Sequence from={716}><End /></Sequence>
      <Audio src={staticFile("kinetic/vo.wav")} /><Audio src={staticFile("kinetic/sfx.wav")} />
      <Audio src={staticFile("music/pumpupthemind-creative-technology-showreel-241274.mp3")} volume={(f) => interpolate(f, [0, 10, 700, 722, 770, 795], [0.05, 0.13, 0.13, 0.4, 0.4, 0], cl)} />
    </AbsoluteFill>);
};
