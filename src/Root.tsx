import { HrMemeReel, HrMemeReelProps, hrMemeFrames } from "./hr/HrMemeReel";
import { ColdCallReel, COLDCALL_FRAMES } from "./coldcall/ColdCallReel";
import { Composition } from "remotion";
import { ClientSaidWhat, reelFrames, type ReelProps } from "./reel/ClientSaidWhat";
import { DmImage } from "./gifs/DmImage";
import { DmGif, DM_GIF_FRAMES, type DmGifProps } from "./gifs/DmGif";
import { SeatViewReel, type SeatViewReelProps } from "./seatview/SeatViewReel";
import { LeadFinderDemo, type LeadFinderProps } from "./leadfinder/LeadFinderDemo";
import { BuildifyReel, type ReelProps as BuildifyReelProps } from "./buildify/BuildifyReel";
import { BuildifyShort, type ShortProps } from "./buildify/BuildifyShort";
import { BuildifyWalkthrough, type WalkthroughProps } from "./buildify/BuildifyWalkthrough";
import { CharDhamV2, type CharDhamProps } from "./travel/CharDhamV2";
import { TravelReel, type TravelProps } from "./travel/TravelReel";
import { LeadEngineDemo, leadEngineFrames, type LeadEngineProps } from "./leadengine/LeadEngineDemo";
import { ScreenDemo, totalFrames as screenDemoFrames, type ScreenDemoProps } from "./screendemo/ScreenDemo";
import { PellucidExplainer, pellucidFrames, type PellucidProps } from "./pellucid/PellucidExplainer";
import { KineticReel, KINETIC_FRAMES } from "./kinetic/KineticReel";
import { HrReel, hrReelFrames, type HrReelProps } from "./hr/HrReel";

// Defaults only matter in Studio before a props file is picked; renders always pass --props.
const SCREENDEMO_DEFAULTS: ScreenDemoProps = {
  id: "screendemo", fps: 30, src: "", srcW: 1260, srcH: 684,
  win: { w: 1440, h: 860, bar: 44, url: "rekroots.com" }, segs: [{ a: 0, b: 1 }], camera: [{ o: 0, rect: [182, 42, 1075] }],
  clicks: [], spots: [], captions: [], intro: { sec: 1.5, title: "Title", sub: "Sub" }, outro: { sec: 2.2, title: "Title", sub: "Sub", url: "rekroots.com" },
  brand: { name: "Rekroots", logoSrc: "brand/rekroots-mark.svg", accent: "#DC2626", ink: "#1A0B0B", paper: "#F6F1EC" }, musicSrc: null, musicVolume: 0.3,
};

export const RemotionRoot: React.FC = () => (
  <>
  <Composition
    id="ScreenDemo"
    component={ScreenDemo}
    durationInFrames={300}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={SCREENDEMO_DEFAULTS}
    calculateMetadata={({ props }) => ({ durationInFrames: screenDemoFrames(props), fps: props.fps })}
  />
  <Composition id="KineticReel" component={KineticReel} durationInFrames={KINETIC_FRAMES} fps={30} width={1080} height={1920} />
  <Composition
    id="HrReel"
    component={HrReel}
    durationInFrames={300}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{ id: "", fps: 30, dur: 5, hook: "", captions: [], punches: [], stickers: [], music: "Sneaky_Snitch" } as HrReelProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, hrReelFrames(props)), fps: props.fps })}
  />
  <Composition
    id="PellucidExplainer"
    component={PellucidExplainer}
    durationInFrames={300}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{ scenes: [], lead: 0.4, fps: 30 } as PellucidProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, pellucidFrames(props)), fps: props.fps })}
  />
  <Composition
    id="LeadEngineDemo"
    component={LeadEngineDemo}
    durationInFrames={300}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{ fps: 30, pad: 0.5, video: { src: "", w: 1280, h: 720 }, title: { tag: "", title: "", steps: [] }, outro: { title: "", sub: "" }, scenes: [], musicSrc: null, musicVolume: 0 } as LeadEngineProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, leadEngineFrames(props)), fps: props.fps })}
  />
  <Composition
    id="ClientSaidWhat"
    component={ClientSaidWhat}
    durationInFrames={300}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{} as ReelProps}
    calculateMetadata={({ props }) => ({ durationInFrames: props.segs ? reelFrames(props) : 1, fps: props.fps ?? 30 })}
  />
  <Composition
    id="DmGif"
    component={DmGif}
    durationInFrames={DM_GIF_FRAMES}
    fps={30}
    width={540}
    height={540}
    defaultProps={{ bg: ["#111", "#333"], accent: "#FFD60A", ink: "#111", emoji: "📩", bubbles: ["Price?"], line1: "Line one", line2: "Line two", cta: "Check your DMs 📩" } as DmGifProps}
  />
  <Composition
    id="TravelReel"
    component={TravelReel}
    durationInFrames={300}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{} as TravelProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.round((props.duration ?? 10) * 30) })}
  />
  <Composition
    id="CharDhamV2"
    component={CharDhamV2}
    durationInFrames={300}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{} as CharDhamProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.round((props.duration ?? 10) * 30) })}
  />
  <Composition
    id="BuildifyWalkthrough"
    component={BuildifyWalkthrough}
    durationInFrames={300}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{} as WalkthroughProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.round((props.duration ?? 10) * 30) })}
  />
  <Composition
    id="BuildifyShort"
    component={BuildifyShort}
    durationInFrames={300}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{} as ShortProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.round((props.duration ?? 10) * 30) })}
  />
  <Composition
    id="DmImage"
    component={DmImage}
    durationInFrames={1}
    fps={30}
    width={1080}
    height={1080}
    defaultProps={{ bg: ["#111", "#333"], accent: "#FFD60A", ink: "#111", emoji: "📩", bubbles: ["Price?"], line1: "Line one", line2: "Line two", cta: "Check your DMs" } as DmGifProps}
  />
  <Composition
    id="BuildifyReel"
    component={BuildifyReel}
    durationInFrames={300}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{} as BuildifyReelProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.round((props.duration ?? 10) * 30) })}
  />
  <Composition
    id="LeadFinderDemo"
    component={LeadFinderDemo}
    durationInFrames={300}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{} as LeadFinderProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.round((props.duration ?? 10) * 30) })}
  />
  <Composition
    id="SeatViewReel"
    component={SeatViewReel}
    durationInFrames={300}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{} as SeatViewReelProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.round((props.duration ?? 10) * 30) })}
  />
  <Composition id="ColdCallReel" component={ColdCallReel} durationInFrames={COLDCALL_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="HrMemeReel" component={HrMemeReel} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={{ parts: [] } as unknown as HrMemeReelProps} calculateMetadata={({ props }) => ({ durationInFrames: hrMemeFrames(props) })} />
  </>
);
