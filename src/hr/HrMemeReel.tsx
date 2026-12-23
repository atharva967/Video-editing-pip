// HR reel with movie-meme cutaways. The reel is a list of parts: pieces of the call clip and full-screen meme clips.
// Captions and stickers of call parts are keyed to CLIP time; meme captions to MEME-FILE time. Music stops for every meme.
import React from "react";
import { AbsoluteFill, Audio, Easing, Freeze, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, EndTag, Hook, HrReelProps, INK, MONT, RED, Sticker, VH, VW, VY, useFonts } from "./HrReel";

type Cap = { t0: number; t1: number; text: string };
type Part = { clip: [number, number]; zoom?: number; still?: number } | { meme: string; cuts: [number, number][]; caps: Cap[]; vol?: number };
export type HrMemeReelProps = Omit<HrReelProps, "dur"> & { parts: Part[] };
const FPS = 30, fr = (s: number) => Math.round(s * FPS);
const len = (p: Part) => ("clip" in p ? fr(p.clip[1] - p.clip[0]) : p.cuts.reduce((a, [x, y]) => a + fr(y - x), 0));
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
    <AbsoluteFill style={{ overflow: "hidden" }}><OffthreadVideo src={src} startFrom={from} muted style={{ position: "absolute", height: 1920, left: "50%", transform: "translateX(-50%) scale(1.15)", filter: "blur(38px) brightness(.45) saturate(1.2)" }} /></AbsoluteFill>
    <div style={{ position: "absolute", left: 0, top: VY, width: VW, height: VH, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,.6)", border: "6px solid #fff", borderLeft: 0, borderRight: 0 }}>
      <OffthreadVideo src={src} startFrom={from} volume={(k) => interpolate(k, [0, 2, n - 3, n], [0, 1, 1, 0], cl) * (p.clipVol ?? 1)} style={{ position: "absolute", width: 1440, height: VH, left: -180, transform: `scale(${z})`, transformOrigin: "50% 62%" }} />
      {still !== undefined && t < still && <Freeze frame={0}><OffthreadVideo muted src={src} startFrom={fr(still) + 1} style={{ position: "absolute", width: 1440, height: VH, left: -180, transform: `scale(${z})`, transformOrigin: "50% 62%" }} /></Freeze>}
    </div>
    <Sequence from={-from} layout="none"><Captions caps={p.captions} /></Sequence>
    {p.stickers.filter((s) => s.t >= a && s.t < a + n / FPS).map((s, i) => <Sequence key={i} from={fr(s.t - a)} durationInFrames={44}><Sticker s={s} /><Audio src={staticFile("sfx/pop.wav")} volume={0.5} /></Sequence>)}
  </>;
};

const Meme: React.FC<{ q: Extract<Part, { meme: string }>; n: number }> = ({ q, n }) => {
  const f = useCurrentFrame(), src = staticFile(`hr/memes/${q.meme}.mp4`); let at = 0;
  const shake = f < 7 ? Math.sin(f * 2.6) * (7 - f) * 4 : 0;
  return <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
    {q.cuts.map(([a, b], i) => { const from = at, m = fr(b - a); at += m; const base = 1.01 + i * 0.1, z = f < from ? base : base + interpolate(f - from, [0, m], [0, 0.05], cl) + (i === 0 ? interpolate(f, [0, 7], [0.22, 0], { ...cl, easing: Easing.out(Easing.cubic) }) : 0);
      return <Sequence key={i} from={from} durationInFrames={m} layout="none"><OffthreadVideo src={src} startFrom={fr(a)} volume={(k) => interpolate(k, [0, 2, m - 2, m], [0, 1, 1, 0], cl) * (q.vol ?? 1)} style={{ position: "absolute", width: 1080, height: 1920, objectFit: "cover", transform: `translateX(${shake}px) scale(${z})`, transformOrigin: "46% 34%" }} />
        {q.caps.filter((c) => c.t0 < b && c.t1 > a).map((c, j) => <MemeCap key={j} text={c.text} on={fr(Math.max(0, c.t0 - a))} off={fr(c.t1 - a)} />)}</Sequence>; })}
    <AbsoluteFill style={{ background: "#fff", opacity: interpolate(f, [0, 5], [0.85, 0], cl) }} />
    <Audio src={staticFile("sfx/boom.wav")} volume={0.55} />
  </AbsoluteFill>;
};
const MemeCap: React.FC<{ text: string; on: number; off: number }> = ({ text, on, off }) => { const f = useCurrentFrame(), { fps } = useVideoConfig(); if (f < on || f >= off) return null; const s = spring({ frame: f - on, fps, config: { damping: 11, stiffness: 210 } });
  return <div style={{ position: "absolute", top: 1240, left: 50, right: 50, textAlign: "center", transform: `scale(${0.6 + 0.4 * s})` }}><span style={{ fontFamily: MONT, fontWeight: 900, fontSize: 104, lineHeight: 1.08, color: "#FFE14D", WebkitTextStroke: "16px #000", paintOrder: "stroke fill", textTransform: "uppercase" }}>{text}</span></div>; };

export const HrMemeReel: React.FC<HrMemeReelProps> = (p) => {
  useFonts(); let at = 0; const L = p.parts.map((q) => { const s = at, n = len(q); at += n; return { q, s, n }; }), total = at, memes = L.filter((x) => "meme" in x.q);
  const vol = (k: number) => { const v = p.musicVol ?? 0.2; if (memes.some((m) => k >= m.s - 5 && k < m.s + m.n - 2)) return 0; return interpolate(k, [0, 8, total, total + END - 6, total + END], [0, v, v, 0.35, 0], cl); };
  return <AbsoluteFill style={{ background: INK }}>
    {L.map(({ q, s, n }, i) => <Sequence key={i} from={s} durationInFrames={n}>{"clip" in q ? <Call p={p} a={q.clip[0]} n={n} zoom={q.zoom ?? 1} still={q.still} beforeMeme={!!L[i + 1] && "meme" in L[i + 1].q} afterMeme={!!L[i - 1] && "meme" in L[i - 1].q} /> : null}</Sequence>)}
    <Sequence durationInFrames={total}><Freeze frame={90}><Hook text={p.hook} hi={p.hookHi} /></Freeze>
      {p.label && <div style={{ position: "absolute", top: VY - 76, left: 60, fontFamily: MONT, fontWeight: 800, fontSize: 34, color: "#fff", background: RED, padding: "10px 22px", borderRadius: 14 }}>{p.label}</div>}
      <div style={{ position: "absolute", bottom: 120, left: 0, right: 0, textAlign: "center", fontFamily: MONT, fontWeight: 800, fontSize: 34, color: "rgba(255,255,255,.75)" }}>Techno<span style={{ color: RED }}>Tribes</span> · weekend fun</div></Sequence>
    {memes.map(({ q, s, n }, i) => <React.Fragment key={i}><Sequence from={s} durationInFrames={n}><Meme q={q as Extract<Part, { meme: string }>} n={n} /></Sequence>
      <Sequence from={s - 10}><Audio src={staticFile("sfx/scratch.wav")} volume={0.4} /></Sequence><Sequence from={s + n - 5}><Audio src={staticFile("sfx/whoosh.wav")} volume={0.5} /></Sequence></React.Fragment>)}
    <Sequence from={total}><EndTag /></Sequence>
    <Audio src={staticFile(`hr/music/${p.music}.mp3`)} startFrom={fr(p.musicStart ?? 0)} volume={vol} />
  </AbsoluteFill>;
};
