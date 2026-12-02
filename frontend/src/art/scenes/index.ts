import type { ComponentType } from "react";
import { CafeScene } from "./CafeScene";
import { DerbScene } from "./DerbScene";
import { DyersScene } from "./DyersScene";
import { MapScene } from "./MapScene";
import { RevealScene } from "./RevealScene";
import { ShopScene } from "./ShopScene";
import { TitleScene } from "./TitleScene";

/**
 * Scene id -> background art (16:9, drawn for a 1600x900 box). To use a painted PNG instead, replace an entry with
 * () => <img className="scene-art" src="/scenes/shop.png" alt="..." /> (see docs/ART.md).
 */
export const SCENES: Record<string, ComponentType> = {
  title: TitleScene,
  map: MapScene,
  shop: ShopScene,
  cafe: CafeScene,
  derb: DerbScene,
  dyers: DyersScene,
  reveal: RevealScene,
};
