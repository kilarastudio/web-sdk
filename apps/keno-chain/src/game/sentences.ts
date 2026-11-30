// A paragraph as its sentences, one line each on the info sheet: the browser's own sentence
// rules, which know every language's full stop (. 。 ।); a browser without them shows the
// paragraph whole.
export const sentences = (...texts: string[]): string[] =>
	texts.filter(Boolean).flatMap((text) => {
		if (typeof Intl === 'undefined' || !('Segmenter' in Intl)) return [text];
		const parts = [...new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text)]
			.map((part) => part.segment.trim())
			.filter(Boolean);
		return parts.length ? parts : [text];
	});
