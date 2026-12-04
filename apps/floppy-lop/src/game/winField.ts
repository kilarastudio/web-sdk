// Where the HUD's WIN field is on the screen, in canvas px (the canvas fills the window), for a
// win amount to fly to when its display ends. Undefined where the field is not shown (no HUD
// during the way into and out of Flop Time, replays without it).
export const winFieldPoint = () => {
	const field = document.querySelector('.label-win');
	if (!field) return undefined;
	const box = field.getBoundingClientRect();
	if (box.width < 2 || box.height < 2) return undefined;
	return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};
