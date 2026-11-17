// Xarajat Reel (1080×1920, 30fps): "Cheklar yo‘qoladi. Daftar esa qoladi."
// Paper world: remocn crumple-toss, paper-tear, hatch-shade and paper-plane, plus a Daftar receipt
// card drawn on the same stop-motion clock. Brand: paper #F1ECE1, ink #1C1A16, one accent #2436C9.
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { loadFont as loadNewsreader } from "@remotion/google-fonts/Newsreader";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { CrumpleToss } from "@/components/remocn/crumple-toss";
import { paperTear } from "@/components/remocn/paper-tear";
import { HatchShade } from "@/components/remocn/hatch-shade";
import { PaperPlane } from "@/components/remocn/paper-plane";
import { paperJitter, steppedRamp, steppedSpring } from "@/lib/remocn/stop-motion";
// one source of truth for every beat: scripts/make_audio.py reads the same file to place the sounds
import T from "./timing.json";

const { fontFamily: SERIF } = loadNewsreader("normal", { weights: ["400", "500"], subsets: ["latin", "latin-ext"] });
loadNewsreader("italic", { weights: ["400"], subsets: ["latin", "latin-ext"] });
const { fontFamily: SANS } = loadInter("normal", { weights: ["400", "500", "600"], subsets: ["latin", "latin-ext"] });
const { fontFamily: MONO } = loadMono("normal", { weights: ["400", "700"], subsets: ["latin", "latin-ext"] });

const PAPER = "#F1ECE1";
const PAPER2 = "#FBF8F1";
const INK = "#1C1A16";
const MUTED = "#5F584C";
const RULE = "#DDD5C4";
const ACCENT = "#2436C9";
const EXP = "#B3261E";

export const SCENE_A = T.sceneA;
export const SCENE_B = T.sceneB; // hatch-shade runs at 2.4× speed: drawn and captioned by ~53f
export const SCENE_C = T.sceneC; // plane runs at 1.5× speed: lands at ~123f, then the handle holds
export const TEAR = T.tear;
export const FADE = T.fade;
export const REEL_FRAMES = SCENE_A + SCENE_B + SCENE_C - TEAR - FADE;

/* ───────── old paper receipt (gets crumpled) ───────── */
const RECEIPT_W = 600;
const RECEIPT_H = 760;
const OldReceipt = () => {
  const row = (name: string, amount: string, bold = false) => (
    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: bold ? 700 : 400 }}>
      <span>{name}</span>
      <span>{amount}</span>
    </div>
  );
  return (
    <div
      style={{
        width: RECEIPT_W,
        height: RECEIPT_H,
        background: "#FDFCF7",
        color: "#3A3732",
        fontFamily: MONO,
        fontSize: 34,
        lineHeight: 1.55,
        padding: "56px 52px",
        boxShadow: "0 18px 40px rgba(28,26,22,.16)",
        display: "flex",
        flexDirection: "column",
        gap: 6,
      }}
    >
      <div style={{ textAlign: "center", fontWeight: 700, letterSpacing: 2 }}>DO‘KON №12</div>
      <div style={{ textAlign: "center", fontSize: 26, color: "#8A857B" }}>kassa 2 · chek 0418</div>
      <div style={{ borderTop: "3px dashed #C9C2B3", margin: "18px 0" }} />
      {row("Non", "6 000")}
      {row("Sut", "14 000")}
      {row("Tuxum", "22 000")}
      {row("Choy", "18 000")}
      <div style={{ borderTop: "3px dashed #C9C2B3", margin: "18px 0" }} />
      {row("JAMI", "60 000", true)}
      <div style={{ marginTop: "auto", textAlign: "center", fontSize: 28, color: "#8A857B" }}>Xaridingiz uchun rahmat!</div>
    </div>
  );
};

/* ───────── Daftar card (the app's "Bugungi yozuvlar") ───────── */
const Edge = ({ flip }: { flip?: boolean }) => (
  <div
    style={{
      height: 18,
      backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns='http://www.w3.org/2000/svg' width='36' height='18'><polygon points='0,18 18,0 36,18' fill='${PAPER2}'/></svg>`,
      )}")`,
      backgroundSize: "36px 18px",
      backgroundRepeat: "repeat-x",
      transform: flip ? "scaleY(-1)" : undefined,
    }}
  />
);

const ROWS = [
  { t: "Oziq-ovqat", s: "Naqd, 09:10", a: "−60 000", at: T.rows[0] },
  { t: "Taksi", s: "Humo, 08:20", a: "−18 000", at: T.rows[1] },
  { t: "Tushlik", s: "Humo, 13:05", a: "−45 000", at: T.rows[2] },
  { t: "Kofe", s: "Naqd, 16:40", a: "−22 000", at: T.rows[3] },
];
const TOTAL_AT = T.total;

const DaftarCard = ({ frame, fps }: { frame: number; fps: number }) => {
  const show = steppedRamp(frame, 56, 68);
  const j = paperJitter(frame, "card", { amp: 1.2, rotAmp: 0.2 });
  return (
    <div style={{ width: 860, opacity: show, transform: `translate(${j.x}px, ${j.y}px) rotate(${-1.2 + j.rot}deg)`, filter: "drop-shadow(0 26px 40px rgba(28,26,22,.14))" }}>
      <Edge />
      <div style={{ background: PAPER2, padding: "34px 64px 30px" }}>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 60, textAlign: "center", color: INK }}>Bugungi yozuvlar</div>
        <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 3, textAlign: "center", color: MUTED, margin: "8px 0 18px" }}>DAFTAR · XARAJAT</div>
        {ROWS.map((r) => {
          const p = steppedSpring({ frame, fps, delay: r.at, config: { damping: 14, stiffness: 160 } });
          return (
            <div
              key={r.t}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "22px 0",
                borderBottom: `3px dashed ${RULE}`,
                opacity: p,
                transform: `translateY(${(1 - p) * 26}px)`,
              }}
            >
              <div>
                <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 44, color: INK }}>{r.t}</div>
                <div style={{ fontFamily: SANS, fontSize: 30, color: MUTED, marginTop: 4 }}>{r.s}</div>
              </div>
              <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 48, color: EXP, fontVariantNumeric: "tabular-nums" }}>{r.a}</div>
            </div>
          );
        })}
        {(() => {
          const p = steppedSpring({ frame, fps, delay: TOTAL_AT, config: { damping: 12, stiffness: 140 } });
          return (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "26px 0 6px", borderTop: `4px solid ${INK}`, marginTop: 2, opacity: p, transform: `scale(${0.94 + 0.06 * p})` }}>
              <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 44, color: INK }}>Bugun jami</div>
              <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 54, color: INK, fontVariantNumeric: "tabular-nums" }}>−145 000</div>
            </div>
          );
        })()}
      </div>
      <Edge flip />
    </div>
  );
};

/* ───────── headline that swaps from the problem to the answer ───────── */
const Headline = ({ frame, fps }: { frame: number; fps: number }) => {
  const swap = T.swap;
  const outP = steppedRamp(frame, swap - 6, swap);
  const inP = steppedSpring({ frame, fps, delay: swap, config: { damping: 15, stiffness: 150 } });
  const style: React.CSSProperties = { position: "absolute", left: 0, right: 0, fontFamily: SERIF, fontSize: 120, lineHeight: 1.0, letterSpacing: "-0.02em", color: INK };
  return (
    <div style={{ position: "absolute", top: 280, left: 90, right: 90, height: 250 }}>
      <div style={{ ...style, opacity: 1 - outP, transform: `translateY(${-outP * 30}px)` }}>
        Cheklar
        <br />
        <i>yo‘qoladi.</i>
      </div>
      <div style={{ ...style, opacity: frame < swap ? 0 : inP, transform: `translateY(${(1 - inP) * 34}px)` }}>
        Daftar esa
        <br />
        <i style={{ color: ACCENT }}>qoladi.</i>
      </div>
    </div>
  );
};

const SceneA = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Headline frame={frame} fps={fps} />
      <AbsoluteFill style={{ top: 540, height: 900, alignItems: "center", justifyContent: "flex-start" }}>
        <div style={{ position: "relative", width: 860, height: 900, display: "flex", justifyContent: "center", transform: "scale(0.74)", transformOrigin: "50% 0%" }}>
          <div style={{ position: "absolute", top: 20 }}>
            <DaftarCard frame={frame} fps={fps} />
          </div>
          <div style={{ position: "absolute", top: 40, transform: "rotate(-3deg)" }}>
            <CrumpleToss width={RECEIPT_W} height={RECEIPT_H} at={T.crumpleAt} direction={-55} distance={1300}>
              <OldReceipt />
            </CrumpleToss>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ───────── B: what it costs ───────── */
const SceneB = () => (
  <AbsoluteFill style={{ background: PAPER, transform: "translateY(-170px)" }}>
    <HatchShade
      value="0"
      caption="so‘m — asosiy funksiyalar tekin"
      accent={ACCENT}
      ink={INK}
      background={PAPER}
      fontFamily={SERIF}
      theme="light"
      scale={0.62}
      grain={false}
      speed={T.hatchSpeed}
    />
  </AbsoluteFill>
);

/* ───────── C: Telegram end sting ───────── */
// paper-plane is laid out for 16:9: play it in a 1080×608 band (enlarged 1.2×) in the upper middle of
// the 9:16 frame, then put the handle underneath in a size a phone can read.
const BAND = { width: 1080, height: 608 };
const BAND_TOP = 380;
const CTA_AT = T.ctaAt; // just after the plane lands (184f / speed)
const SceneC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = steppedSpring({ frame, fps, delay: CTA_AT, config: { damping: 13, stiffness: 150 } });
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <div style={{ position: "absolute", left: 0, top: BAND_TOP, width: BAND.width, height: BAND.height, transform: "scale(1.2)", transformOrigin: "50% 50%" }}>
        <PaperPlane
          frameSize={BAND}
          steps={["Yozing", "Ko‘ring", "Tejang"]}
          logo={<span style={{ fontFamily: SERIF, fontWeight: 500, color: INK }}>Xarajat</span>}
          url=""
          accent={ACCENT}
          ink={INK}
          background="transparent"
          fontFamily={SERIF}
          theme="light"
          grain={false}
          speed={T.planeSpeed}
        />
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, top: 950, display: "flex", flexDirection: "column", alignItems: "center", gap: 26, opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>
        <div style={{ fontFamily: SANS, fontSize: 46, color: MUTED }}>Telegramda oching</div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 64, color: PAPER2, background: ACCENT, padding: "26px 44px", borderRadius: 999 }}>@xarajatttbot</div>
      </div>
    </AbsoluteFill>
  );
};

export const XarajatReel = () => (
  <AbsoluteFill style={{ background: PAPER }}>
    {/* original music + paper sounds, generated by scripts/make_audio.py from timing.json */}
    <Audio src={staticFile("sound/reel.wav")} />
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={SCENE_A}>
        <SceneA />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        timing={linearTiming({ durationInFrames: TEAR })}
        presentation={paperTear({ seed: 3, roughness: 0.6, edgeColor: PAPER2, impact: 0.8 })}
      />
      <TransitionSeries.Sequence durationInFrames={SCENE_B}>
        <SceneB />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition timing={linearTiming({ durationInFrames: FADE })} presentation={fade()} />
      <TransitionSeries.Sequence durationInFrames={SCENE_C}>
        <SceneC />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </AbsoluteFill>
);
