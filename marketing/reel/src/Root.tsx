import { Composition } from "remotion";
import { REEL_FRAMES, XarajatReel } from "./Reel";
import { ReelR1, ReelR2, ReelR3, ReelR4 } from "./W48";
import { ReelS1, ReelS2, ReelS3, ReelS4 } from "./W49";
import TL from "./w48.json";
import TL9 from "./w49.json";
import { ReelT1, ReelT2, ReelT3, ReelT4, W50_DUR } from "./W50";

export const RemotionRoot = () => (
  <>
    <Composition id="XarajatReel" component={XarajatReel} durationInFrames={REEL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="R1" component={ReelR1} durationInFrames={TL.reels.R1.dur} fps={30} width={1080} height={1920} />
    <Composition id="R2" component={ReelR2} durationInFrames={TL.reels.R2.dur} fps={30} width={1080} height={1920} />
    <Composition id="R3" component={ReelR3} durationInFrames={TL.reels.R3.dur} fps={30} width={1080} height={1920} />
    <Composition id="R4" component={ReelR4} durationInFrames={TL.reels.R4.dur} fps={30} width={1080} height={1920} />
    <Composition id="S1" component={ReelS1} durationInFrames={TL9.reels.S1.dur} fps={30} width={1080} height={1920} />
    <Composition id="S2" component={ReelS2} durationInFrames={TL9.reels.S2.dur} fps={30} width={1080} height={1920} />
    <Composition id="S3" component={ReelS3} durationInFrames={TL9.reels.S3.dur} fps={30} width={1080} height={1920} />
    <Composition id="S4" component={ReelS4} durationInFrames={TL9.reels.S4.dur} fps={30} width={1080} height={1920} />
    <Composition id="T1" component={ReelT1} durationInFrames={W50_DUR} fps={30} width={1080} height={1920} />
    <Composition id="T2" component={ReelT2} durationInFrames={W50_DUR} fps={30} width={1080} height={1920} />
    <Composition id="T3" component={ReelT3} durationInFrames={W50_DUR} fps={30} width={1080} height={1920} />
    <Composition id="T4" component={ReelT4} durationInFrames={W50_DUR} fps={30} width={1080} height={1920} />
  </>
);
