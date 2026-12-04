// Have to register all of these types globally so that I can use them in preload.cts
// I tried many things and this was the only way :(

/** Mapping from channel name to return type sent from Main->Renderer */
type channelReturnTypeMapping = {
	// --- SETTINGS --- //
	// Position Settings
	getSettingsOverlayPositionSettings: OverlayPosition;
	saveSettingsOverlayPositionSettings: void;
	getZoneOverlayPositionSettings: OverlayPosition;
	saveZoneOverlayPositionSettings: void;
	getLayoutImagesOverlayPositionSettings: OverlayPosition;
	saveLayoutImagesOverlayPositionSettings: void;
	getLevelOverlayPositionSettings: OverlayPosition;
	saveLevelOverlayPositionSettings: void;
	getGemOverlayPositionSettings: OverlayPosition;
	saveGemOverlayPositionSettings: void;
	getGuideOverlayPositionSettings: OverlayPosition;
	saveGuideOverlayPositionSettings: void;

	getAppVersion: string;
	getFontScalingFactor: number;
	getFontSize: number;
	saveFontSize: number;

	getClientPath: string;
	saveClientPath: boolean;
	getCharacterName: string;
	saveCharacterName: string;
	getIsClientWatcherActive: boolean;

	Hotkeys: HotkeyEvent;

	// Gem Settings
	getGemSettingsState: GemSettingsDto;
	postBuildSelected: GemSettingsDto;
	postAddNewBuild: GemSettingsDto;
	postDeleteBuild: GemSettingsDto;
	saveGemSetupsForBuild: GemSettingsDto;

	// Act Notes Settings
	getActNotesSettingsState: ActNotesSettingsDto;
	saveActNotesForBuild: ActNotesSettingsDto;
	postCopyActNotesFromBuild: ActNotesSettingsDto;
	postResetActNoteForAct: ActNote; // Send back the default Act Note, DON'T reset the whole screen
	postBuildSelectedFromActNotes: ActNotesSettingsDto;
	postAddNewBuildFromActNotes: ActNotesSettingsDto;
	postDeleteBuildFromActNotes: ActNotesSettingsDto;

	// Zone Notes Settings
	getZoneNotesSettingsState: ZoneNotesSettingsDto;
	saveZoneNotesForBuild: ZoneNotesSettingsDto;
	postCopyZoneNotesFromBuild: ZoneNotesSettingsDto;
	postResetZoneNoteForZone: ZoneNote; // Send back the default Zone Note, DON'T reset the whole screen
	postBuildSelectedFromZoneNotes: ZoneNotesSettingsDto;
	postAddNewBuildFromZoneNotes: ZoneNotesSettingsDto;
	postDeleteBuildFromZoneNotes: ZoneNotesSettingsDto;

	// --- TRACKERS --- //
	// Zone Tracker
	zoneUpdatesFromLog: ZoneDataDto;
	getZoneState: ZoneDataDto;
	postActSelected: ZoneDataDto;
	postZoneSelected: ZoneDataDto;

	zoneLayoutImageUpdates: string[];
	getLayoutImagePaths: string[];

	// Login/character select
	gameWorldUpdates: boolean;
	getInGameWorld: boolean;

	// Level Tracker
	subscribeToLevelUpdates: LevelDataDto;
	getLevelState: LevelDataDto;

	// Gem Tracker
	subscribeToGemUpdates: GemDataDto;
	getGemState: GemDataDto;
	postGemLevelSelected: GemDataDto;

	// Leveling Guide
	guideUpdates: GuideDataDto;
	getGuideState: GuideDataDto;
	postGuideStep: GuideDataDto;
	postGuideReset: GuideDataDto;
	saveGuidePrefs: GuideDataDto;
};

/** Mapping from channel name to request type sent from Renderer->Main */
type channelRequestTypeMapping = {
	// --- SETTINGS --- //
	// Position Settings
	saveSettingsOverlayPositionSettings: OverlayPosition;
	saveZoneOverlayPositionSettings: OverlayPosition;
	saveLayoutImagesOverlayPositionSettings: OverlayPosition;
	saveLevelOverlayPositionSettings: OverlayPosition;
	saveGemOverlayPositionSettings: OverlayPosition;
	saveGuideOverlayPositionSettings: OverlayPosition;

	saveFontSize: number;

	saveClientPath: string;
	saveCharacterName: string;

	postBuildSelected: string;
	postAddNewBuild: string;
	postDeleteBuild: string;
	saveGemSetupsForBuild: SaveGemSetupsRequest;

	postBuildSelectedFromActNotes: string;
	saveActNotesForBuild: SaveActNotesRequest;
	postCopyActNotesFromBuild: CopyActNotesFromBuildRequest;
	postResetActNoteForAct: string;
	postAddNewBuildFromActNotes: string;
	postDeleteBuildFromActNotes: string;

	postBuildSelectedFromZoneNotes: string;
	saveZoneNotesForBuild: SaveZoneNotesRequest;
	postCopyZoneNotesFromBuild: CopyZoneNotesFromBuildRequest;
	postResetZoneNoteForZone: string;
	postAddNewBuildFromZoneNotes: string;
	postDeleteBuildFromZoneNotes: string;

	// --- TRACKERS --- //
	// Zone Tracker
	postZoneSelected: ZoneSelectedRequest;
	postActSelected: string;

	// Gem Tracker
	postGemLevelSelected: number;

	// Leveling Guide
	postGuideStep: 1 | -1;
	saveGuidePrefs: GuidePrefsRequest;
};

// --- Settings --- //
type HotkeyEvent = {
	hotkey:
	| "ToggleSettings"
	| "ToggleZoneNotes"
	| "ToggleLayoutImages"
	| "ToggleLevelTracker"
	| "ToggleGemTracker"
	| "ToggleGuide";
	value: boolean;
};

type SaveGemSetupsRequest = {
	buildName: string;
	allGemSetups: GemSetup[];
};

type GemSettingsDto = {
	buildName: string;
	allBuildNames: string[];
	allGemSetupLevels: number[];
	allGemSetups: GemSetup[];
};

type SaveActNotesRequest = {
	buildName: string;
	allActNotes: ActNote[];
};

type CopyActNotesFromBuildRequest = {
	buildName: string;
	buildToCopyName: string;
};

type ActNotesSettingsDto = {
	buildName: string;
	allBuildNames: string[],
	allActNotes: ActNote[];
};

type SaveZoneNotesRequest = {
	buildName: string;
	allZoneNotes: ZoneNote[];
};

type CopyZoneNotesFromBuildRequest = {
	buildName: string;
	buildToCopyName: string;
};

type ZoneNotesSettingsDto = {
	buildName: string;
	allBuildNames: string[],
	allZoneNotes: ZoneNote[];
};

// --- Trackers --- //
type ZoneSelectedRequest = {
	zoneSelected: string;
	actSelected: string;
};

type ZoneDataDto = {
	act: string;
	zone: string;
	zoneCode: string;
	allActs: string[];
	allZonesInAct: string[];
	actNotes: string;
	zoneNotes: string;
};

type LevelDataDto = {
	playerLevel: number;
	monsterLevel: number;
	expMulti: number;
};

type GemDataDto = {
	allGemSetupLevels: number[];
	gemSetupLevel: number;
	gemLinks: string[];
};

type GuideDataDto = import("../levelingGuide.js").GuideView;
type GuidePrefsRequest = import("../levelingGuide.js").GuidePrefs;
