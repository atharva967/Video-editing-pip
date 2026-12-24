// HR reel with movie-meme cutaways. The reel is a list of parts: pieces of the call clip and full-screen meme clips.
// Captions and stickers of call parts are keyed to CLIP time; meme captions to MEME-FILE time. Music stops for every meme.
import React from "react";
import { AbsoluteFill, Audio, Easing, Freeze, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, EndTag, Hook, HrReelProps, INK, MONT, RED, Sticker, VH, VW, VY, useFonts } from "./HrReel";

type Cap = { t0: number; t1: number; text: string };
type Part = { clip: [number, number]; zoom?: number; still?: number } | { meme: string; cuts: [number, number][]; caps: Cap[]; vol?: number; pos?: string; plain?: boolean } | { card: string; sub: string; dur: number };
export type HrMemeReelProps = Omit<HrReelProps, "dur"> & { parts: Part[] };
const FPS = 30, fr = (s: number) => Math.round(s * FPS);
const len = (p: Part) => ("clip" in p ? fr(p.clip[1] - p.clip[0]) : "card" in p ? fr(p.dur) : p.cuts.reduce((a, [x, y]) => a + fr(y - x), 0));
const END = 48;
export const hrMemeFrames = (p: HrMemeReelProps) => p.parts.reduce((a, q) => a + len(q), 0) + END;
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Call: React.FC<{ p: HrMemeReelProps; a: number; n: number; zoom: number; still?: number; beforeMeme: boolean; afterMeme: boolean }> = ({ p, a, n, zoom, still, beforeMeme, afterMeme }) => {
  const f = useCurrentFrame(), t = a + f / FPS, src = staticFile(`hr/clips/${p.id}.mp4`), from = fr(a);
  let z = zoom * interpolate(f, [0, n], [1, 1.035]);
  for (const u of p.punches) { const d = u.dur ?? 1.2, s = u.scale ?? 1.2; z *= interpolate(t, [u.t, u.t + 0.18, u.t + d - 0.25, u.t + d], [1, s, s, 1], { ...cl, easing: Easing.out(Easing.quad) }); }
  if (beforeMeme) z *= interpolate(f, [n - 9, n], [1, 1.45], { ...cl, easing: Easing.in(Easing.cubic) }); // slam in towards the cut
  if (afterMeme) z *= interpolate(f, [0, 8], [1.25, 1], { ...cl, easing: Easing.out(Easing.cubic) });
  return <>
    <AbsoluteFill style={{ overflow: "hidden" }}><OffthreadVideo src={staticFile(`hr/clips/bg/${p.id}.mp4`)} startFrom={from} muted style={{ position: "absolute", width: 1080, height: 1920, transform: "scale(1.06)" }} /></AbsoluteFill>
    <div style={{ position: "absolute", left: 0, top: VY, width: VW, height: VH, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,.6)", border: "6px solid #fff", borderLeft: 0, borderRight: 0 }}>
      <OffthreadVideo src={src} startFrom={from} volume={(k) => interpolate(k, [0, 2, n - 3, n], [0, 1, 1, 0], cl) * (p.clipVol ?? 1)} style={{ position: "absolute", width: 1440, height: VH, left: -180, transform: `scale(${z})`, transformOrigin: "50% 62%" }} />
      {still !== undefined && t < still && <Freeze frame={0}><OffthreadVideo muted src={src} startFrom={fr(still) + 1} style={{ position: "absolute", width: 1440, height: VH, left: -180, transform: `scale(${z})`, transformOrigin: "50% 62%" }} /></Freeze>}
    </div>
    <Sequence from={-from} layout="none"><Captions caps={p.captions} /></Sequence>
    {p.stickers.filter((s) => s.t >= a && s.t < a + n / FPS).map((s, i) => <Sequence key={i} from={fr(s.t - a)} durationInFrames={44}><Sticker s={s} /><Audio src={staticFile("sfx/pop.wav")} volume={0.5} /></Sequence>)}
  </>;
};

// wide memes: a tall window over a soft darkened zoom of the same picture, cropped around the face (pos)
const WY = 380, WH = 960;
const Card: React.FC<{ text: string; sub: string; n: number }> = ({ text, sub }) => { const f = useCurrentFrame(), { fps } = useVideoConfig(), s = spring({ frame: f, fps, config: { damping: 12, stiffness: 170 } }), b = spring({ frame: f - 16, fps, config: { damping: 12, stiffness: 190 } });
  return <AbsoluteFill style={{ background: "#0B7FB8", overflow: "hidden" }}>
    <svg width={1080} height={1920} style={{ position: "absolute", transform: `scale(${1.1 + f * 0.002})` }}>{Array.from({ length: 18 }, (_, i) => <path key={i} d={`M540 960 L${540 + 1700 * Math.cos((i * 20 * Math.PI) / 180)} ${960 + 1700 * Math.sin((i * 20 * Math.PI) / 180)} L${540 + 1700 * Math.cos(((i * 20 + 10) * Math.PI) / 180)} ${960 + 1700 * Math.sin(((i * 20 + 10) * Math.PI) / 180)} Z`} fill="#1595CF" />)}
      {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={(i * 271) % 1080} cy={1980 - ((i * 337 + f * (5 + (i % 4))) % 2000)} r={12 + (i % 5) * 9} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={5} />)}</svg>
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <div style={{ fontFamily: MONT, fontWeight: 900, fontSize: 168, lineHeight: 1, color: "#FFE14D", WebkitTextStroke: "26px #072C44", paintOrder: "stroke fill", transform: `rotate(${-5 + (1 - s) * -14}deg) scale(${0.4 + 0.6 * s})`, padding: "0 60px" }}>{text}</div>
      <div style={{ marginTop: 70, fontFamily: MONT, fontWeight: 800, fontSize: 56, color: "#fff", WebkitTextStroke: "12px #072C44", paintOrder: "stroke fill", opacity: Math.min(1, Math.max(0, b * 1.4)), transform: `translateY(${(1 - b) * 40}px)` }}>{sub}</div>
    </AbsoluteFill><Audio src={staticFile("sfx/later.wav")} volume={0.8} /></AbsoluteFill>; };

const Meme: React.FC<{ q: Extract<Part, { meme: string }>; n: number }> = ({ q, n }) => {
  const f = useCurrentFrame(), src = staticFile(`hr/memes/${q.meme}.mp4`); let at = 0;
  const shake = q.plain ? 0 : f < 7 ? Math.sin(f * 2.6) * (7 - f) * 4 : 0;
  return <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
    {q.cuts.map(([a, b], i) => { const from = at, m = fr(b - a); at += m; const base = 1.01 + i * 0.1, z = f < from ? base : base + interpolate(f - from, [0, m], [0, 0.05], cl) + (i === 0 && !q.plain ? interpolate(f, [0, 7], [0.22, 0], { ...cl, easing: Easing.out(Easing.cubic) }) : 0);
      const wide = q.pos !== undefined;
      return <Sequence key={i} from={from} durationInFrames={m} layout="none">{wide && <OffthreadVideo src={src} startFrom={fr(a)} muted style={{ position: "absolute", width: 1080, height: 1920, objectFit: "cover", objectPosition: q.pos, transform: "scale(1.15)", filter: "blur(16px) brightness(.4)" }} />}
        <div style={wide ? { position: "absolute", left: 0, top: WY, width: 1080, height: WH, overflow: "hidden", borderTop: "6px solid #fff", borderBottom: "6px solid #fff" } : { position: "absolute", inset: 0 }}><OffthreadVideo src={src} startFrom={fr(a)} volume={(k) => interpolate(k, [0, 2, m - 2, m], [0, 1, 1, 0], cl) * (q.vol ?? 1)} style={{ position: "absolute", width: 1080, height: wide ? WH : 1920, objectFit: "cover", objectPosition: q.pos ?? "50% 50%", transform: `translateX(${shake}px) scale(${z})`, transformOrigin: "46% 34%" }} /></div>
        {q.caps.filter((c) => c.t0 < b && c.t1 > a).map((c, j) => <MemeCap key={j} y={q.pos !== undefined ? 1400 : 1240} text={c.text} on={fr(Math.max(0, c.t0 - a))} off={fr(c.t1 - a)} />)}</Sequence>; })}
    <AbsoluteFill style={{ background: "#fff", opacity: interpolate(f, [0, 5], [0.85, 0], cl) }} />
    {!q.plain && <Audio src={staticFile("sfx/boom.wav")} volume={0.55} />}
  </AbsoluteFill>;
};
const MemeCap: React.FC<{ text: string; on: number; off: number; y: number }> = ({ text, on, off, y }) => { const f = useCurrentFrame(), { fps } = useVideoConfig(); if (f < on || f >= off) return null; const s = spring({ frame: f - on, fps, config: { damping: 11, stiffness: 210 } });
  return <div style={{ position: "absolute", top: y, left: 50, right: 50, textAlign: "center", transform: `scale(${0.6 + 0.4 * s})` }}><span style={{ fontFamily: MONT, fontWeight: 900, fontSize: text.length > 18 ? 88 : 104, lineHeight: 1.08, color: "#FFE14D", WebkitTextStroke: "16px #000", paintOrder: "stroke fill", textTransform: "uppercase" }}>{text}</span></div>; };

export const HrMemeReel: React.FC<HrMemeReelProps> = (p) => {
  useFonts(); let at = 0; const L = p.parts.map((q) => { const s = at, n = len(q); at += n; return { q, s, n }; }), total = at, memes = L.filter((x) => !("clip" in x.q));
  const vol = (k: number) => { const v = p.musicVol ?? 0.2; if (v === 0) return 0; if (memes.some((m) => k >= m.s - 5 && k < m.s + m.n - 2)) return 0; return interpolate(k, [0, 8, total, total + END - 6, total + END], [0, v, v, 0.35, 0], cl); };
  return <AbsoluteFill style={{ background: INK }}>
    {L.map(({ q, s, n }, i) => <Sequence key={i} from={s} durationInFrames={n}>{"clip" in q ? <Call p={p} a={q.clip[0]} n={n} zoom={q.zoom ?? 1} still={q.still} beforeMeme={!!L[i + 1] && !("clip" in L[i + 1].q)} afterMeme={!!L[i - 1] && !("clip" in L[i - 1].q)} /> : null}</Sequence>)}
    <Sequence durationInFrames={total}><div style={{ position: "absolute", inset: 0, transform: p.hook.length > 48 ? "translateY(-62px)" : undefined }}><Freeze frame={90}><Hook text={p.hook} hi={p.hookHi} /></Freeze></div>
      {p.label && <div style={{ position: "absolute", top: VY - 76, left: 60, fontFamily: MONT, fontWeight: 800, fontSize: 34, color: "#fff", background: RED, padding: "10px 22px", borderRadius: 14 }}>{p.label}</div>}
      <div style={{ position: "absolute", bottom: 120, left: 0, right: 0, textAlign: "center", fontFamily: MONT, fontWeight: 800, fontSize: 34, color: "rgba(255,255,255,.75)" }}>Techno<span style={{ color: RED }}>Tribes</span> · weekend fun</div></Sequence>
    {memes.map(({ q, s, n }, i) => <React.Fragment key={i}><Sequence from={s} durationInFrames={n}>{"card" in q ? <Card text={q.card} sub={q.sub} n={n} /> : <Meme q={q as Extract<Part, { meme: string }>} n={n} />}</Sequence>
      <Sequence from={s - 10}><Audio src={staticFile("sfx/scratch.wav")} volume={0.4} /></Sequence><Sequence from={s + n - 5}><Audio src={staticFile("sfx/whoosh.wav")} volume={0.5} /></Sequence></React.Fragment>)}
    <Sequence from={total}><EndTag /></Sequence>
    <Audio src={staticFile(`hr/music/${p.music}.mp3`)} startFrom={fr(p.musicStart ?? 0)} volume={vol} />
  </AbsoluteFill>;
};
