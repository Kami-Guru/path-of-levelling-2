import { BrowserWindow } from 'electron';
import { LogWatcherService } from './LogWatcherService.js';
import { Language, LanguageZodSchema, OverlayPosition, UiSettings } from '../zodSchemas/schemas.js';
import { objectFactory } from '../objectFactory.js';

export class SettingsService {

	constructor() { }

	init() { }
	
	getFontSize(): number {
		return objectFactory.getStoreService().getGlobalSetting('fontSize') 
	}

	saveFontSize(fontSize: number) {
		objectFactory.getStoreService().setGlobalSetting('fontSize', fontSize);
	}

	getLanguage(): Language {
		return objectFactory.getStoreService().getGlobalSetting('language') ?? 'en';
	}

	/** Saves the language if it is a supported one, then returns the language now in use. */
	saveLanguage(language: string): Language {
		const parsed = LanguageZodSchema.safeParse(language);
		if (parsed.success) {
			objectFactory.getStoreService().setGlobalSetting('language', parsed.data);
		}
		return this.getLanguage();
	}

	getClientTxtPath(): string {
		return objectFactory.getStoreService().getGameSetting('clientTxtPath');
	}

	saveClientTxtPath(
		newPath: string,
		mainWindow: BrowserWindow,
		logWatcher: LogWatcherService
	): boolean {
		objectFactory.getStoreService().setGameSetting('clientTxtPath', newPath);

		// Attempt to subscribe to the log watcher again.
		//TODO there is a case here when someone has a valid path, changes it, then their
		//TODO app still works until they log in next time. IDK what to do about that
		if (!objectFactory.getStateTracker().logWatcherActive) {
			logWatcher.watchClientTxt(mainWindow);
		}

		//Return the result
		return objectFactory.getStateTracker().logWatcherActive;
	}

	getBuildName(): string {
		return objectFactory.getStoreService().getGameSetting('buildName');
	}

	saveBuildName(buildName: string) {
		objectFactory.getStoreService().setGameSetting('buildName', buildName);
	}

	getSettingsOverlayPositionSettings(): OverlayPosition {
		return objectFactory.getStoreService().getGameSetting('uiSettings').settingsOverlayPosition;
	}

	saveSettingsOverlayPositionSettings(newSettings: OverlayPosition) {
		objectFactory.getStoreService().setGameSetting('uiSettings.settingsOverlayPosition', newSettings);
	}

	getZoneOverlayPositionSettings(): OverlayPosition {
		return objectFactory.getStoreService().getGameSetting('uiSettings.zoneTrackerPosition');
	}

	saveZoneOverlayPositionSettings(newSettings: OverlayPosition) {
		objectFactory.getStoreService().setGameSetting('uiSettings.zoneTrackerPosition', newSettings);
	}

	getLayoutImagesOverlayPositionSettings(): OverlayPosition {
		return objectFactory.getStoreService().getGameSetting('uiSettings.layoutImagesTrackerPosition');
	}

	saveLayoutImagesOverlayPositionSettings(newSettings: OverlayPosition) {
		objectFactory.getStoreService().setGameSetting('uiSettings.layoutImagesTrackerPosition', newSettings);
	}

	getLevelOverlayPositionSettings(): OverlayPosition {
		return objectFactory.getStoreService().getGameSetting('uiSettings.levelTrackerPosition');
	}

	saveLevelOverlayPositionSettings(newSettings: OverlayPosition) {
		objectFactory.getStoreService().setGameSetting('uiSettings.levelTrackerPosition', newSettings);
	}

	getGemOverlayPositionSettings(): OverlayPosition {
		return objectFactory.getStoreService().getGameSetting('uiSettings.gemTrackerPosition');
	}

	saveGemOverlayPositionSettings(newSettings: OverlayPosition) {
		objectFactory.getStoreService().setGameSetting('uiSettings.gemTrackerPosition', newSettings);
	}
}
