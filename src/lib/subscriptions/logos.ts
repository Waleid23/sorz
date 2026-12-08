/**
 * Brand logos for well-known services, from Simple Icons (CC0, bundled with
 * the app, so no outside requests). Logos are trademarks of their owners and
 * are shown only to label the service. Services without one (Simple Icons
 * leaves out brands that asked, e.g. Hulu, Disney+, Xbox, Amazon) keep the
 * letter badge.
 */
import {
  siApplearcade,
  siApplemusic,
  siAppletv,
  siAudible,
  siCrunchyroll,
  siDazn,
  siDeezer,
  siDiscord,
  siDoordash,
  siDropbox,
  siDuolingo,
  siFubo,
  siGoogle,
  siIcloud,
  siInstacart,
  siMax,
  siNba,
  siNetflix,
  siNotion,
  siPandora,
  siParamountplus,
  siPatreon,
  siPlaystation,
  siSoundcloud,
  siSpotify,
  siSteam,
  siTidal,
  siTwitch,
  siUber,
  siUbereats,
  siYoutube,
  siYoutubemusic,
  type SimpleIcon,
} from "simple-icons";

export type Logo = {
  /** The brand's name. */
  title: string;
  /** Brand color, 6 hex digits without "#". */
  hex: string;
  /** SVG path data for a 24×24 view box. */
  path: string;
};

/** Each logo and the names (after `normalize`) people might type for it. */
const NAMES: [SimpleIcon, string[]][] = [
  [siNetflix, ["netflix"]],
  [siYoutube, ["youtube", "youtubepremium", "youtubetv"]],
  [siYoutubemusic, ["youtubemusic"]],
  [siCrunchyroll, ["crunchyroll", "crunchyrollpremium"]],
  [siTwitch, ["twitch", "twitchturbo"]],
  [siSpotify, ["spotify", "spotifypremium"]],
  [siApplemusic, ["applemusic"]],
  [siAppletv, ["appletv", "appletvplus"]],
  [siApplearcade, ["applearcade"]],
  [siIcloud, ["icloud", "icloudplus"]],
  [siDoordash, ["doordash", "dashpass", "doordashdashpass"]],
  [siUber, ["uber", "uberone"]],
  [siUbereats, ["ubereats"]],
  [siInstacart, ["instacart", "instacartplus"]],
  [siPlaystation, ["playstation", "playstationplus", "psplus"]],
  [siSteam, ["steam"]],
  [siGoogle, ["google", "googleone"]],
  [siNba, ["nba", "nbaleaguepass"]],
  [siParamountplus, ["paramount", "paramountplus"]],
  [siMax, ["max", "hbomax"]],
  [siAudible, ["audible"]],
  [siDiscord, ["discord", "discordnitro"]],
  [siDropbox, ["dropbox", "dropboxplus"]],
  [siDuolingo, ["duolingo", "duolingoplus", "superduolingo"]],
  [siNotion, ["notion"]],
  [siPatreon, ["patreon"]],
  [siTidal, ["tidal"]],
  [siDeezer, ["deezer"]],
  [siSoundcloud, ["soundcloud", "soundcloudgo"]],
  [siPandora, ["pandora"]],
  [siDazn, ["dazn"]],
  [siFubo, ["fubo", "fubotv"]],
];

const BY_NAME = new Map<string, Logo>(
  NAMES.flatMap(([icon, names]) =>
    names.map((n) => [
      n,
      { title: icon.title, hex: icon.hex, path: icon.path },
    ]),
  ),
);

/** "iCloud+" → "icloud", "Uber One" → "uberone": lower case, letters and digits only. */
export function normalize(name: string): string {
  return name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/** The logo for a service name, or null if there isn't one. */
export function logoFor(name: string): Logo | null {
  return BY_NAME.get(normalize(name)) ?? null;
}

function luminance(hex: string): number {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * White or black, whichever stands out more on the brand color: white on
 * Netflix red, black on Spotify green.
 */
export function glyphColor(hex: string): "#ffffff" | "#000000" {
  const l = luminance(hex);
  const onWhite = 1.05 / (l + 0.05);
  const onBlack = (l + 0.05) / 0.05;
  return onWhite >= onBlack ? "#ffffff" : "#000000";
}
