import React, { useEffect, useState } from "react";
import { ConfirmProvider } from "./Components/ConfirmDialog";
import { GemTrackerComponent } from "./Components/GemTrackerComponent";
import { GuideTrackerComponent } from "./Components/GuideTrackerComponent";
import { LevelTrackerComponent } from "./Components/LevelTrackerComponent";
import { SettingsComponent } from "./Components/Settings/SettingsComponent";
import { ZoneNotesComponent } from "./Components/ZoneTracker/ZoneNotesComponent";
import { ZoneTrackerComponent } from "./Components/ZoneTracker/ZoneTrackerComponent";

function App() {
	const [settingsActive, setSettingsActive] = useState(false);
	const [zoneNotesActive, setZoneNotesActive] = useState(true);
	const [layoutImagesActive, setLayoutImagesActive] = useState(true);
	const [levelTrackerActive, setLevelTrackerActive] = useState(true);
	const [gemTrackerActive, setGemTrackerActive] = useState(true);
	const [guideActive, setGuideActive] = useState(true);

	const [fontSize, setFontSize] = useState(11);
	// hidden until main knows, so nothing flashes up at login
	const [inGameWorld, setInGameWorld] = useState(false);

	useEffect(() => {
		window.electron.subscribeToHotkeys((hotkeyEvent) => {
			console.log("Received hotkey event in renderer: ", hotkeyEvent);
			switch (hotkeyEvent.hotkey) {
				case "ToggleSettings":
					setSettingsActive(hotkeyEvent.value);
					break;
				case "ToggleZoneNotes":
					setZoneNotesActive(hotkeyEvent.value);
					break;
				case "ToggleLayoutImages":
					setLayoutImagesActive(hotkeyEvent.value);
					break;
				case "ToggleLevelTracker":
					setLevelTrackerActive(hotkeyEvent.value);
					break;
				case "ToggleGemTracker":
					setGemTrackerActive(hotkeyEvent.value);
					break;
				case "ToggleGuide":
					setGuideActive(hotkeyEvent.value);
					break;
				default:
					console.log("Unrecognised hotkey!", hotkeyEvent.hotkey);
			}
		});
	}, []);

	const conditionalRenderLevelTracker = () => {
		if (levelTrackerActive) {
			return <LevelTrackerComponent />;
		}
	};
	const conditionalRenderGemTracker = () => {
		if (gemTrackerActive) {
			return <GemTrackerComponent />;
		}
	};

	useEffect(() => {
		window.electron.subscribeToGameWorldUpdates(setInGameWorld);
		window.electron.getInGameWorld().then(setInGameWorld);
	}, []);

	useEffect(() => {
		window.electron.getFontSize().then((fontSize) => {
			setFontSize(fontSize);
		});
	}, []);

	return (
		<div
			// hide on login/char select, but not while settings are open
			style={{ fontSize: fontSize, visibility: inGameWorld || settingsActive ? undefined : "hidden" }}
			className={settingsActive ? "overlay-container-shown" : "overlay-container-hidden"}
		>
			<ConfirmProvider active={settingsActive}>
				<SettingsComponent shown={settingsActive} fontSize={fontSize} setFontSizeFunction={setFontSize} />
			</ConfirmProvider>
			{/* Zone tracker component set up a little different becuase zone & layout are coupled */}
			<ZoneTrackerComponent
				zoneNotesActive={zoneNotesActive}
				layoutImagesActive={layoutImagesActive}
			/>
			{conditionalRenderLevelTracker()}
			{conditionalRenderGemTracker()}
			{/* the restart question needs the overlay to be clickable, which it is while settings are open */}
			{guideActive && (
				<ConfirmProvider active={settingsActive}>
					<GuideTrackerComponent />
				</ConfirmProvider>
			)}
		</div>
	);
}

export default App;
