// Reels for 1–7 Dec (1080×1920, 30 fps). The Xarajat app's real screens (design 2, dark) inside a phone,
// a one-line hook visible in the first half second, a mark where each tap lands, the key number in large type,
// one ask at the end. Screens: marketing/instagram/reels-49/capture.js → public/w49. Beats: src/w49.json
// (scripts/make_audio_w49.py reads the same file to place the sounds).
import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadUnbounded } from "@remotion/google-fonts/Unbounded";
import { loadFont as loadOnest } from "@remotion/google-fonts/Onest";
import TL from "./w49.json";
import TAPS from "../public/w49/taps.json";

const { fontFamily: DISP } = loadUnbounded("normal", { weights: ["300", "500", "600", "700"], subsets: ["latin", "latin-ext"] });
const { fontFamily: SANS } = loadOnest("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin", "latin-ext"] });

const W = 1080;
const NIGHT = "#0D1024";
const CARD = "rgba(22,26,51,.94)";
const EDGE = "rgba(255,255,255,.09)";
const TEXT = "#F3F4FB";
const MUTED = "#8B91B5";
const ACC = "#8E9CFF";
const ACC2 = "#C2A8FF";
const GREEN = "#4ADE9A";
const GRAD = `linear-gradient(135deg, ${ACC}, ${ACC2})`;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* phone: the app screen is 390 css px wide; K maps css px to canvas px */
const PH_W = 640;
const PH_VIS = 940;
const PH_TOP = 590;
const PH_LEFT = (W - PH_W) / 2;
const K = PH_W / 390;

type Pans = [number, number][];
const panAt = (pans: Pans, f: number) => interpolate(f, pans.map((p) => p[0]), pans.map((p) => p[1]), clamp);
type Pt = { x: number; y: number };
const TP = TAPS as Record<string, Pt>;

const Bg: React.FC = () => {
  const f = useCurrentFrame();
  const drift = Math.sin(f / 40) * 30;
  return (
    <AbsoluteFill style={{ background: NIGHT }}>
      <AbsoluteFill style={{ background: `radial-gradient(70% 34% at ${50 + drift / 20}% 6%, rgba(120,132,255,.32), transparent 72%)` }} />
      <AbsoluteFill style={{ background: "radial-gradient(60% 30% at 50% 100%, rgba(194,168,255,.12), transparent 70%)" }} />
    </AbsoluteFill>
  );
};

const Phone: React.FC<{ shots: { src: string; at: number }[]; pans: Pans; dim?: [number, number] }> = ({ shots, pans, dim }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f + 4, fps, config: { damping: 17, mass: 0.7 } });
  const y = interpolate(s, [0, 1], [150, 0]);
  const pan = panAt(pans, f);
  const d = dim ? interpolate(f, [dim[0], dim[0] + 8, dim[1] - 8, dim[1]], [0, 0.88, 0.88, 0], clamp) : 0;
  return (
    <div style={{ position: "absolute", left: PH_LEFT - 12, top: PH_TOP - 12 + y, width: PH_W + 24, height: PH_VIS + 24, borderRadius: 80, background: "#20254A", padding: 12, boxShadow: "0 50px 140px -40px rgba(120,132,255,.55), inset 0 0 0 2px rgba(255,255,255,.07)" }}>
      <div style={{ position: "relative", width: PH_W, height: PH_VIS, borderRadius: 68, overflow: "hidden", background: NIGHT }}>
        {shots.map((sh, i) => (
          <Img key={sh.src} src={staticFile(`w49/${sh.src}.png`)} style={{ position: "absolute", left: 0, top: -pan * K, width: PH_W, opacity: i === 0 ? 1 : interpolate(f, [sh.at, sh.at + 6], [0, 1], clamp) }} />
        ))}
        <AbsoluteFill style={{ background: `rgba(9,11,26,${d})` }} />
      </div>
    </div>
  );
};

/** a finger tap: a dot that lands, then a ring that spreads. p is in canvas px. */
const TapMark: React.FC<{ at: number; p: Pt }> = ({ at, p }) => {
  const f = useCurrentFrame();
  if (f < at - 6 || f > at + 18) return null;
  const dot = interpolate(f, [at - 6, at, at + 6], [0, 1, 0], clamp);
  const ring = interpolate(f, [at, at + 18], [0, 1], clamp);
  return (
    <>
      <div style={{ position: "absolute", left: p.x - 34, top: p.y - 34, width: 68, height: 68, borderRadius: 99, background: "rgba(255,255,255,.85)", opacity: dot * 0.9, transform: `scale(${0.6 + dot * 0.4})`, boxShadow: "0 0 30px rgba(255,255,255,.6)" }} />
      <div style={{ position: "absolute", left: p.x - 60, top: p.y - 60, width: 120, height: 120, borderRadius: 99, border: "5px solid rgba(255,255,255,.9)", opacity: 1 - ring, transform: `scale(${0.5 + ring * 1.1})` }} />
    </>
  );
};
/** tap on the phone: app css px → canvas px at that frame's pan */
const PhoneTap: React.FC<{ at: number; k: string; pans: Pans }> = ({ at, k, pans }) => {
  const t = TP[k];
  return <TapMark at={at} p={{ x: PH_LEFT + t.x * K, y: PH_TOP + (t.y - panAt(pans, at)) * K }} />;
};

const Line: React.FC<{ from: number; to: number; text: string; size?: number; top?: number }> = ({ from, to, text, size = 62, top = 270 }) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const inn = interpolate(f, [from, from + 6], [from === 0 ? 0.7 : 0, 1], clamp);
  const out = interpolate(f, [to - 6, to], [1, 0], clamp);
  const y = interpolate(f, [from, from + 7], [from === 0 ? 6 : 22, 0], clamp);
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top, height: 290, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", opacity: Math.min(inn, out), transform: `translateY(${y}px)` }}>
      <div style={{ fontFamily: DISP, fontWeight: 600, fontSize: size, lineHeight: 1.12, letterSpacing: "-0.035em", color: TEXT }}>{text}</div>
    </div>
  );
};

const Callout: React.FC<{ at: number; until: number; label: string; value: string; color?: string; top?: number }> = ({ at, until, label, value, color, top = 1170 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < at || f > until) return null;
  const s = spring({ frame: f - at, fps, config: { damping: 14, mass: 0.6 } });
  const out = interpolate(f, [until - 6, until], [1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: 110, right: 110, top, padding: "30px 40px 34px", borderRadius: 40, background: CARD, border: `2px solid ${EDGE}`, boxShadow: "0 30px 80px -20px rgba(0,0,0,.6)", textAlign: "center", opacity: out, transform: `scale(${0.88 + s * 0.12})` }}>
      <div style={{ fontFamily: SANS, fontSize: 36, color: MUTED, fontWeight: 500 }}>{label}</div>
      <div style={{ fontFamily: DISP, fontWeight: 500, fontSize: 84, letterSpacing: "-0.045em", marginTop: 6, color: color || TEXT, whiteSpace: "nowrap" }}>{value}</div>
    </div>
  );
};

const End: React.FC<{ from: number; line: string; ask?: string; note?: string }> = ({ from, line, ask = "Telegramda oching", note }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < from) return null;
  const o = interpolate(f, [from, from + 10], [0, 1], clamp);
  const s = spring({ frame: f - from - 4, fps, config: { damping: 15, mass: 0.7 } });
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <Bg />
      <div style={{ position: "absolute", left: 80, right: 80, top: 520, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", transform: `translateY(${(1 - s) * 40}px)` }}>
        <Img src={staticFile("w49/logo.png")} style={{ width: 150, height: 150, borderRadius: 40, boxShadow: "0 24px 60px -16px rgba(36,54,201,.7)" }} />
        <div style={{ fontFamily: DISP, fontWeight: 600, fontSize: 68, lineHeight: 1.12, letterSpacing: "-0.035em", color: TEXT, marginTop: 56 }}>{line}</div>
        <div style={{ marginTop: 56, padding: "24px 52px", borderRadius: 99, background: GRAD, color: "#12152E", fontFamily: SANS, fontWeight: 700, fontSize: 52 }}>@xarajatttbot</div>
        <div style={{ fontFamily: SANS, fontSize: 38, color: MUTED, marginTop: 26 }}>{ask}</div>
        {note ? <div style={{ fontFamily: SANS, fontSize: 32, color: MUTED, marginTop: 44, opacity: 0.85 }}>{note}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

/* ───────── S1. Noyabrda pul qaysi kuni ketdi? (kalendar) ───────── */
export const ReelS1: React.FC = () => {
  const T = TL.reels.S1;
  // s1-cal and s1-d10 are at scroll 0; s1-d10-strip is the same screen scrolled 420 css px, so the pan jumps with its fade
  const pans: Pans = [[0, 0], [60, 0], [80, 40], [136, 40], [142, 170]];
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Bg />
      <Phone shots={[{ src: "s1-cal", at: 0 }, { src: "s1-d10", at: T.taps[0] + 2 }, { src: "s1-d10-strip", at: 136 }]} pans={pans} dim={[226, T.end]} />
      <PhoneTap at={T.taps[0]} k="s1-d10" pans={pans} />
      <Line from={0} to={58} text="Noyabrda pul qaysi kuni ketdi?" size={76} />
      <Line from={60} to={112} text="Yorugʻ katak = koʻp xarajat" size={64} />
      <Line from={116} to={222} text="10-noyabr: Makro" size={70} />
      <Callout at={T.pops[0]} until={220} label="Shu kuni chiqim" value="2 212 000 soʻm" top={680} />
      <Line from={228} to={T.end} text="Butun oy bitta ekranda" size={64} />
      <Callout at={T.pops[1]} until={T.end - 2} label="Noyabr jami chiqim" value="9 072 000 soʻm" top={760} />
      <End from={T.end} line="Oyingizni bir qarashda koʻring." ask="Saqlab qoʻying 🔖" note="Raqamlar misol." />
      <Audio src={staticFile("w49/S1.wav")} />
    </AbsoluteFill>
  );
};

/* ───────── S2. Bir oyda yoʻlga qancha ketadi? (filtr) ───────── */
export const ReelS2: React.FC = () => {
  const T = TL.reels.S2;
  const pans: Pans = [[0, 0], [56, 0], [68, 271], [120, 271], [128, 0]];
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Bg />
      <Phone shots={[{ src: "s2-list", at: 0 }, { src: "s2-filter0", at: T.taps[0] + 4 }, { src: "s2-filter", at: T.taps[1] + 2 }, { src: "s2-result", at: T.taps[2] + 4 }]} pans={pans} dim={[226, T.end]} />
      {T.taps.map((t, i) => <PhoneTap key={t} at={t} k={["s2-filters", "s2-cat", "s2-apply"][i]} pans={pans} />)}
      <Line from={0} to={50} text="Bir oyda yoʻlga qancha ketadi?" size={76} />
      <Line from={52} to={120} text="Filtr → Transport" size={70} />
      <Line from={124} to={222} text="Taksi va benzin, noyabr" size={64} />
      <Callout at={T.pops[0]} until={220} label="27 ta yozuv, jami" value="1 188 000 soʻm" top={680} />
      <Line from={228} to={T.end} text="Bitta bosish, bitta raqam" size={66} />
      <End from={T.end} line="Pul qayerga ketayotganini biling." ask="Taksida yashaydigan doʻstingizga yuboring" note="Raqamlar misol." />
      <Audio src={staticFile("w49/S2.wav")} />
    </AbsoluteFill>
  );
};

/* ───────── S3. Qarzni boʻlib-boʻlib qaytarsa? ───────── */
export const ReelS3: React.FC = () => {
  const T = TL.reels.S3;
  const pans: Pans = [[0, 0], [36, 0], [46, 120], [T.taps[0] + 12, 120], [T.taps[0] + 22, 271], [T.taps[1] + 2, 271], [T.taps[1] + 10, 0]];
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Bg />
      <Phone shots={[{ src: "s3-detail", at: 0 }, { src: "s3-pay", at: T.taps[0] + 4 }, { src: "s3-after", at: T.taps[1] + 4 }]} pans={pans} dim={[236, T.end]} />
      <PhoneTap at={T.taps[0]} k="s3-pay" pans={pans} />
      <PhoneTap at={T.taps[1]} k="s3-save" pans={pans} />
      <Line from={0} to={54} text="Qarzni boʻlib-boʻlib qaytarsa, qancha qoldi?" size={64} />
      <Line from={58} to={T.taps[1] + 2} text="Ali 500 000 dan 200 000 qaytardi" size={60} />
      <Line from={T.taps[1] + 6} to={232} text="Qoldiqni daftar oʻzi hisoblaydi" size={60} />
      <Callout at={T.pops[0]} until={230} label="Qoldi" value="300 000 soʻm" color={GREEN} top={680} />
      <Line from={238} to={T.end} text="Har bir qaytgan summa sanasi bilan yoziladi" size={56} />
      <End from={T.end} line="Kim qancha qaytardi, hammasi yozuvli." ask="Qarz bergan doʻstingizga yuboring" note="Ism va raqamlar misol." />
      <Audio src={staticFile("w49/S3.wav")} />
    </AbsoluteFill>
  );
};

/* ───────── S4. Kredit karta: bu oy kamida qancha? ───────── */
export const ReelS4: React.FC = () => {
  const T = TL.reels.S4;
  const pans: Pans = [[0, 0], [40, 0], [54, 150], [T.taps[0] + 12, 150], [T.taps[0] + 22, 230]];
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Bg />
      <Phone shots={[{ src: "s4-card", at: 0 }, { src: "s4-pay", at: T.taps[0] + 4 }]} pans={pans} dim={[226, T.end]} />
      <PhoneTap at={T.taps[0]} k="s4-pay" pans={pans} />
      <Line from={0} to={54} text="Kredit karta: bu oy kamida qancha toʻlayman?" size={64} />
      <Line from={56} to={T.taps[0] - 2} text="Ishlatilgan 4 mln, minimal 10%" size={58} />
      <Callout at={T.pops[0]} until={T.taps[0] - 4} label="15-dekabrgacha kamida" value="400 000 soʻm" top={680} />
      <Line from={T.taps[0] + 2} to={222} text="«Toʻlov qildim»: minimal summa tayyor turadi" size={56} />
      <Line from={228} to={T.end} text="Muddat va summa doim koʻz oldingizda" size={60} />
      <End from={T.end} line="Kredit kartangizni qoʻshing." ask="Saqlab qoʻying 🔖" note="Misol. Foiz va minimal toʻlov bankingiz shartidan." />
      <Audio src={staticFile("w49/S4.wav")} />
    </AbsoluteFill>
  );
};
