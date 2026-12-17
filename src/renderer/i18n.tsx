import { createContext, ReactNode, useContext, useEffect, useState } from "react";

/** Languages of the UI and of the built-in notes. Keep in sync with LanguageZodSchema. */
export type Language = "en" | "pt-BR";

/**
 * UI translations, keyed by the English text. Anything missing falls back to English, so a
 * partial translation never breaks the UI. Placeholders like {name} are filled in by t().
 */
const translations: Record<Exclude<Language, "en">, Record<string, string>> = {
	"pt-BR": {
		// Shared
		"Move/Resize": "Mover/Redimensionar",
		"Done": "Pronto",
		"Save": "Salvar",
		"Saved!": "Salvo!",
		"Reset": "Restaurar",
		"Create": "Criar",
		"Select Build:": "Build:",
		"Select build...": "Escolha um build...",
		"Add build...": "Adicionar build...",
		"Delete Build": "Apagar build",
		"Delete current build": "Apagar o build atual",
		"Enter new build name": "Nome do novo build",
		'Are you sure you want to delete build "{name}"?': 'Tem certeza de que quer apagar o build "{name}"?',

		// Settings sidebar
		"General": "Geral",
		"Gems": "Gemas",
		"Act Notes": "Notas dos atos",
		"Zone Notes": "Notas das áreas",
		"About": "Sobre",

		// General settings
		"General Settings": "Configurações gerais",
		"Font Size:": "Tamanho da fonte:",
		"Language / Idioma:": "Idioma / Language:",
		"Hotkeys": "Atalhos",
		"Show/hide settings: Ctrl+Alt+s": "Mostrar/esconder configurações: Ctrl+Alt+s",
		"Show/hide zone notes: Ctrl+Alt+z": "Mostrar/esconder notas: Ctrl+Alt+z",
		"Show/hide layout images: Ctrl+Alt+i": "Mostrar/esconder imagens do mapa: Ctrl+Alt+i",
		"Show/hide level tracker: Ctrl+Alt+l": "Mostrar/esconder nível: Ctrl+Alt+l",
		"Show/hide gem tracker: Ctrl+Alt+g": "Mostrar/esconder gemas: Ctrl+Alt+g",
		"Enter your Client.txt Path here": "Caminho do Client.txt",
		"Required for automatic updating. Path should look like this:":
			"Necessário para a atualização automática. O caminho é parecido com este:",
		"Cannot access Path Of Exile 2 logs! Please update your path!":
			"Não foi possível ler o log do Path of Exile 2! Corrija o caminho!",
		"Path:": "Caminho:",

		// Gem settings and tracker
		"Gems Settings": "Configurações de gemas",
		"+ Add Gem Setup": "+ Adicionar conjunto de gemas",
		"Remove block": "Remover bloco",
		"Level:": "Nível:",
		"Level: {level}+": "Nível: {level}+",
		"Level: {from} to {to}": "Nível: {from} a {to}",
		"No build selected!": "Nenhum build selecionado!",

		// Act and zone notes settings
		"Copy Act Notes From:": "Copiar notas dos atos de:",
		"Copy act notes from another build": "Copiar as notas dos atos de outro build",
		"Copy Zone Notes From:": "Copiar notas das áreas de:",
		"Copy zone notes from another build": "Copiar as notas das áreas de outro build",
		"Reset notes for {name} to default": "Restaurar as notas padrão de {name}",

		// Level tracker
		"Level Diff:": "Dif. de nível:",
		"Exp Multi:": "Multi. de XP:",

		// About
		"Path of Levelling 2 - A Levelling Overlay": "Path of Levelling 2 - Um overlay de leveling",
		"Created by Kami Guru": "Criado por Kami Guru",
		"Documentation available": "Documentação disponível",
		"Source code available": "Código-fonte disponível",
		"here": "aqui",
		"Version": "Versão",
		"Special thanks to Lolcohol for the layout images, and RayOfSunshine for the additional assets.":
			"Agradecimentos especiais a Lolcohol pelas imagens dos mapas e a RayOfSunshine pelos recursos extras.",
		"Brazilian Portuguese translation by RonyNjr": "Tradução para português do Brasil por RonyNjr",
	},
};

type TranslationContext = {
	language: Language;
	setLanguage: (language: Language) => void;
	/** Translates an English UI text, filling placeholders like {name} from params. */
	t: (text: string, params?: Record<string, string | number>) => string;
};

function translate(language: Language, text: string, params?: Record<string, string | number>) {
	const translated = language === "en" ? text : translations[language]?.[text] ?? text;
	if (!params) return translated;
	return translated.replace(/\{(\w+)\}/g, (match, key) =>
		key in params ? String(params[key]) : match
	);
}

const I18nContext = createContext<TranslationContext>({
	language: "en",
	setLanguage: () => {},
	t: (text, params) => translate("en", text, params),
});

export function I18nProvider({ children }: { children: ReactNode }) {
	const [language, setLanguage] = useState<Language>("en");

	useEffect(() => {
		window.electron.getLanguage().then((savedLanguage) => {
			setLanguage(savedLanguage === "pt-BR" ? "pt-BR" : "en");
		});
	}, []);

	const t = (text: string, params?: Record<string, string | number>) =>
		translate(language, text, params);

	return (
		<I18nContext.Provider value={{ language, setLanguage, t }}>{children}</I18nContext.Provider>
	);
}

export function useTranslation() {
	return useContext(I18nContext);
}
