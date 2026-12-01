// Reels for 24–30 Nov (1080×1920, 30 fps). The Xarajat app's real screens (design 2, dark) inside a phone,
// a one-line hook visible in the first half second, a mark where each tap lands, the key number in large type,
// one ask at the end. Screens: marketing/instagram/reels-48/capture.js → public/w48. Beats: src/w48.json
// (scripts/make_audio_w48.py reads the same file to place the sounds).
import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadUnbounded } from "@remotion/google-fonts/Unbounded";
import { loadFont as loadOnest } from "@remotion/google-fonts/Onest";
import TL from "./w48.json";
import TAPS from "../public/w48/taps.json";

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
          <Img key={sh.src} src={staticFile(`w48/${sh.src}.png`)} style={{ position: "absolute", left: 0, top: -pan * K, width: PH_W, opacity: i === 0 ? 1 : interpolate(f, [sh.at, sh.at + 6], [0, 1], clamp) }} />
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
        <Img src={staticFile("w48/logo.png")} style={{ width: 150, height: 150, borderRadius: 40, boxShadow: "0 24px 60px -16px rgba(36,54,201,.7)" }} />
        <div style={{ fontFamily: DISP, fontWeight: 600, fontSize: 68, lineHeight: 1.12, letterSpacing: "-0.035em", color: TEXT, marginTop: 56 }}>{line}</div>
        <div style={{ marginTop: 56, padding: "24px 52px", borderRadius: 99, background: GRAD, color: "#12152E", fontFamily: SANS, fontWeight: 700, fontSize: 52 }}>@xarajatttbot</div>
        <div style={{ fontFamily: SANS, fontSize: 38, color: MUTED, marginTop: 26 }}>{ask}</div>
        {note ? <div style={{ fontFamily: SANS, fontSize: 32, color: MUTED, marginTop: 44, opacity: 0.85 }}>{note}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

/* ───────── 1. Oy oxirigacha yetadimi? ───────── */
export const ReelR1: React.FC = () => {
  const T = TL.reels.R1;
  const pans: Pans = [[0, 0], [100, 0], [124, 300], [138, 300], [154, 110]];
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Bg />
      <Phone shots={[{ src: "r1-home", at: 0 }, { src: "r1-add", at: 138 }]} pans={pans} />
      <PhoneTap at={T.taps[0]} k="r1-fab" pans={pans} />
      <Line from={0} to={60} text="Maosh oy oxirigacha yetadimi?" size={78} />
      <Line from={64} to={136} text="Xarajat qolgan pulni har kuni hisoblaydi" />
      <Callout at={T.pops[0]} until={126} label="Bugun mumkin" value="449 000 soʻm" />
      <Line from={148} to={T.end} text="Har bir xarajat darrov hisobga kiradi" />
      <Callout at={T.pops[1]} until={T.end - 2} label="Bugungi limitdan qoladi" value="387 000 soʻm" color={GREEN} />
      <End from={T.end} line="Har kuni bitta raqam." />
      <Audio src={staticFile("w48/R1.wav")} />
    </AbsoluteFill>
  );
};

/* ───────── 2. Qarzni unutadigan doʻst ───────── */
const BOT_TOP = 640;
const YES_BTN: Pt = { x: 321, y: BOT_TOP + 622 }; // centre of «✅ Tasdiqlayman» (left of the two buttons under the message)
const BotCard: React.FC<{ from: number; to: number; tap: number }> = ({ from, to, tap }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < from || f > to) return null;
  const s = spring({ frame: f - from, fps, config: { damping: 16, mass: 0.7 } });
  const out = interpolate(f, [to - 8, to], [1, 0], clamp);
  const pressed = f >= tap && f < tap + 8;
  const done = f >= tap + 6;
  const b = (txt: string, on: boolean) => (
    <div style={{ flex: 1, height: 96, borderRadius: 22, display: "flex", alignItems: "center", justifyContent: "center", background: on ? "#3A4384" : "#262E4F", fontFamily: SANS, fontWeight: 600, fontSize: 34, color: TEXT, transform: on && pressed ? "scale(.96)" : "none" }}>{txt}</div>
  );
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: BOT_TOP - 30, padding: 30, borderRadius: 48, background: "#10152F", border: `2px solid ${EDGE}`, boxShadow: "0 40px 120px -30px rgba(0,0,0,.8)", opacity: out, transform: `translateY(${(1 - s) * 80}px)` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22, marginBottom: 22 }}>
        <Img src={staticFile("w48/logo.png")} style={{ width: 84, height: 84, borderRadius: 99 }} />
        <div>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 38, color: TEXT }}>Xarajat</div>
          <div style={{ fontFamily: SANS, fontSize: 30, color: MUTED }}>bot</div>
        </div>
      </div>
      <div style={{ background: "#1C2541", borderRadius: "34px 34px 34px 10px", padding: "34px 38px", fontFamily: SANS, fontSize: 36, lineHeight: 1.42, color: TEXT, border: `2px solid ${EDGE}` }}>
        <div>🤝 <b>Qarz yozuvi</b></div>
        <div style={{ marginTop: 26 }}><b>Sardor</b> sizga <b>500 000 soʻm</b> qarz berganini yozdi.</div>
        <div style={{ marginTop: 26 }}>📅 Sana: 24-noyabr 2026</div>
        <div>⏳ Qaytarish muddati: 10-dekabr 2026</div>
        <div style={{ marginTop: 26 }}>Maʼlumotlar toʻgʻrimi?</div>
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 16 }}>{b("✅ Tasdiqlayman", true)}{b("❌ Rad etaman", false)}</div>
      {done ? (
        <div style={{ position: "absolute", left: "50%", top: -110, transform: "translateX(-50%)", padding: "18px 34px", borderRadius: 24, background: "rgba(255,255,255,.92)", color: "#12152E", fontFamily: SANS, fontWeight: 600, fontSize: 34, whiteSpace: "nowrap" }}>Tasdiqlandi ✅</div>
      ) : null}
    </div>
  );
};
export const ReelR2: React.FC = () => {
  const T = TL.reels.R2;
  const pans: Pans = [[0, 0], [88, 0], [110, 280], [120, 280], [126, 110]];
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Bg />
      <Phone shots={[{ src: "r2-form", at: 0 }, { src: "r2-detail", at: 122 }, { src: "r2-accepted", at: 246 }]} pans={pans} dim={[154, 246]} />
      <PhoneTap at={T.taps[0]} k="r2-save" pans={pans} />
      <PhoneTap at={T.taps[1]} k="r2-share" pans={pans} />
      <BotCard from={158} to={246} tap={T.taps[2]} />
      <TapMark at={T.taps[2]} p={YES_BTN} />
      <Line from={0} to={58} text="Qarzni «unutib» qoʻyadigan doʻstingiz bormi? 😄" size={64} />
      <Line from={60} to={118} text="1. Qarzni yozing" size={70} />
      <Line from={122} to={154} text="2. Tasdiqlash uchun yuboring" size={64} />
      <Line from={158} to={244} text="Ali Telegram'da shuni koʻradi:" size={56} top={300} />
      <Line from={248} to={T.end} text="3. Daftaringizda: tasdiqladi" size={64} />
      <Callout at={T.pops[1]} until={T.end - 2} label="Ali javobi" value="✓ Tasdiqladi" color={GREEN} top={700} />
      <End from={T.end} line="Endi «esimda yoʻq» yoʻq." ask="Oʻsha doʻstingizga yuboring" />
      <Audio src={staticFile("w48/R2.wav")} />
    </AbsoluteFill>
  );
};

/* ───────── 3. Xarajat 5 bosishda ───────── */
const Counter: React.FC<{ taps: number[]; from: number; to: number }> = ({ taps, from, to }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < from || f > to) return null;
  const n = taps.filter((t) => f >= t).length;
  const last = taps[Math.max(0, n - 1)];
  const bump = n ? spring({ frame: f - last, fps, config: { damping: 10, mass: 0.5 } }) : 1;
  const out = interpolate(f, [to - 6, to], [1, 0], clamp);
  const done = n === taps.length;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", opacity: out }}>
      <div style={{ fontFamily: DISP, fontWeight: 700, fontSize: 210, lineHeight: 1, letterSpacing: "-0.05em", background: GRAD, WebkitBackgroundClip: "text", color: "transparent", transform: `scale(${0.85 + bump * 0.15})` }}>{n}</div>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 46, color: done ? GREEN : TEXT, marginTop: 10 }}>{done ? "bosish. Tamom." : "bosish"}</div>
    </div>
  );
};
export const ReelR3: React.FC = () => {
  const T = TL.reels.R3;
  const pans: Pans = [[0, 300], [44, 300], [52, 175], [134, 175], [146, 260], [154, 260], [158, 0], [180, 0], [196, 390]];
  const keys = ["r3-fab", "r3-k3", "r3-k5", "r3-k000", "r3-save"];
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Bg />
      <Phone shots={[{ src: "r1-home-after", at: 0 }, { src: "r3-1-plus", at: 44 }, { src: "r3-2-k3", at: 74 }, { src: "r3-3-k5", at: 99 }, { src: "r3-4-k000", at: 124 }, { src: "r3-5-saved", at: 154 }]} pans={pans} />
      {T.taps.map((t, i) => <PhoneTap key={t} at={t} k={keys[i]} pans={pans} />)}
      <Line from={0} to={38} text="Xarajat yozish: nechta bosish?" size={74} />
      <Counter taps={T.taps} from={38} to={176} />
      <Line from={178} to={T.end} text="Kun oxirida: pul qayerga ketgani tayyor" />
      <End from={T.end} line="Bugundan boshlang." />
      <Audio src={staticFile("w48/R3.wav")} />
    </AbsoluteFill>
  );
};

/* ───────── 4. Kreditni oldinroq yopsam? ───────── */
const Compare: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const o = Math.min(interpolate(f, [from, from + 8], [0, 1], clamp), interpolate(f, [to - 6, to], [1, 0], clamp));
  const g = interpolate(f, [from + 4, from + 22], [0, 1], clamp);
  const rows: [string, number, string, string][] = [
    ["Oylik toʻlovni kamaytirish", 1172392, "1 172 392", ACC],
    ["Muddatni qisqartirish", 2198446, "2 198 446", GREEN],
  ];
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 640, padding: "44px 46px", borderRadius: 44, background: CARD, border: `2px solid ${EDGE}`, opacity: o }}>
      <div style={{ fontFamily: SANS, fontSize: 36, color: MUTED }}>Foizdan tejaladi, soʻm</div>
      {rows.map(([label, v, txt, c]) => (
        <div key={label} style={{ marginTop: 40 }}>
          <div style={{ fontFamily: SANS, fontSize: 36, color: TEXT, fontWeight: 500 }}>{label}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 14 }}>
            <div style={{ height: 46, width: (v / 2198446) * 560 * g, borderRadius: 14, background: c }} />
            <div style={{ fontFamily: DISP, fontWeight: 500, fontSize: 44, letterSpacing: "-0.04em", color: c, whiteSpace: "nowrap" }}>{txt}</div>
          </div>
        </div>
      ))}
    </div>
  );
};
export const ReelR4: React.FC = () => {
  const T = TL.reels.R4;
  const pans: Pans = [[0, 130], [98, 130], [104, 200]];
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Bg />
      <Phone shots={[{ src: "r4-kredit", at: 0 }, { src: "r4-early-payment", at: 100 }, { src: "r4-early-term", at: 192 }]} pans={pans} dim={[270, T.end]} />
      <PhoneTap at={T.taps[0]} k="r4-early" pans={pans} />
      <PhoneTap at={T.taps[1]} k="r4-term" pans={pans} />
      <Line from={0} to={60} text="Kreditga 5 mln oldindan toʻlasam, qancha tejayman?" size={60} />
      <Line from={62} to={102} text="Misol: 30 mln, yillik 24%, 36 oy" size={50} />
      <Line from={104} to={186} text="Oylik toʻlovni kamaytirsam" size={64} />
      <Callout at={T.pops[0]} until={184} label="Foizdan tejaladi" value="1 172 392 soʻm" color={ACC} />
      <Line from={192} to={268} text="Muddatni qisqartirsam" size={64} />
      <Callout at={T.pops[1]} until={266} label="Foizdan tejaladi" value="2 198 446 soʻm" color={GREEN} />
      <Line from={272} to={T.end} text="Deyarli 2 baravar koʻp" size={70} top={300} />
      <Compare from={T.pops[2]} to={T.end} />
      <End from={T.end} line="Kreditingizni qoʻshing, hisoblab beradi." ask="Saqlab qoʻying 🔖" note="Misol hisob. Bankingiz shartlarini tekshiring." />
      <Audio src={staticFile("w48/R4.wav")} />
    </AbsoluteFill>
  );
};
