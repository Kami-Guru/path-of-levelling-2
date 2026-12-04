import { BrowserWindow, webContents } from "electron";
import log from "electron-log";
import fs from "fs";
import { objectFactory } from "../objectFactory.js";
import { ipcWebContentsSend } from "../ipc/ipcWrappers.js";

export class LogWatcherService {
	newZoneRegex: RegExp;
	levelUpRegex: RegExp;
	loginScreenRegex: RegExp;
	watchedFilePath: string = "";
	previousFileSize: number;

	constructor() {
		this.newZoneRegex = RegExp('Generating level (.*) area "(.*)" with seed');
		// chat lines dont have " : " after the bracket
		this.levelUpRegex = RegExp("\\] : (\\S+) \\([^)]+\\) is now level (\\d+)$");
		// log opening banner or connect to the login server = login or character select
		this.loginScreenRegex = RegExp("\\*\\*\\*\\*\\* LOG FILE OPENING \\*\\*\\*\\*\\*|\\] Connected to .*\\.login\\.");

		this.previousFileSize = 0;

		log.info("LogWatcherService constructed");
	}

	init() {
		log.info("LogWatcherService initialised");
	}

	// The fs.watchFile is the watcher that gets changes from client.txt
	watchClientTxt(mainWindow: BrowserWindow) {
		this.stopWatching();
		log.info("Trying to subscribe to Client.txt");
		const filePathGuess = objectFactory.getSettingsService().getClientTxtPath();

		try {
			this.previousFileSize = fs.statSync(filePathGuess).size;
		} catch (e: any) {
			// TODO shouldn't I just catch whatever error ENONET is separately?
			// This flag basically displays a warning on the UI telling the user to
			// update their client txt path.
			objectFactory.getStateTracker().logWatcherActive = false;

			if (e.code === "ENOENT") {
				//@ts-ignore
				log.error(
					`Could not subscribe to client txt changes, wrong client path! ${filePathGuess}`
				);
				return;
			}

			log.error(
				`Could not subscribe to client txt changes, unknown error for path: ${filePathGuess}`,
				e
			);
			return;
		}

		objectFactory.getStateTracker().logWatcherActive = true;
		this.watchedFilePath = filePathGuess;
		log.info("Successfully subscribed to Client.txt");

		// new lines only come with the next game event, so check the end of the log for login screen
		const inGameWorld = this.parseBuffer(this.readLogTail(filePathGuess)).atLoginScreen !== true;
		objectFactory.getStateTracker().inGameWorld = inGameWorld;
		ipcWebContentsSend("gameWorldUpdates", mainWindow.webContents, inGameWorld);

		fs.watchFile(this.watchedFilePath, (current, previous) => {
			var data = this.readNewLines(current, previous);

			if (data == null) {
				return;
			}

			var shouldUpdateZoneTracker = false;
			// handle new zone code
			if (data.zoneCode != "") {
				shouldUpdateZoneTracker = objectFactory
					.getZoneTracker()
					.saveZoneFromCode(data.zoneCode);
			}

			var shouldUpdateLevelTracker;
			if (data.monsterLevel > 0 || data.playerLevel > 0) {
				shouldUpdateLevelTracker = true;
				objectFactory
					.getLevelTracker()
					.savePlayerOrMonsterLevel(data.playerLevel, data.monsterLevel);
			}

			var shouldUpdateGemTracker;
			if (data.playerLevel > 0) {
				shouldUpdateGemTracker = true;
				objectFactory.getGemTracker().setGemSetupFromPlayerLevel(data.playerLevel);
			}

			// the guide checks every zone, also towns the zone tracker does not know
			if (data.zoneCode != "" && objectFactory.getGuideTracker().onZoneEntered(data.zoneCode)) {
				ipcWebContentsSend("guideUpdates", mainWindow.webContents, objectFactory.getGuideTracker().getGuideView());
			}

			//send data to the renderer
			if (data.atLoginScreen !== undefined) {
				objectFactory.getStateTracker().inGameWorld = !data.atLoginScreen;
				ipcWebContentsSend("gameWorldUpdates", mainWindow.webContents, !data.atLoginScreen);
			}

			if (shouldUpdateZoneTracker) {
				ipcWebContentsSend(
					"zoneUpdatesFromLog",
					mainWindow.webContents,
					objectFactory.getZoneTracker().getZoneDataDto()
				);
			}

			// We always update the zone layout images, even if the zone wasn't found, the images 
			// should still be cleared in saveZoneFromCode, so here we're just updating the UI
			ipcWebContentsSend(
				"zoneLayoutImageUpdates",
				mainWindow.webContents,
				objectFactory.getZoneTracker().zoneImageFilePaths
			);

			if (shouldUpdateLevelTracker) {
				ipcWebContentsSend(
					"subscribeToLevelUpdates",
					mainWindow.webContents,
					objectFactory.getLevelTracker().getLevelDataDto()
				);
			}

			if (shouldUpdateGemTracker) {
				ipcWebContentsSend(
					"subscribeToGemUpdates",
					mainWindow.webContents,
					objectFactory.getGemTracker().getGemDataDto()
				);
			}
		});
	}

	stopWatching() {
		if (!this.watchedFilePath) return;
		fs.unwatchFile(this.watchedFilePath);
		this.watchedFilePath = "";
	}

	readLogTail(filePath: string): Buffer {
		const buffer = Buffer.alloc(256 * 1024);
		let fd: number | undefined;
		try {
			fd = fs.openSync(filePath, "r");
			const size = fs.fstatSync(fd).size;
			const length = fs.readSync(fd, buffer, 0, Math.min(size, buffer.length), Math.max(0, size - buffer.length));
			return buffer.subarray(0, length);
		} catch {
			return Buffer.alloc(0);
		} finally {
			if (fd !== undefined) fs.closeSync(fd);
		}
	}

	readNewLines(current: fs.Stats, previous: fs.Stats) {
		//mtime is I think last changed time?
		if (current.mtime <= previous.mtime) {
			return;
		}

		// Figure out size of the buffer
		var newFileSize: number = fs.statSync(
			objectFactory.getSettingsService().getClientTxtPath()
		).size;
		var sizeDiff: number = newFileSize - this.previousFileSize;

		//If we get a negative difference, the file was reset, so we read the whole
		// file
		if (sizeDiff < 0) {
			this.previousFileSize = 0;
			sizeDiff = newFileSize;
		}

		var buffer = Buffer.alloc(sizeDiff);

		//read the file and save our place
		var fileDescriptor = fs.openSync(
			objectFactory.getSettingsService().getClientTxtPath(),
			"r"
		);
		fs.readSync(fileDescriptor, buffer, 0, sizeDiff, this.previousFileSize);
		fs.closeSync(fileDescriptor);

		//update the fileSize for the next loop
		this.previousFileSize = newFileSize;

		//read the buffer here
		var data = this.parseBuffer(buffer);

		log.info("New lines had data", data);
		return data;
	}

	parseBuffer(buffer: Buffer) {
		// Set invalid values that we can check against later.
		var playerLevel = 0;
		var monsterLevel = 0;
		var zoneCode = "";
		var atLoginScreen: boolean | undefined = undefined;

		const characterName = objectFactory.getSettingsService().getCharacterName().toLowerCase();

		// the log is only read once a second, so take the last zone/level not the first
		for (const line of buffer.toString().split(/\r?\n/)) {
			var matches = line.match(this.levelUpRegex);
			if (matches && (!characterName || matches[1].toLowerCase() == characterName)) {
				playerLevel = parseInt(matches[2]);
			}

			var matches = line.match(this.newZoneRegex);
			if (matches) {
				monsterLevel = parseInt(matches[1]);
				zoneCode = matches[2];
				atLoginScreen = false;
			} else if (this.loginScreenRegex.test(line)) {
				atLoginScreen = true;
			}
		}

		return { playerLevel, monsterLevel, zoneCode, atLoginScreen };
	}
}
