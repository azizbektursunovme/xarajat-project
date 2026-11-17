import { Composition } from "remotion";
import { REEL_FRAMES, XarajatReel } from "./Reel";

export const RemotionRoot = () => (
  <Composition id="XarajatReel" component={XarajatReel} durationInFrames={REEL_FRAMES} fps={30} width={1080} height={1920} />
);
