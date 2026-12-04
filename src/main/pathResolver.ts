import { app } from "electron";
import path from "path";
import fs from "fs";
import { ProfileId } from "./zodSchemas/schemas.js";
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

export function getZoneNotesPath(profileId: ProfileId): string {
	// Path to the default Act and Zone notes - <profileId>/referenceData/zoneNotes.json
	return path.join(getProfilePath(profileId), "referenceData", "zoneNotes.json");
}

/** route.json of poe2-campaign-route, updated by npm run update:route. PoE1 has none. */
export function getLevelingGuidePath(profileId: ProfileId): string {
	return path.join(getProfilePath(profileId), "referenceData", "levelingGuide.json");
}

export function getZoneReferenceDataPath(profileId: ProfileId): string {
	return path.join(getProfilePath(profileId), "referenceData", "zoneReferenceData.json");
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

export function isReadableFile(filePath: string): boolean {
	try {
		fs.accessSync(filePath, fs.constants.R_OK);
		return true;
	} catch {
		return false;
	}
}

// the steam folder is a library itself, libraryfolders.vdf lists the others
function getSteamLibraries(): string[] {
	const steamRoots = process.platform === "win32"
		? ["C:/Program Files (x86)/Steam"]
		: [
			path.join(app.getPath("home"), ".local/share/Steam"),
			path.join(app.getPath("home"), ".var/app/com.valvesoftware.Steam/.local/share/Steam"), // flatpak
		];

	return steamRoots.flatMap((steamRoot) => {
		try {
			const vdf = fs.readFileSync(path.join(steamRoot, "steamapps", "libraryfolders.vdf"), "utf-8");
			// steam escapes backslashes in libraryfolders.vdf
			const libraries = Array.from(vdf.matchAll(/"path"\s+"((?:[^"\\]|\\.)*)"/g), (match) => match[1].replace(/\\\\/g, "\\"));
			return [steamRoot, ...libraries];
		} catch {
			return [steamRoot];
		}
	});
}

export function findClientTxtPathForProfileId(profileId: ProfileId): string | undefined {
	const profile = getProfile(profileId);
	// the game folder in steamapps/common has the same name as the game window
	const libraryGuesses = getSteamLibraries().map((library) =>
		path.join(library, "steamapps", "common", profile.windowName, "logs", "Client.txt"));

	return [...profile.logFilePathGuesses, ...libraryGuesses].find(isReadableFile);
}

/** Guesses a few file paths, if none are valid then return default */
export function guessClientTxtPathForProfileId(profileId: ProfileId): string {
	return findClientTxtPathForProfileId(profileId) ?? getProfile(profileId).defaultClientTxtPath;
}
