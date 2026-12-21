// Pellucid explainer (16:9). Each scene: a 2x screenshot of the real app (3200x1800) with an eased
// camera move (crop rect from -> to), optional stop-motion frames, a section chip and subtitles.
import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, Easing, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { continueRender, delayRender } from "remotion";
import { useEffect, useState } from "react";

const SRC_W = 3200, SRC_H = 1800, W = 1920, H = 1080;
type Rect = [number, number, number]; // x, y, width (height = width * 9/16)
export type Scene = {
  frames: { img: string; at: number }[]; // seconds from scene start
  from: Rect; to: Rect;
  vo?: string; dur: number; caption: string; chip?: string; capTop?: boolean;
  end?: boolean;
};
export type PellucidProps = { scenes: Scene[]; music?: string; lead: number; fps: number };

const faces: FontFace[] = [];
const font = (family: string, file: string, weight: string, style = "normal") => {
  if (typeof FontFace !== "undefined" && typeof document !== "undefined") {
    const f = new FontFace(family, `url('${staticFile(`fonts/${file}`)}') format('woff2')`, { weight, style, display: "block" });
    document.fonts.add(f); f.load().catch(() => {}); faces.push(f);
  }
  return `"${family}"`;
};
const GEIST = font("Geist", "Geist.woff2", "400 900");
const FRAUNCES = font("Fraunces", "Fraunces-600.woff2", "600");
font("Fraunces", "Fraunces-600-italic.woff2", "600", "italic");
const useFonts = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => { Promise.allSettled(faces.map((f) => f.loaded)).then(() => continueRender(h)); }, [h]);
};

const XF = 12; // crossfade frames
export const sceneStarts = (p: PellucidProps) => {
  let t = Math.round(p.lead * p.fps); const out: number[] = [];
  for (const s of p.scenes) { out.push(t); t += Math.round(s.dur * p.fps); }
  return { starts: out, total: t + Math.round(0.8 * p.fps) };
};
export const pellucidFrames = (p: PellucidProps) => sceneStarts(p).total;

const Camera: React.FC<{ s: Scene; len: number }> = ({ s, len }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const k = interpolate(f, [0, len], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const [x, y, w] = s.from.map((v, i) => v + (s.to[i] - v) * k);
  const scale = W / w;
  const t = f / fps;
  const cur = [...s.frames].reverse().find((fr) => t >= fr.at) || s.frames[0];
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#F2F3F7" }}>
      {s.frames.map((fr) => (
        <Img key={fr.img} src={staticFile(`pellucid/shots/${fr.img}.jpg`)}
          style={{ position: "absolute", width: SRC_W, height: SRC_H, left: 0, top: 0, transformOrigin: "0 0",
            transform: `scale(${scale}) translate(${-x}px, ${-y}px)`, opacity: fr === cur ? 1 : 0 }} />
      ))}
    </AbsoluteFill>
  );
};

const Chip: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [6, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 44, left: 56, opacity: o, transform: `translateY(${(1 - o) * -10}px)`, display: "flex", alignItems: "center", gap: 12,
      background: "rgba(255,255,255,.92)", border: "1px solid #E4E5EC", borderRadius: 40, padding: "12px 24px 12px 16px",
      boxShadow: "0 12px 32px -12px rgba(40,44,100,.35)", fontFamily: GEIST, fontWeight: 600, fontSize: 26, color: "#0A0E1A" }}>
      <span style={{ width: 30, height: 30, borderRadius: 9, background: "linear-gradient(135deg,#6C5CE7,#4F8DF7)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ width: 10, height: 10, borderRadius: 5, background: "#fff" }} />
      </span>
      {text}
    </div>
  );
};

const Caption: React.FC<{ text: string; len: number; top?: boolean }> = ({ text, len, top }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [4, 14, len - 8, len], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, ...(top ? { top: 112 } : { bottom: 54 }), display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ maxWidth: 1500, textAlign: "center", fontFamily: GEIST, fontWeight: 600, fontSize: 38, lineHeight: 1.3, color: "#fff",
        background: "rgba(10,14,26,.82)", borderRadius: 18, padding: "16px 30px", boxShadow: "0 16px 40px -16px rgba(0,0,0,.5)" }}>{text}</div>
    </div>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const o = (a: number) => interpolate(f, [a, a + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: "radial-gradient(1200px 700px at 30% 20%, #E9E7FB, transparent), radial-gradient(1000px 600px at 80% 90%, #E1F3EA, transparent), #F2F3F7" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: o(0), transform: `translateY(${(1 - o(0)) * 16}px)` }}>
        <span style={{ width: 64, height: 64, borderRadius: 18, background: "linear-gradient(135deg,#6C5CE7,#4F8DF7)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ width: 20, height: 20, borderRadius: 10, background: "#fff" }} />
        </span>
        <span style={{ fontFamily: FRAUNCES, fontWeight: 600, fontSize: 64, color: "#0A0E1A" }}>Pellucid</span>
      </div>
      <div style={{ marginTop: 36, fontFamily: FRAUNCES, fontWeight: 600, fontSize: 104, lineHeight: 1.05, color: "#0A0E1A", textAlign: "center", opacity: o(8), transform: `translateY(${(1 - o(8)) * 20}px)` }}>
        See the process,<br />not the <i style={{ background: "linear-gradient(90deg,#6C5CE7,#4F8DF7)", WebkitBackgroundClip: "text", color: "transparent", paddingRight: 8 }}>paper</i>.
      </div>
      <div style={{ marginTop: 56, display: "flex", gap: 20, opacity: o(20) }}>
        <div style={{ fontFamily: GEIST, fontWeight: 600, fontSize: 34, color: "#fff", background: "linear-gradient(90deg,#6C5CE7,#4F8DF7)", borderRadius: 18, padding: "20px 36px" }}>Try the demo diagram →</div>
        <div style={{ fontFamily: GEIST, fontWeight: 500, fontSize: 34, color: "#0A0E1A", background: "#fff", border: "1px solid #E4E5EC", borderRadius: 18, padding: "20px 36px" }}>pellucid-zeta.vercel.app</div>
      </div>
      <div style={{ marginTop: 30, fontFamily: GEIST, fontSize: 26, color: "#5A6176", opacity: o(28) }}>No API key needed</div>
    </AbsoluteFill>
  );
};

export const PellucidExplainer: React.FC<PellucidProps> = (p) => {
  useFonts();
  const { starts, total } = sceneStarts(p);
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#F2F3F7" }}>
      {p.scenes.map((s, i) => {
        const len = Math.round(s.dur * p.fps) + (i < p.scenes.length - 1 ? XF : Math.round(0.8 * p.fps));
        const from = i === 0 ? 0 : starts[i];
        const shift = i === 0 ? starts[0] : 0;
        return (
          <Sequence key={i} from={from} durationInFrames={len + shift}>
            <SceneView s={s} len={len + shift} fadeIn={i > 0} />
            {s.vo && <Sequence from={shift + 4}><Audio src={staticFile(`pellucid/vo/${s.vo}.wav`)} /></Sequence>}
          </Sequence>
        );
      })}
      {p.music && <Audio src={staticFile(p.music)} volume={(fr) => interpolate(fr, [0, 20, total - 50, total], [0, 0.13, 0.13, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />}
      <AbsoluteFill style={{ pointerEvents: "none", opacity: interpolate(f, [0, 10], [1, 0], { extrapolateRight: "clamp" }), background: "#F2F3F7" }} />
    </AbsoluteFill>
  );
};

const SceneView: React.FC<{ s: Scene; len: number; fadeIn: boolean }> = ({ s, len, fadeIn }) => {
  const f = useCurrentFrame();
  const o = fadeIn ? interpolate(f, [0, XF], [0, 1], { extrapolateRight: "clamp" }) : 1;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      {s.end ? <EndCard /> : <Camera s={s} len={len} />}
      {s.chip && <Chip text={s.chip} />}
      {!s.end && <Caption text={s.caption} len={len - XF} top={s.capTop} />}
    </AbsoluteFill>
  );
};
