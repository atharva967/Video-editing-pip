// HR-activity meme reel (1080x1920). Pre-cut, upscaled clip (public/hr/clips/<id>.mp4) in the middle,
// a blurred copy behind it, a hook line on top, chunked captions below, emoji pops and punch-in zooms
// on the laugh beats, funny music under the original audio, and a short TechnoTribes end tag.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export type HrReelProps = {
  id: string; fps: number; dur: number; // clip length in seconds
  hook: string; hookHi?: string; // hookHi: a word in the hook drawn in red
  label?: string; // small chip above the video, e.g. "Weekend fun 🎉"
  captions: { t0: number; t1: number; text: string }[];
  punches: { t: number; dur?: number; scale?: number }[];
  stickers: { t: number; emoji: string; x: number; y: number; size?: number }[];
  music: string; musicStart?: number; musicVol?: number; clipVol?: number;
  endSec?: number;
};

const faces: FontFace[] = [];
const font = (fam: string, file: string, w: string) => {
  if (typeof FontFace !== "undefined" && typeof document !== "undefined") {
    const f = new FontFace(fam, `url('${staticFile(`fonts/${file}`)}') format('woff2')`, { weight: w, display: "block" });
    document.fonts.add(f); f.load().catch(() => {}); faces.push(f);
  }
  return `"${fam}"`;
};
export const MONT = font("Montserrat", "Montserrat-latin.woff2", "600 900");
export const useFonts = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => { Promise.allSettled(faces.map((f) => f.loaded)).then(() => continueRender(h)); }, [h]);
};

export const RED = "#EF4444", INK = "#0C0C0C";
export const VW = 1080, VH = 810, VY = 470; // video window: 4:3 crop of the 16:9 call (sides trimmed)

export const hrReelFrames = (p: HrReelProps) => Math.round((p.dur + (p.endSec ?? 1.6)) * p.fps);

export const Hook: React.FC<{ text: string; hi?: string }> = ({ text, hi }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 12, stiffness: 140 } });
  const parts = hi ? text.split(hi) : [text];
  return (
    <div style={{ position: "absolute", top: 150, left: 60, right: 60, display: "flex", justifyContent: "center", transform: `scale(${0.85 + 0.15 * s})`, opacity: s }}>
      <div style={{ background: "#fff", color: INK, fontFamily: MONT, fontWeight: 900, fontSize: 62, lineHeight: 1.12, textAlign: "center", padding: "26px 34px", borderRadius: 26, boxShadow: "0 18px 50px rgba(0,0,0,.45)" }}>
        {parts.map((p, i) => <React.Fragment key={i}>{p}{i < parts.length - 1 && <span style={{ color: RED }}>{hi}</span>}</React.Fragment>)}
      </div>
    </div>
  );
};

export const Captions: React.FC<{ caps: HrReelProps["captions"] }> = ({ caps }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const c = caps.find((c) => t >= c.t0 && t < c.t1);
  if (!c) return null;
  const k = interpolate(t, [c.t0, c.t0 + 0.12], [0.8, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: VY + VH + 56, left: 60, right: 60, textAlign: "center", transform: `scale(${k})` }}>
      <span style={{ fontFamily: MONT, fontWeight: 900, fontSize: 64, lineHeight: 1.15, color: "#FFE14D", WebkitTextStroke: "10px #000", paintOrder: "stroke fill", textTransform: "uppercase" }}>{c.text}</span>
    </div>
  );
};

export const Sticker: React.FC<{ s: HrReelProps["stickers"][number] }> = ({ s }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const k = spring({ frame: f, fps, config: { damping: 8, stiffness: 180 } });
  const o = interpolate(f, [0, 3, 34, 42], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <div style={{ position: "absolute", left: s.x, top: s.y, fontSize: s.size ?? 150, transform: `scale(${k}) rotate(${(1 - k) * -30}deg)`, opacity: o, fontFamily: "Noto Color Emoji" }}>{s.emoji}</div>;
};

export const EndTag: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 14 } });
  return (
    <AbsoluteFill style={{ background: INK, alignItems: "center", justifyContent: "center", opacity: interpolate(f, [0, 6], [0, 1], { extrapolateRight: "clamp" }) }}>
      <div style={{ fontFamily: MONT, fontWeight: 900, fontSize: 96, color: "#E8E8E8", transform: `scale(${0.9 + 0.1 * s})` }}>Techno<span style={{ color: RED }}>Tribes</span></div>
      <div style={{ marginTop: 26, fontFamily: MONT, fontWeight: 700, fontSize: 44, color: "#999" }}>work hard, laugh harder 😄</div>
    </AbsoluteFill>
  );
};

export const HrReel: React.FC<HrReelProps> = (p) => {
  useFonts();
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const clipF = Math.round(p.dur * fps);
  let z = 1;
  for (const pu of p.punches) {
    const d = pu.dur ?? 1.2, sc = pu.scale ?? 1.25;
    if (t >= pu.t && t < pu.t + d) {
      const a = interpolate(t, [pu.t, pu.t + 0.18], [1, sc], { extrapolateRight: "clamp", easing: Easing.out(Easing.back(2)) });
      const b = interpolate(t, [pu.t + d - 0.25, pu.t + d], [sc, 1], { extrapolateLeft: "clamp" });
      z = t < pu.t + d - 0.25 ? a : b;
    }
  }
  const src = staticFile(`hr/clips/${p.id}.mp4`);
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Sequence durationInFrames={clipF}>
        <AbsoluteFill style={{ overflow: "hidden" }}>
          <OffthreadVideo src={src} muted style={{ position: "absolute", height: 1920, left: "50%", transform: "translateX(-50%) scale(1.15)", filter: "blur(38px) brightness(.45) saturate(1.2)" }} />
        </AbsoluteFill>
        <div style={{ position: "absolute", left: 0, top: VY, width: VW, height: VH, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,.6)", border: "6px solid #fff", borderLeft: 0, borderRight: 0 }}>
          <OffthreadVideo src={src} volume={p.clipVol ?? 1} style={{ position: "absolute", width: 1440, height: VH, left: -180, transform: `scale(${z})`, transformOrigin: "50% 45%" }} />
        </div>
        {p.label && (
          <div style={{ position: "absolute", top: VY - 76, left: 60, fontFamily: MONT, fontWeight: 800, fontSize: 34, color: "#fff", background: RED, padding: "10px 22px", borderRadius: 14 }}>{p.label}</div>
        )}
        <Hook text={p.hook} hi={p.hookHi} />
        <Captions caps={p.captions} />
        {p.stickers.map((s, i) => (
          <Sequence key={i} from={Math.round(s.t * fps)} durationInFrames={44}>
            <Sticker s={s} />
            <Audio src={staticFile("sfx/pop.wav")} volume={0.55} />
          </Sequence>
        ))}
        <div style={{ position: "absolute", bottom: 120, left: 0, right: 0, textAlign: "center", fontFamily: MONT, fontWeight: 800, fontSize: 34, color: "rgba(255,255,255,.75)" }}>Techno<span style={{ color: RED }}>Tribes</span> · weekend fun</div>
      </Sequence>
      <Sequence from={clipF}><EndTag /></Sequence>
      <Audio src={staticFile(`hr/music/${p.music}.mp3`)} startFrom={Math.round((p.musicStart ?? 0) * fps)}
        volume={(fr) => interpolate(fr, [0, 8, clipF, hrReelFrames(p) - 6, hrReelFrames(p)], [0, p.musicVol ?? 0.2, p.musicVol ?? 0.2, 0.35, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
    </AbsoluteFill>
  );
};
