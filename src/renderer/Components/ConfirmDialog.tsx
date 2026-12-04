import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Confirm, ConfirmContext } from "./Settings/unsavedChanges";

type PendingQuestion = { message: string; confirmLabel: string; resolve: (confirmed: boolean) => void };

// window.confirm opens its own window, on linux that ends up behind the game
export function ConfirmProvider({ children, active }: { children: ReactNode; active: boolean }) {
	const [question, setQuestion] = useState<PendingQuestion | null>(null);

	// closing the settings counts as cancel, so no dialog waits over the game
	useEffect(() => {
		if (!active)
			setQuestion((previous) => {
				previous?.resolve(false);
				return null;
			});
	}, [active]);

	const confirm = useCallback<Confirm>(
		(message, confirmLabel = "OK") =>
			new Promise<boolean>((resolve) => {
				setQuestion((previous) => {
					previous?.resolve(false); // only one question at a time
					return { message, confirmLabel, resolve };
				});
			}),
		[]
	);

	const answer = (confirmed: boolean) => {
		question?.resolve(confirmed);
		setQuestion(null);
	};

	return (
		<ConfirmContext.Provider value={confirm}>
			{children}
			{question && <ConfirmDialog question={question} onAnswer={answer} />}
		</ConfirmContext.Provider>
	);
}

function ConfirmDialog({ question, onAnswer }: { question: PendingQuestion; onAnswer: (confirmed: boolean) => void }) {
	const cancelRef = useRef<HTMLButtonElement>(null);
	const confirmRef = useRef<HTMLButtonElement>(null);

	// focus cancel, so enter never deletes something by accident
	useEffect(() => {
		const focusedBefore = document.activeElement;
		cancelRef.current?.focus();
		return () => {
			if (focusedBefore instanceof HTMLElement) focusedBefore.focus();
		};
	}, []);

	return (
		<div className="ConfirmBackdrop">
			<div
				className="ConfirmDialog"
				role="alertdialog"
				aria-modal="true"
				aria-labelledby="confirm-dialog-message"
				onKeyDown={(event) => {
					if (event.key === "Escape") onAnswer(false);
					if (event.key === "Tab") {
						event.preventDefault();
						const next = document.activeElement === cancelRef.current ? confirmRef : cancelRef;
						next.current?.focus();
					}
				}}
			>
				<p id="confirm-dialog-message">{question.message}</p>
				<div className="ConfirmDialogButtons">
					<button ref={cancelRef} onClick={() => onAnswer(false)}>
						Cancel
					</button>
					<button ref={confirmRef} className="ConfirmDialogConfirm" onClick={() => onAnswer(true)}>
						{question.confirmLabel}
					</button>
				</div>
			</div>
		</div>
	);
}
