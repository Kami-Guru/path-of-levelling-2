import { useTranslation } from "../../i18n";
import { electron } from 'process';
import { useEffect, useState } from 'react';

export function GeneralSettingsComponent({
    fontSize,
    setFontSizeFunction,
}: {
    fontSize: number;
    setFontSizeFunction: (n: number) => void;
}) {
	const { t, language, setLanguage } = useTranslation();
    // Setting up the Client Path inputs
    const [clientPath, setClientPath] = useState('');
    const [isClientPathSaveClicked, setIsClientPathSaveClicked] = useState(false);
    const [isClientWatcherActive, setIsClientWatcherActive] = useState(Boolean);

    // This basically just records keystrokes in the input component so that the text
    // is actually stored.
    const handleClientPathChange = (event: any) => {
        setClientPath(event.target.value);
        setIsClientPathSaveClicked(true);
    };

    // Setting up the Font Size inputs
    const [fontSizeInput, setFontSizeInput] = useState(String(fontSize));

    useEffect(() => {
        setFontSizeInput(String(fontSize));
    }, [fontSize]);

    // Language of the UI and of the built-in notes and zone names. Saving it also reloads the
    // zone notes in the main process; the shared context re-renders every overlay window.
    const handleLanguageChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        window.electron.saveLanguage(event.target.value).then((savedLanguage) => {
            setLanguage(savedLanguage === 'pt-BR' ? 'pt-BR' : 'en');
        });
    };

    const handleSaveFontSize = () => {
        const parsed = parseInt(fontSizeInput, 10);
        if (!isNaN(parsed)) {
            window.electron.saveFontSize(parsed);
            setFontSizeFunction(parsed);
        }
    };

    // Get initial state - this is required for the input to show the current client path.
    useEffect(() => {
        window.electron.getClientPath().then((clientPath) => {
            setClientPath(clientPath);
        });
    }, []);

    // Post the clientPath provided by the user and get a bool saying whether or not the
    // log watcher was activated.
    const handleSaveClientPathClicked = (event: any) => {
        window.electron.saveClientPath(clientPath).then((isWatcherActive) => {
            setIsClientWatcherActive(isWatcherActive);
            setIsClientPathSaveClicked(true);
        });
    };

    // Get initial state for whether or not the client log reader was attached.
    useEffect(() => {
        window.electron.getIsClientWatcherActive()
            .then((isClientWatcherActive: boolean) => {
                setIsClientWatcherActive(isClientWatcherActive);
            });
    }, []);

    const getClientPathSaveButtonText = () => {
        if (isClientPathSaveClicked) {
            return t('Saved!');
        }
        return t('Save');
    };

    const conditionalDisplayClientWatcherWarning = () => {
        if (isClientWatcherActive) {
            return;
        }

        return (
            <p className="ClientWatcherNotActiveWarning">
                {t("Cannot access Path Of Exile 2 logs! Please update your path!")}
            </p>
        );
    };

    return (
        <div className="GeneralSettingsComponent">
            <h3>{t("General Settings")}</h3>
            <div className="FontSizeUpdaterWrapper">
                <label className="SettingsLabel">{t("Font Size:")}</label>
                <input
                    autoComplete={fontSize.toString()}
                    className="FontSizeInput"
                    name="fontSize"
                    value={fontSizeInput}
                    onChange={(e) => setFontSizeInput(e.target.value)}
                    type="number"
                />
                <button onClick={handleSaveFontSize} style={{ marginLeft: 8 }}>
                    {t("Save")}
                </button>
            </div>
            <div className="LanguageWrapper">
                <label className="SettingsLabel">{t("Language / Idioma:")}</label>
                <select
                    className="LanguageDropdown"
                    name="language"
                    value={language}
                    onChange={handleLanguageChange}
                    style={{ marginLeft: 8 }}
                >
                    <option value="en">English</option>
                    <option value="pt-BR">Português (Brasil)</option>
                </select>
            </div>
            <div className="HotkeysWrapper">
                <h3>{t("Hotkeys")}</h3>
                <div className="HotkeysRow">
                    <p>{t("Show/hide settings: Ctrl+Alt+s")}</p>
                    <p>{t("Show/hide zone notes: Ctrl+Alt+z")}</p>
                    <p>{t("Show/hide layout images: Ctrl+Alt+i")}</p>
                    <p>{t("Show/hide level tracker: Ctrl+Alt+l")}</p>
                    <p>{t("Show/hide gem tracker: Ctrl+Alt+g")}</p>
                </div>
            </div>
            <div className="ClientPathUpdaterWrapper">
                <h3>{t("Enter your Client.txt Path here")}</h3>
                <div>
                    <p>{t("Required for automatic updating. Path should look like this:")}</p>
                    <p>{'<path-to-steam>'}/steamapps/common/Path of Exile 2/logs/Client.txt</p>
                    {conditionalDisplayClientWatcherWarning()}
                    <label className="SettingsLabel">
                        {t("Path:")}
                        <input
                            autoComplete={clientPath}
                            className="ClientPathInput"
                            name="clientPath"
                            value={clientPath}
                            onChange={handleClientPathChange}
                        />
                        <button
                            className="SaveClientPathSettingsButton"
                            title="saveClientPath"
                            onClick={handleSaveClientPathClicked}
                        >
                            {getClientPathSaveButtonText()}
                        </button>
                    </label>
                </div>
            </div>
        </div>
    );
}