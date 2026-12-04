import { useEffect, useState } from "react";
import { Rnd } from "react-rnd";
import type { OverlayPosition } from "../../main/zodSchemas/schemas";
import { useConfirm } from "./Settings/unsavedChanges";

type GuideStep = GuideDataDto["steps"][number];
type GuideSegment = GuideStep["segments"][number];

// The guide marks steps with icon names; PoL2 shows short text badges instead (no GGG assets).
const ICON_BADGES: Record<string, { label: string; title: string }> = {
	waypoint: { label: "WP", title: "Waypoint" },
	checkpoint: { label: "CP", title: "Checkpoint" },
	portal: { label: "TP", title: "Portal" },
	town: { label: "Town", title: "Town" },
	reward: { label: "★", title: "Permanent reward" },
	skill: { label: "Skill", title: "Skill gem" },
	support: { label: "Sup", title: "Support gem" },
	spirit: { label: "Spirit", title: "Spirit gem" },
	rune: { label: "Rune", title: "Rune" },
	ring: { label: "Ring", title: "Ring" },
	amulet: { label: "Amu", title: "Amulet" },
	flask: { label: "Flask", title: "Flask" },
	charm: { label: "Charm", title: "Charm" },
	jewel: { label: "Jewel", title: "Jewel" },
	exalted: { label: "Exa", title: "Exalted Orb" },
	regal: { label: "Regal", title: "Regal Orb" },
	alchemy: { label: "Alch", title: "Orb of Alchemy" },
	artificer: { label: "Art", title: "Artificer's Orb" },
	jeweller: { label: "Jwl", title: "Jeweller's Orb" },
	gemcutter: { label: "GCP", title: "Gemcutter's Prism" },
};

const MARKED_TEXT: Record<string, string> = { npc: "GuideNpc", reward: "GuideReward" };

function Segment({ segment, after }: { segment: GuideSegment; after?: GuideSegment }) {
	switch (segment.kind) {
		case "text": {
			const marked = after?.kind === "icon" ? MARKED_TEXT[after.icon] : undefined;
			return marked ? <span className={marked}>{segment.text}</span> : segment.text;
		}
		case "icon": {
			if (segment.icon === "npc") return null;
			const badge = ICON_BADGES[segment.icon] ?? { label: segment.icon, title: `Marker ${segment.icon}` };
			return (
				<span className="GuideBadge" title={badge.title} aria-label={badge.title} role="img">
					{badge.label}
				</span>
			);
		}
		case "zone":
			return <span className="GuideZone">{segment.name}</span>;
		case "quest":
			return <span className="GuideQuest">{segment.item}</span>;
		case "boss":
			return <span className="GuideBoss">{segment.name}</span>;
		default: {
			const unhandled: never = segment;
			return unhandled;
		}
	}
}

function Segments({ segments }: { segments: GuideSegment[] }) {
	return segments.map((segment, index) => <Segment key={index} segment={segment} after={segments[index - 1]} />);
}

export function GuideTrackerComponent() {
	const confirm = useConfirm();
	const [guide, setGuide] = useState<GuideDataDto | null>(null);
	const [moveMode, setMoveMode] = useState(false);
	const [isHovered, setIsHovered] = useState(false);
	const [position, setPosition] = useState<OverlayPosition | null>(null);

	useEffect(() => {
		// The panel remounts whenever it is toggled, so the listener must not outlive it
		const unsubscribe = window.electron.subscribeToGuideUpdates(setGuide);
		window.electron.getGuideState().then(setGuide);
		window.electron.getGuideOverlayPositionSettings().then(setPosition);
		return unsubscribe;
	}, []);

	if (!guide?.enabled || !position) return null;

	const savePosition = (newPosition: OverlayPosition) => {
		window.electron.saveGuideOverlayPositionSettings(newPosition);
		setPosition(newPosition);
	};
	const step = (delta: 1 | -1) => window.electron.postGuideStep(delta).then(setGuide);
	const savePrefs = (prefs: GuidePrefsRequest) => window.electron.saveGuidePrefs(prefs).then(setGuide);
	const prefs = { leagueStart: guide.leagueStart, showOptional: guide.showOptional };
	const restart = async () => {
		if (await confirm("Restart the leveling guide from page 1, e.g. for a new character?", "Restart")) {
			window.electron.postGuideReset().then(setGuide);
		}
	};

	return (
		<Rnd
			size={{ width: position.width, height: position.height }}
			position={{ x: position.x, y: position.y }}
			onDragStop={(_, d) => savePosition({ ...position, x: d.x, y: d.y })}
			onResizeStop={(_, __, ref, ___, newPosition) =>
				savePosition({ ...newPosition, height: ref.style.height, width: ref.style.width })
			}
			bounds="parent"
			disableDragging={!moveMode}
			enableResizing={moveMode}
			onMouseEnter={() => setIsHovered(true)}
			onMouseLeave={() => setIsHovered(false)}
			resizeHandleComponent={moveMode ? { bottomRight: <div className="RndResizeCircleHandle"></div> } : {}}
		>
			{(isHovered || moveMode) && (
				<div className="TrackerMoveResizeButtonContainer GuideOptions">
					{!moveMode && (
						<>
							<button
								aria-pressed={guide.leagueStart}
								onClick={() => savePrefs({ ...prefs, leagueStart: !guide.leagueStart })}
							>
								League start
							</button>
							<button
								aria-pressed={guide.showOptional}
								onClick={() => savePrefs({ ...prefs, showOptional: !guide.showOptional })}
							>
								Optional steps
							</button>
							<button onClick={restart}>Restart guide</button>
						</>
					)}
					<button onClick={() => setMoveMode(!moveMode)}>{moveMode ? "Done" : "Move/Resize"}</button>
				</div>
			)}
			<section className="GuideTracker" aria-label="Leveling guide">
				<header className="GuideHeader">
					<span className="GuideAct">{guide.actName}</span>
					{guide.targetZoneName && <span className="GuideTarget">→ {guide.targetZoneName}</span>}
					<span className="GuideProgress">{`${guide.pageIndex + 1} / ${guide.pageCount}`}</span>
					<button aria-label="Previous page" title="Previous page (Ctrl+Alt+B)" onClick={() => step(-1)}>
						‹
					</button>
					<button aria-label="Next page" title="Next page (Ctrl+Alt+N)" onClick={() => step(1)}>
						›
					</button>
				</header>
				<ol className="GuideSteps">
					{guide.steps.map((guideStep, index) => (
						<li key={index} className={guideStep.optional ? "GuideStep GuideStepOptional" : "GuideStep"}>
							<Segments segments={guideStep.segments} />
							{guideStep.hints.map((hint, hintIndex) => (
								<div key={hintIndex} className="GuideHint">
									<Segments segments={hint} />
								</div>
							))}
						</li>
					))}
				</ol>
			</section>
		</Rnd>
	);
}
