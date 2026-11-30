import { createContext, useContext, useEffect } from "react";

export type Confirm = (message: string, confirmLabel?: string) => Promise<boolean>;

export const ConfirmContext = createContext<Confirm | null>(null);

export function useConfirm(): Confirm {
	return useContext(ConfirmContext)!;
}

// resolves true if it is ok to continue
export function useConfirmDiscardUnsavedChanges(): (hasUnsavedChanges: boolean) => Promise<boolean> {
	const confirm = useConfirm();
	return (hasUnsavedChanges) =>
		hasUnsavedChanges ? confirm("You have unsaved changes. Discard them?", "Discard") : Promise.resolve(true);
}

// edited notes have their keys in a other order than the loaded ones
function toJsonSortedKeys(value: unknown): string {
	return JSON.stringify(value, (_key, inner) =>
		inner && typeof inner === "object" && !Array.isArray(inner)
			? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => a.localeCompare(b)))
			: inner
	);
}

// tells the settings window about unsaved edits, so it can ask before switching page
export function useUnsavedChanges<T>(
	saved: T,
	edited: T,
	onUnsavedChangesChange?: (hasUnsavedChanges: boolean) => void
): boolean {
	const hasUnsavedChanges = toJsonSortedKeys(saved) !== toJsonSortedKeys(edited);

	useEffect(() => {
		onUnsavedChangesChange?.(hasUnsavedChanges);
	}, [hasUnsavedChanges, onUnsavedChangesChange]);

	return hasUnsavedChanges;
}
