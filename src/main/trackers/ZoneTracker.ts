import log from "electron-log";
import fs from "fs";
import path from "path";
import {
	getActNamesPath,
	getZoneLayoutImagesAbsolutePath,
	getZoneNotesPath,
	getZoneReferenceDataPath,
} from "../pathResolver.js";
import { objectFactory } from "../objectFactory.js";
import { StoreService } from "../services/StoreService.js";
import { getProfile } from "../profiles/profiles.js";
import {
	ZoneReference,
	ZoneCodeToZoneReference,
	ActNote,
	ZoneNote,
	DefaultActAndZoneNotes,
	DefaultGemBuild,
	LockNoteOptionZodSchema,
	Language,
} from "../zodSchemas/schemas.js";
import { SettingsService } from "../services/Settings.js";
import { cpuUsage } from "process";
import { error } from "console";
import { StateTracker } from "./StateTracker.js";

export class ZoneTracker {
	actName: string = "Act 1";
	zoneName: string = "The Riverwood";
	zoneCode: string = "G1_1";

	// Used to populate the dropdowns in UI
	allActs: string[] = [""];
	allZonesInAct: string[] = [""];

	// Used to populate zone layout images
	zoneImageFilePaths: string[] = [""];
	zoneReferenceData: ZoneCodeToZoneReference = Object();

	// Language of the built-in notes and zone names. Act names stay as keys ("Act 1"), and
	// actLabels maps them to what the UI shows (e.g. "Ato 1"). Missing labels show the key.
	language: Language = "en";
	actLabels: Record<string, string> = {};

	// Guide
	actNotes: string = "";
	zoneNotes: string = "";

	allActNotes: Array<ActNote> = [];
	allZoneNotes: Array<ZoneNote> = [];

	defaultZoneNotesPath: string = "";
	defaultActAndZoneNotes: DefaultActAndZoneNotes = Object();

	// SettingsService needs to be loaded to call this.loadActNotes
	// StateTracker required for this.saveZoneFromCode
	constructor(storeService: StoreService, stateTracker: StateTracker, settingsService: SettingsService) {
		this.language = storeService.getGlobalSetting("language") ?? "en";

		this.loadZoneReferenceData();

		this.loadDefaultActAndZoneNotes();

		this.loadActNotes();
		this.loadZoneNotes();

		this.saveZoneFromCode(storeService.getGameSetting("lastSessionState.zoneCode"), true);
	}

	init() { }

	loadZoneReferenceData() {
		this.zoneReferenceData = JSON.parse(
			fs.readFileSync(getZoneReferenceDataPath(getProfile().Id, this.language), "utf-8")
		);

		// ...new Set() removes duplicates
		this.allActs = [
			...new Set(
				Object.values(this.zoneReferenceData).map((zoneReference) => zoneReference.act)
			),
		];

		const actNamesPath = getActNamesPath(getProfile().Id, this.language);
		try {
			this.actLabels = actNamesPath ? JSON.parse(fs.readFileSync(actNamesPath, "utf-8")) : {};
		} catch (error) {
			log.info("Could not load act names at path", actNamesPath);
			this.actLabels = {};
		}
	}

	/** Reloads zone names and built-in notes after the language setting changes. The user's
	 * own notes in builds are kept: they are keyed by act name and zone code, not by text. */
	reloadLanguage(language: Language) {
		log.info("Reloading zone data for language", language);
		this.language = language;

		this.loadZoneReferenceData();
		this.loadDefaultActAndZoneNotes();

		// Both of these call saveZoneFromCode(this.zoneCode, true), which refreshes the zone
		// name and the zones in the act from the new reference data.
		this.loadActNotes();
		this.loadZoneNotes();
	}

	getZoneDataDto(): ZoneDataDto {
		return {
			act: this.actName,
			zone: this.zoneName,
			zoneCode: this.zoneCode,
			allActs: this.allActs,
			allZonesInAct: this.allZonesInAct,
			actLabels: this.actLabels,
			actNotes: this.actNotes,
			zoneNotes: this.zoneNotes,
		};
	}

	getActNotesSettingsDto(): ActNotesSettingsDto {
		const dto = {
			buildName: objectFactory.getGemTracker().buildName,
			allBuildNames: objectFactory.getGemTracker().allBuildNames,
			allActNotes: this.allActNotes
		};
		return dto;
	}

	getZoneNotesSettingsDto(): ZoneNotesSettingsDto {
		const dto = {
			buildName: objectFactory.getGemTracker().buildName,
			allBuildNames: objectFactory.getGemTracker().allBuildNames,
			allZoneNotes: this.allZoneNotes
		};
		return dto;
	}

	loadDefaultActAndZoneNotes() {
		this.defaultZoneNotesPath = getZoneNotesPath(getProfile().Id, this.language);
		log.info("Trying to load zone notes at path", this.defaultZoneNotesPath);

		try {
			var buffer = fs.readFileSync(this.defaultZoneNotesPath);
			this.defaultActAndZoneNotes = JSON.parse(buffer.toString());
			log.info("Successfully loaded zone notes");
		} catch (error) {
			log.info("Could not load zone notes");
		}
	}

	/** Reads act notes from the current build and zips them with default notes to give a full set
	 * of act notes in memory.
	 */
	loadActNotes() {
		const currentBuild = objectFactory.getStoreService().getBuild(objectFactory.getSettingsService().getBuildName());
		const userActNotes = currentBuild === undefined ? [] : currentBuild.actNotes;

		// Zip together the default act notes and user's act notes
		this.allActNotes = this.defaultActAndZoneNotes.actNotes.map((actNote) => {
			const userActNote = userActNotes
				.find((userActNotes) => userActNotes.actName === actNote.actName);

			return {
				lockNoteOption: userActNote?.lockNoteOption ?? actNote.lockNoteOption,
				actName: actNote.actName,
				notes: userActNote?.notes ?? actNote.notes,
			};
		});

		// Re-select the current Act and Zone to reload those notes into this.actNote and this.zoneNote
		this.saveZoneFromCode(this.zoneCode, true);
	}

	/** Reads zone notes from the current build and zips them with default notes to give a full set
	 * of zone notes in memory.
	 */
	loadZoneNotes() {
		const currentBuild = objectFactory.getStoreService().getBuild(objectFactory.getSettingsService().getBuildName());
		const userZoneNotes = currentBuild === undefined ? [] : currentBuild.zoneNotes;

		// Zip together the default zone notes and user's zone notes
		this.allZoneNotes = this.defaultActAndZoneNotes.zoneNotes.map((zoneNote) => {
			const userZoneNote = userZoneNotes
				.find((userZoneNotes) => userZoneNotes.zoneCode === zoneNote.zoneCode);

			return {
				lockNoteOption: userZoneNote?.lockNoteOption ?? zoneNote.lockNoteOption,
				zoneCode: zoneNote.zoneCode,
				zoneName: zoneNote.zoneName,
				notes: userZoneNote?.notes ?? zoneNote.notes,
			};
		});

		// Re-select the current Act and Zone to re-load those notes into this.actNote and this.zoneNote
		this.saveZoneFromCode(this.zoneCode, true);
	}

	saveActNotes(buildName: string, newActNotes: Array<ActNote>) {
		// Notes which are different to the default note must be saved with lockedCannotUnlock
		const customActNotesToSave = newActNotes
			.filter(newActNote => newActNote.notes !== this.defaultActAndZoneNotes.actNotes
				.find(defaultActNote => defaultActNote.actName == newActNote.actName)?.notes)
			.map((customActNote) => ({
				...customActNote,
				lockNoteOption: LockNoteOptionZodSchema.enum.lockedCannotUnlock,
			}));

		// Get the rest of the locked notes - these can remain as just 'locked'
		const lockedActNotesToSave = newActNotes
			.filter(newActNote => (newActNote.lockNoteOption === LockNoteOptionZodSchema.enum.locked
				|| newActNote.lockNoteOption === LockNoteOptionZodSchema.enum.lockedCannotUnlock)
				&& !customActNotesToSave.some(customActNote => customActNote.actName === newActNote.actName));

		// Zip the lists together for saving
		const actNotesToSave = [...customActNotesToSave, ...lockedActNotesToSave];

		// Save the new notes to build - create a new build if required
		objectFactory.getStoreService().setBuild(buildName, {
			...(objectFactory.getStoreService().getBuild(buildName)
				?? {
				buildName: buildName,
				gemBuild: DefaultGemBuild.parse({}),
				zoneNotes: [],
			}),
			actNotes: actNotesToSave,
		});

		// Re-load the notes from the build store into memory
		this.loadActNotes();
	}

	CopyActNotesFromBuild(buildName: string, buildToCopyName: string) {
		const buildToCopy = objectFactory.getStoreService().getBuild(buildToCopyName);

		const actNotesToCopy = buildToCopy?.actNotes ?? [];

		this.saveActNotes(buildName, actNotesToCopy);
	}

	saveZoneNotes(buildName: string, newZoneNotes: Array<ZoneNote>) {
		// Notes which are different to the default note must be saved with lockedCannotUnlock
		const customZoneNotesToSave = newZoneNotes
			.filter(newZoneNote => newZoneNote.notes !== this.defaultActAndZoneNotes.zoneNotes
				.find(defaultZoneNote => defaultZoneNote.zoneCode == newZoneNote.zoneCode)?.notes)
			.map((customZoneNote) => ({
				...customZoneNote,
				lockNoteOption: LockNoteOptionZodSchema.enum.lockedCannotUnlock,
			}));

		// Get the rest of the locked or lockedCannotUnlock notes - these can keep their status
		const lockedZoneNotesToSave = newZoneNotes
			.filter(newZoneNote => (newZoneNote.lockNoteOption === LockNoteOptionZodSchema.enum.locked
				|| newZoneNote.lockNoteOption === LockNoteOptionZodSchema.enum.lockedCannotUnlock)
				&& !customZoneNotesToSave.some(customZoneNote => customZoneNote.zoneCode === newZoneNote.zoneCode));

		// Zip the lists together for saving
		const zoneNotesToSave = [...customZoneNotesToSave, ...lockedZoneNotesToSave];

		// Save the new notes to build - create a new build if required
		objectFactory.getStoreService().setBuild(buildName, {
			...(objectFactory.getStoreService().getBuild(buildName)
				?? {
				buildName: buildName,
				gemBuild: DefaultGemBuild.parse({}),
				actNotes: [],
			}),
			zoneNotes: zoneNotesToSave,
		});

		// Re-load the notes from the build store into memory
		this.loadZoneNotes();
	}

	CopyZoneNotesFromBuild(buildName: string, buildToCopyName: string) {
		const buildToCopy = objectFactory.getStoreService().getBuild(buildToCopyName);

		const zoneNotesToCopy = buildToCopy?.zoneNotes ?? [];

		this.saveZoneNotes(buildName, zoneNotesToCopy);
	}

	// Remove the user's act note from the saved custom Act Notes
	resetActNoteForAct(actName: string): ActNote {
		const currentBuildName = objectFactory.getSettingsService().getBuildName();
		const currentBuild = objectFactory.getStoreService().getBuild(currentBuildName);

		// If there is no build selected, idk, we have other problems just send the default note
		if (!currentBuild)
			return this.defaultActAndZoneNotes.actNotes
				.find(defaultActNote => defaultActNote.actName == actName)!;

		objectFactory.getStoreService().setBuild(currentBuildName, {
			...currentBuild,
			actNotes: currentBuild.actNotes.filter(existingActNote => existingActNote.actName !== actName),
		});

		return this.defaultActAndZoneNotes.actNotes
			.find(defaultActNote => defaultActNote.actName == actName)!;
	}

	// Remove the user's zone note from the saved array of custom Zone Notes
	resetZoneNoteForZone(zoneCode: string): ZoneNote {
		const currentBuildName = objectFactory.getSettingsService().getBuildName();
		const currentBuild = objectFactory.getStoreService().getBuild(currentBuildName);
		const defaultZoneNote = this.defaultActAndZoneNotes.zoneNotes
			.find(defaultZoneNote => defaultZoneNote.zoneCode == zoneCode)!;

		// If there is no build selected, idk, we have other problems just send the default note
		if (!currentBuild)
			return defaultZoneNote;

		objectFactory.getStoreService().setBuild(currentBuildName, {
			...currentBuild,
			zoneNotes: currentBuild.zoneNotes.filter(existingZoneNote => existingZoneNote.zoneCode !== zoneCode),
		});

		return defaultZoneNote;
	}

	// This is called when someone selects an act in the dropdown in the UI
	// We basically need to switch to that act, then set everything based on the first zone
	// in that act as a default.
	saveZoneFromActName(actName: string) {
		log.info("Saving zone from act name:", actName);

		// returns the first [key, value] pair for the act, which should give the first zone.
		const zoneCodeToZoneReference = Object.entries(this.zoneReferenceData).find(
			([key, value]) => value.act === actName
		);
		if (zoneCodeToZoneReference == null) {
			return false;
		}

		this.actName = actName;
		this.zoneName = zoneCodeToZoneReference[1].zoneName;
		this.zoneCode = zoneCodeToZoneReference[0];

		this.allZonesInAct = Object.entries(this.zoneReferenceData)
			.filter(([key, value]) => value.act === this.actName)
			.map(([key, value]) => value.zoneName);

		this.setZoneNotes();

		this.setZoneLayoutImagePaths(this.zoneCode);

		objectFactory.getStateTracker().saveSessionState();
	}

	// This is called when someone selects a zone in the dropdown in the UI
	// In this case the act + name is enough to get the exact zone they want.
	saveZoneFromZoneNameAndActName(zoneName: string, actName: string) {
		log.info("Saving zone from act name:", actName, "and zone name:", zoneName);

		// returns the first [key, value] pair for the act, which should give the first zone.
		const zoneCodeToZoneReference = Object.entries(this.zoneReferenceData).find(
			([key, value]) => value.act === actName && value.zoneName === zoneName
		);

		if (zoneCodeToZoneReference == null) {
			log.info("Could not find zone for act name:", actName, "and zone name:", zoneName);
			return false;
		}

		this.actName = actName;
		this.zoneName = zoneCodeToZoneReference[1].zoneName;
		this.zoneCode = zoneCodeToZoneReference[0];

		this.allZonesInAct = Object.entries(this.zoneReferenceData)
			.filter(([key, value]) => value.act === this.actName)
			.map(([key, value]) => value.zoneName);

		this.setZoneNotes();

		this.setZoneLayoutImagePaths(this.zoneCode);

		objectFactory.getStateTracker().saveSessionState();
	}

	// This method takes a zoneCode and uses it to update the current state
	// Returns a boolean representing whether or not there was actually a change in zone
	// !If a zone is not found with that code we just clear the images and do nothing!
	saveZoneFromCode(zoneCode: string, updateOnly: boolean = false): boolean {
		var zoneExists: boolean = this.setZoneFromCode(zoneCode);

		// If we couldn't find a zone with that code (e.g. in Town) then clear the layout images
		// and don't change the zone notes
		if (!zoneExists) {
			log.info("Could not find zone for zone code:", zoneCode);
			log.info("Clearing Zone Images");
			this.zoneImageFilePaths = [];
			return false;
		}

		// If we did find a zone with that code, we need to update the notes and layout images
		this.setZoneNotes();

		this.setZoneLayoutImagePaths(this.zoneCode);

		// There are a few reasons we want to update locally, but not save.
		// Biggest example is when the app is first starting up and loading from file,
		// don't need to immediately write to that file.
		if (!updateOnly) objectFactory.getStateTracker().saveSessionState();

		return true;
	}

	setZoneFromCode(zoneCode: string): boolean {
		const zoneReference: ZoneReference = this.zoneReferenceData[zoneCode];

		if (zoneReference == undefined) {
			return false;
		}

		this.actName = zoneReference.act;
		this.zoneName = zoneReference.zoneName;
		this.zoneCode = zoneCode;

		this.allZonesInAct = Object.entries(this.zoneReferenceData)
			.filter(([key, value]) => value.act === this.actName)
			.map(([key, value]) => value.zoneName);

		return true;
	}

	setZoneNotes() {
		var actNotes = this.allActNotes.find((actNotes) => {
			return actNotes.actName == this.actName;
		});

		if (actNotes == null) {
			return;
		}

		this.actNotes = actNotes.notes;

		var zoneNotes = this.allZoneNotes.find((zoneNote) => {
			return zoneNote.zoneCode == this.zoneCode;
		});

		// This basically gives users the option to not set notes for a zone
		// Dont know why they would but as a side effect missing notes don't cause error popups
		if (zoneNotes == null) {
			return;
		}

		this.zoneNotes = zoneNotes.notes;
	}

	// Returns a boolean representing whether or not zone layout image paths were changed.
	// Stops us from updating images every time this method is called.
	//TODO actually I never use this bool, is it really necessary? there are already
	//TODO safeguards to prevent zone notes from being changed when zone isn't really
	//TODO changed, but am I ok with these being so coupled? I guess it isn't really coupling
	//TODO if it's all the same state on the same class.
	setZoneLayoutImagePaths(zoneCode: string): Boolean {
		log.info("Trying to get zone image paths for zone code", zoneCode);
		const directories = fs.readdirSync(getZoneLayoutImagesAbsolutePath());

		// Note we HAVE to use find since G1_1 also matches G1_15
		const requiredDirectory = directories.find((directory) => {
			return directory.includes(zoneCode);
		});

		// If we couldn't find layout images, clear the file paths (i.e. clear the layout images).
		// This is useful for towns, or for areas that don't have layout images.
		if (requiredDirectory == null) {
			this.zoneImageFilePaths = [];
			return false;
		}

		const fileNames = fs.readdirSync(
			path.join(getZoneLayoutImagesAbsolutePath(), requiredDirectory)
		);

		if (fileNames == null || fileNames.length == 0) {
			this.zoneImageFilePaths = [];
			return false;
		}

		var filePaths = fileNames.map((fileName: string) => {
			//TODO: I have to find a better way to store this ../ stuff, this needs to
			//TODO: send RELATIVE filepaths, and that is FROM LayoutImageComponent.tsx :(
			return path.join("Layout Images", getProfile().Id, requiredDirectory, fileName);
		});

		this.zoneImageFilePaths = filePaths;
		log.info("Found zone image paths", this.zoneImageFilePaths);
		return true;
	}
}
