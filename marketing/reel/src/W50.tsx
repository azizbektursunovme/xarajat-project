// Reels for 8–14 Dec (1080×1920, 30 fps, 11 s): a metaphor clip from Google Flow (public/w50/v*.mp4) with a big
// headline in the first half second (convertboostai-style: condensed capitals + gold word on dark clips, bold sans +
// indigo italic word on white), then the Xarajat app's real screen with the one number that answers it, then the ask.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadOswald } from "@remotion/google-fonts/Oswald";
import { loadFont as loadOnest } from "@remotion/google-fonts/Onest";
import { loadFont as loadUnbounded } from "@remotion/google-fonts/Unbounded";

const { fontFamily: COND } = loadOswald("normal", { weights: ["600", "700"], subsets: ["latin", "latin-ext"] });
const { fontFamily: SANS } = loadOnest("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin", "latin-ext"] });
const { fontFamily: DISP } = loadUnbounded("normal", { weights: ["500", "600"], subsets: ["latin", "latin-ext"] });

export const W50_DUR = 330;
const CLIP_END = 180; // the clip holds the screen for 6 s
const APP_END = 288; // app answer 6 – 9.6 s, then the ask
const W = 1080;
const GOLD = "#FFC24B";
const INDIGO = "#4F5BD5";
const NIGHT = "#0B0E1F";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type Head = { dark: true; lines: { t: string; gold?: boolean }[]; sub: string } | { dark: false; l1: React.ReactNode; l2: React.ReactNode; sub: string };
type Spec = { clip: string; still: string; head: Head; label: string; screen: string; pan: number; callLabel: string; callValue: string; callColor?: string; end: string; ask: string };

const Clip: React.FC<{ s: Spec }> = ({ s }) => {
  const f = useCurrentFrame();
  const fade = interpolate(f, [CLIP_END - 6, CLIP_END + 10], [1, 0], clamp);
  const vol = interpolate(f, [0, 8, 200, 240], [0, 1, 0.55, 0], clamp);
  const zoom = interpolate(f, [0, CLIP_END], [1.0, 1.06], clamp);
  return (
    <AbsoluteFill style={{ background: s.head.dark ? NIGHT : "#fff" }}>
      {/* behind the app part: the same picture, soft and dark */}
      <AbsoluteFill style={{ opacity: 1 - fade }}>
        <Img src={staticFile(`w50/${s.still}`)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(28px) brightness(.38) saturate(1.1)", transform: "scale(1.15)" }} />
      </AbsoluteFill>
      {f < 240 ? (
        <AbsoluteFill style={{ opacity: fade }}>
          <OffthreadVideo src={staticFile(`w50/${s.clip}`)} volume={() => vol} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})` }} />
          {s.head.dark ? <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(4,6,14,.72), rgba(4,6,14,.15) 42%, rgba(4,6,14,0) 60%)" }} /> : null}
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

const Headline: React.FC<{ h: Head }> = ({ h }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(f, [CLIP_END - 8, CLIP_END], [1, 0], clamp);
  const pop = (i: number) => {
    const s = spring({ frame: f + 3 - i * 5, fps, config: { damping: 16, mass: 0.6 } });
    return { opacity: interpolate(f, [i * 5 - 3, i * 5 + 3], [i === 0 ? 0.85 : 0, 1], clamp), transform: `translateY(${(1 - s) * 34}px)` };
  };
  const subO = interpolate(f, [20, 28], [0, 1], clamp);
  if (h.dark) {
    return (
      <div style={{ position: "absolute", left: 86, right: 70, top: 300, opacity: out }}>
        {h.lines.map((l, i) => (
          <div key={i} style={{ fontFamily: COND, fontWeight: 700, fontSize: Math.max(...h.lines.map((x) => x.t.length)) > 12 ? 128 : 142, lineHeight: 1.0, whiteSpace: "nowrap", textTransform: "uppercase", color: l.gold ? GOLD : "#fff", textShadow: "0 6px 40px rgba(0,0,0,.45)", ...pop(i) }}>{l.t}</div>
        ))}
        <div style={{ width: 84, height: 6, borderRadius: 4, background: GOLD, marginTop: 40, opacity: subO }} />
        <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 46, lineHeight: 1.3, color: "rgba(255,255,255,.9)", marginTop: 28, opacity: subO, maxWidth: 860, textShadow: "0 4px 24px rgba(0,0,0,.5)" }}>{h.sub}</div>
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 290, textAlign: "center", opacity: out }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 112, lineHeight: 1.04, letterSpacing: "-0.035em", color: "#14172B", ...pop(0) }}>{h.l1}</div>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 112, lineHeight: 1.04, letterSpacing: "-0.035em", color: "#14172B", ...pop(1) }}>{h.l2}</div>
      <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 44, lineHeight: 1.3, color: "#5C6285", marginTop: 30, opacity: subO }}>{h.sub}</div>
    </div>
  );
};

/* phone with the app's real screen (390 css px wide screenshots at 3×) */
const PH_W = 620;
const PH_VIS = 900;
const PH_TOP = 470;
const K = PH_W / 390;
const App: React.FC<{ s: Spec }> = ({ s }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < CLIP_END - 4 || f > APP_END + 6) return null;
  const inn = spring({ frame: f - CLIP_END + 4, fps, config: { damping: 17, mass: 0.7 } });
  const out = interpolate(f, [APP_END - 6, APP_END + 6], [1, 0], clamp);
  const call = spring({ frame: f - CLIP_END - 26, fps, config: { damping: 14, mass: 0.6 } });
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <div style={{ position: "absolute", left: 70, right: 70, top: 250, textAlign: "center", fontFamily: SANS, fontWeight: 600, fontSize: 52, lineHeight: 1.2, color: "#fff", opacity: inn }}>{s.label}</div>
      <div style={{ position: "absolute", left: (W - PH_W) / 2 - 12, top: PH_TOP - 12 + (1 - inn) * 160, width: PH_W + 24, height: PH_VIS + 24, borderRadius: 78, background: "#20254A", padding: 12, boxShadow: "0 50px 140px -40px rgba(120,132,255,.55), inset 0 0 0 2px rgba(255,255,255,.07)" }}>
        <div style={{ position: "relative", width: PH_W, height: PH_VIS, borderRadius: 66, overflow: "hidden", background: NIGHT }}>
          <Img src={staticFile(s.screen)} style={{ position: "absolute", left: 0, top: -s.pan * K, width: PH_W }} />
        </div>
      </div>
      {f > CLIP_END + 24 ? (
        <div style={{ position: "absolute", left: 100, right: 100, top: 1130, padding: "30px 40px 34px", borderRadius: 40, background: "rgba(22,26,51,.95)", border: "2px solid rgba(255,255,255,.09)", boxShadow: "0 30px 80px -20px rgba(0,0,0,.6)", textAlign: "center", transform: `scale(${0.88 + call * 0.12})`, opacity: Math.min(1, call * 1.4) }}>
          <div style={{ fontFamily: SANS, fontSize: 36, color: "#A9AECF", fontWeight: 500, lineHeight: 1.3 }}>{s.callLabel}</div>
          <div style={{ fontFamily: DISP, fontWeight: 500, fontSize: 84, letterSpacing: "-0.045em", marginTop: 8, color: s.callColor || "#F3F4FB", whiteSpace: "nowrap" }}>{s.callValue}</div>
          <div style={{ fontFamily: SANS, fontSize: 28, color: "#7D83A8", marginTop: 10 }}>Raqamlar misol</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const End: React.FC<{ s: Spec }> = ({ s }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < APP_END) return null;
  const o = interpolate(f, [APP_END, APP_END + 10], [0, 1], clamp);
  const sp = spring({ frame: f - APP_END - 2, fps, config: { damping: 15, mass: 0.7 } });
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: "absolute", left: 80, right: 80, top: 560, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", transform: `translateY(${(1 - sp) * 40}px)` }}>
        <Img src={staticFile("w49/logo.png")} style={{ width: 150, height: 150, borderRadius: 40, boxShadow: "0 24px 60px -16px rgba(36,54,201,.7)" }} />
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 72, lineHeight: 1.1, letterSpacing: "-0.03em", color: "#fff", marginTop: 54 }}>{s.end}</div>
        <div style={{ marginTop: 52, padding: "24px 52px", borderRadius: 99, background: "linear-gradient(135deg,#8E9CFF,#C2A8FF)", color: "#12152E", fontFamily: SANS, fontWeight: 700, fontSize: 52 }}>@xarajatttbot</div>
        <div style={{ fontFamily: SANS, fontSize: 40, color: "#C7CBE6", marginTop: 28 }}>{s.ask}</div>
      </div>
    </AbsoluteFill>
  );
};

const Reel: React.FC<{ s: Spec }> = ({ s }) => (
  <AbsoluteFill style={{ fontFamily: SANS, background: NIGHT }}>
    <Clip s={s} />
    <Headline h={s.head} />
    <App s={s} />
    <End s={s} />
  </AbsoluteFill>
);

const em = (t: string) => <em style={{ color: INDIGO, fontStyle: "italic" }}>{t}</em>;

export const SPECS: Record<string, Spec> = {
  T1: {
    clip: "v8-bak.mp4", still: "r8-bak-still.jpg",
    head: { dark: true, lines: [{ t: "Oyning 20-si." }, { t: "Bak bo‘sh.", gold: true }], sub: "Maosh bor edi. Qayerga ketdi?" },
    label: "Xarajat har kuni bitta raqamni aytadi", screen: "w48/r1-home.png", pan: 0,
    callLabel: "Bugun yana sarflash mumkin", callValue: "449 000 so‘m",
    end: "Oy oxirigacha yeting.", ask: "Saqlab qo‘ying 🔖",
  },
  T2: {
    clip: "v10-aysberg.mp4", still: "r10-aysberg-still.jpg",
    head: { dark: true, lines: [{ t: "Kredit —" }, { t: "aysberg.", gold: true }], sub: "Ko‘ringani — oylik to‘lov. Suv ostida — foiz." },
    label: "30 mln, yillik 24%, 36 oy", screen: "w49/p1-scheme.png", pan: 40,
    callLabel: "Har oy 1 176 986. Ostida — jami foiz", callValue: "12 371 469", callColor: GOLD,
    end: "Kredit olishdan oldin hisoblang.", ask: "Kredit olayotgan do‘stingizga yuboring",
  },
  T3: {
    clip: "v12-jomrak.mp4", still: "r12-jomrak-still.jpg",
    head: { dark: false, l1: <>Jo‘mrak tomadi.</>, l2: <>{em("Obuna")} ham.</>, sub: "Internet, aloqa, zal, kino: har oy oz-ozdan." },
    label: "Xarajat'da takroriy to‘lovlar", screen: "w50/recur.png", pan: 100,
    callLabel: "4 ta to‘lov, oyiga 494 000. Yiliga —", callValue: "5 928 000 so‘m",
    end: "Tomchini ko‘ring.", ask: "Saqlab qo‘ying 🔖",
  },
  T4: {
    clip: "v14-qoqiot.mp4", still: "r14-qoqiot-still.jpg",
    head: { dark: true, lines: [{ t: "Og‘zaki va’da" }, { t: "shamolga" }, { t: "uchadi.", gold: true }], sub: "«Ertaga qaytaraman» — qachon edi?" },
    label: "Qarzni yozing va tasdiqqa yuboring", screen: "w48/r2-accepted.png", pan: 150,
    callLabel: "Do‘stingiz botda «Ha» ni bosdi", callValue: "✓ Tasdiqladi", callColor: "#4ADE9A",
    end: "Va’da yozilsin.", ask: "Qarz bergan do‘stingizga yuboring",
  },
};

export const ReelT1: React.FC = () => <Reel s={SPECS.T1} />;
export const ReelT2: React.FC = () => <Reel s={SPECS.T2} />;
export const ReelT3: React.FC = () => <Reel s={SPECS.T3} />;
export const ReelT4: React.FC = () => <Reel s={SPECS.T4} />;
