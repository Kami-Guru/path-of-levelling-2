import fs from "fs";
import log from "electron-log";
import { getLevelingGuidePath } from "../pathResolver.js";
import { getProfile } from "../profiles/profiles.js";
import { StoreService } from "../services/StoreService.js";
import {
	advanceOnZoneEntered,
	GuidePrefs,
	guideView,
	GuideView,
	pageTarget,
	parseLevelingGuide,
	restorePageIndex,
	stepPage,
} from "../levelingGuide.js";
import { LevelingGuide } from "../zodSchemas/schemas.js";

export type GuideDto = GuideView;

/** Holds the guide progress and persists it; the guide logic lives in levelingGuide.ts */
export class GuideTracker {
	private guide: LevelingGuide | null;
	private pageIndex = 0;
	private prefs: GuidePrefs;

	constructor(private storeService: StoreService) {
		this.guide = GuideTracker.loadGuide();
		const settings = storeService.getGameSetting("levelingGuide");
		this.prefs = { leagueStart: settings.leagueStart, showOptional: settings.showOptional };
		if (this.guide) this.pageIndex = restorePageIndex(this.guide, settings, this.prefs.leagueStart);
	}

	init() {}

	/** Only PoE2 has a guide; a missing or broken file disables the guide panel */
	private static loadGuide(): LevelingGuide | null {
		const guidePath = getLevelingGuidePath(getProfile().Id);
		try {
			const guide = parseLevelingGuide(JSON.parse(fs.readFileSync(guidePath, "utf-8")));
			if (!guide) log.error("Leveling guide failed validation, guide disabled:", guidePath);
			return guide;
		} catch {
			log.info("No leveling guide for this profile:", guidePath);
			return null;
		}
	}

	isAvailable(): boolean {
		return this.guide !== null;
	}

	getGuideView(): GuideDto {
		return guideView(this.guide, this.pageIndex, this.prefs);
	}

	/** Returns true if the guide page changed */
	onZoneEntered(zoneCode: string): boolean {
		if (!this.guide) return false;
		return this.setPage(advanceOnZoneEntered(this.guide, this.pageIndex, zoneCode, this.prefs.leagueStart));
	}

	step(delta: 1 | -1) {
		if (this.guide) this.setPage(stepPage(this.guide, this.pageIndex, delta, this.prefs.leagueStart));
	}

	reset() {
		this.setPage(0);
	}

	savePrefs(prefs: GuidePrefs) {
		this.prefs = prefs;
		this.save();
	}

	private setPage(pageIndex: number): boolean {
		if (pageIndex === this.pageIndex) return false;
		this.pageIndex = pageIndex;
		this.save();
		return true;
	}

	private save() {
		const page = this.guide?.pages[this.pageIndex];
		this.storeService.setGameSetting("levelingGuide", {
			...this.storeService.getGameSetting("levelingGuide"),
			...this.prefs,
			pageIndex: this.pageIndex,
			pageTarget: page ? pageTarget(page, this.prefs.leagueStart) : null,
		});
	}
}
