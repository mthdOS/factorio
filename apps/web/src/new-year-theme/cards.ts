import { msg } from "gt-react";

import type { ThemeCardPicture } from "../components/settings/theme/preview-circles";
import duskDarkUrl from "./card-art/dusk-dark.webp?url&no-inline";
import duskLightUrl from "./card-art/dusk-light.webp?url&no-inline";
import nightTrainDarkUrl from "./card-art/night-train-dark.webp?url&no-inline";
import nightTrainLightUrl from "./card-art/night-train-light.webp?url&no-inline";
import type { NewYearScene } from "./index";

/**
 * The New Year looks for the themes list. Their pictures are small crops of the scenes, fetched
 * when a card shows, so the list needs nothing from `scene/`.
 */
export const NEW_YEAR_THEME_CARDS = [
  {
    scene: "dusk",
    label: msg({ context: "New Year theme" })`Dusk`,
    previews: [
      { mode: "light", picture: duskLightUrl },
      { mode: "dark", picture: duskDarkUrl },
    ],
  },
  {
    scene: "night-train",
    label: msg({ context: "New Year theme" })`Night Train`,
    previews: [
      { mode: "light", picture: nightTrainLightUrl },
      { mode: "dark", picture: nightTrainDarkUrl },
    ],
  },
] as const satisfies ReadonlyArray<{
  readonly scene: NewYearScene;
  readonly label: unknown;
  readonly previews: ReadonlyArray<ThemeCardPicture>;
}>;
