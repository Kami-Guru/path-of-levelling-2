import { app } from "electron";
import path from "path";
import fs from "fs";
import { Language, ProfileId } from "./zodSchemas/schemas.js";
import { getProfile } from "./profiles/profiles.js";

export function isDev(): boolean {
	return process.env.NODE_ENV === "development";
}

export function getPreloadPath() {
	return path.join(
		app.getAppPath(),
		isDev() ? "." : "..", // Need to escape app.asar in production for any files listed in electron-builder.json
		"/dist-electron/ipc/preload.cjs" // Needs to be cjs so that it is compiled separately and can be accessed after compilation.
	);
}

export function getUIPath() {
	return path.join(app.getAppPath(), "/dist-react/index.html");
}

export function getDesktopIconPath() {
	return path.join(
		app.getAppPath(),
		isDev() ? "assets" : "dist-react",
		process.platform === "win32" ? "icon.ico" : "icon.png"
	);
}

export function getZoneNotesPath(profileId: ProfileId, language: Language = "en"): string {
	// Path to the default Act and Zone notes - <profileId>/referenceData/zoneNotes.json
	return getReferenceDataPath(profileId, "zoneNotes.json", language);
}

export function getZoneReferenceDataPath(profileId: ProfileId, language: Language = "en"): string {
	return getReferenceDataPath(profileId, "zoneReferenceData.json", language);
}

/** Display names for the acts, e.g. { "Act 1": "Ato 1" }. Only exists for translations. */
export function getActNamesPath(profileId: ProfileId, language: Language): string | undefined {
	const localizedPath = path.join(getProfilePath(profileId), "referenceData", language, "actNames.json");
	return fs.existsSync(localizedPath) ? localizedPath : undefined;
}

/** Translations live in <profileId>/referenceData/<language>/<fileName>. Falls back to the
 * English file when there is no translation for that profile/language. */
function getReferenceDataPath(profileId: ProfileId, fileName: string, language: Language): string {
	const defaultPath = path.join(getProfilePath(profileId), "referenceData", fileName);
	if (language === "en") return defaultPath;

	const localizedPath = path.join(getProfilePath(profileId), "referenceData", language, fileName);
	return fs.existsSync(localizedPath) ? localizedPath : defaultPath;
}

export function getZoneLayoutImagesAbsolutePath() {
	return path.join(
		app.getAppPath(),
		isDev() ? "assets/Layout Images" : "dist-react/Layout Images",
		getProfile().Id
	);
}

export function getBuildPath(profileId: ProfileId, buildName: string) {
	return path.join(getProfilePath(profileId), "/builds/", buildName);
}

export function getBuildsRootPath(profileId: ProfileId) {
	return path.join(getProfilePath(profileId), "/builds");
}

export function getProfilePath(profileId: ProfileId) {
	return path.join(app.getAppPath(), isDev() ? "." : "..", "src/main/profiles/", profileId);
}

/** Guesses a few file paths, if none are valid then return default */
export function guessClientTxtPathForProfileId(profileId: ProfileId): string {
	const pathGuesses = getProfile(profileId).logFilePathGuesses;

	var foundPath: string | undefined = undefined;
	for (var pathGuess in pathGuesses) {
		try {
			fs.accessSync(pathGuess, fs.constants.R_OK);

			// If we made it here, .access didn't error so we have a valid path.
			foundPath = pathGuess;
		} catch {
			// fs.access threw so that path is invalid, continue guessing
			continue;
		}

		if (foundPath) break;
	}

	return foundPath ?? getProfile(profileId).defaultClientTxtPath;
}
