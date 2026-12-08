// Where PRESS TO CONTINUE stands, in canvas px: its height and the middle of its line. One place
// for the words (components/PressToContinue.svelte) and for the screens that must keep their own
// lines clear of them (BigWinScene on the Flop Time total). 2026-12-07: the total's amount met
// the words, because each placed itself without knowing the other.
type Box = { width: number; height: number };
type Panel = { y: number; height: number };

export const pressSlot = (canvas: Box, panel: Panel, inside: boolean) => {
	// never larger against the board than on a desktop (the smallest pop-out window)
	const height = Math.min(Math.max(17, Math.min(30, canvas.width * 0.022)), panel.height * 0.075);
	// inside: on the board's panel near its bottom edge, where the HUD can never cover it;
	// otherwise under the board, never past the screen's bottom edge
	const y = inside
		? panel.y + panel.height - height * 1.9
		: Math.min(panel.y + panel.height + height * 1.6, canvas.height - height * 1.8);
	return { height, y, top: y - height * 0.6 };
};
