import { useTranslation } from "../../i18n";
export function AboutSettingsComponent() {
	const { t } = useTranslation();
    return (
        <div className="AboutSettingsWrapper">
            <h3>{t("About")}</h3>
            <p>{t("Path of Levelling 2 - A Levelling Overlay")}</p>
            <p>{t("Documentation available")} <a href="https://kami-guru.github.io/path-of-levelling-2/">{t("here")}</a></p>
            <p>{t("Source code available")} <a href="https://github.com/Kami-Guru/path-of-levelling-2">{t("here")}</a></p>
            <p></p>
            <p>{t("Version")} 0.1.36</p>
            <p>{t("Created by Kami Guru")}</p>
            <p>{t("Brazilian Portuguese translation by RonyNjr")}</p>
            <p>{t("Special thanks to Lolcohol for the layout images, and RayOfSunshine for the additional assets.")}</p>
        </div>
    );
}