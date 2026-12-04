// A small Markdown reader for the games' docs (style.md, briefs, MATH.md): headings, paragraphs,
// lists, tables, code, quotes, links and images. Images and links that point at files are
// resolved from the doc's own folder and served through the studio.
import { repo } from './api';

const escape = (text: string) =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const join = (base: string, path: string) => {
	if (/^(https?:|#|mailto:)/.test(path)) return path;
	const parts = (path.startsWith('/') ? [] : base.split('/').slice(0, -1)).concat(path.split('/'));
	const out: string[] = [];
	for (const part of parts) {
		if (!part || part === '.') continue;
		if (part === '..') out.pop();
		else out.push(part);
	}
	return repo(out.join('/'));
};

const inline = (text: string, base: string) => {
	const codes: string[] = [];
	let out = escape(text).replace(/`([^`]+)`/g, (_, code) => `\u0000${codes.push(code) - 1}\u0000`);
	out = out
		.replace(
			/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g,
			(_, alt, src) => `<img alt="${alt}" src="${join(base, src)}">`,
		)
		.replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, (_, label, href) => {
			const url = join(base, href);
			return `<a href="${url}" target="_blank" rel="noreferrer">${label}</a>`;
		})
		.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
		.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
		.replace(/(^|\W)_([^_\s][^_]*)_(?=\W|$)/g, '$1<em>$2</em>');
	return out.replace(/\u0000(\d+)\u0000/g, (_, index) => `<code>${codes[Number(index)]}</code>`);
};

export const markdown = (source: string, base = '') => {
	const lines = source.replace(/\r/g, '').split('\n');
	const html: string[] = [];
	let index = 0;
	const cells = (line: string) =>
		line
			.trim()
			.replace(/^\||\|$/g, '')
			.split('|')
			.map((cell) => cell.trim());

	while (index < lines.length) {
		const line = lines[index];
		if (/^```/.test(line)) {
			const code: string[] = [];
			index++;
			while (index < lines.length && !/^```/.test(lines[index])) code.push(lines[index++]);
			index++;
			html.push(`<pre><code>${escape(code.join('\n'))}</code></pre>`);
			continue;
		}
		const heading = /^(#{1,6})\s+(.*)/.exec(line);
		if (heading) {
			const level = heading[1].length;
			html.push(`<h${level}>${inline(heading[2], base)}</h${level}>`);
			index++;
			continue;
		}
		if (/^\s*\|/.test(line) && /^\s*\|?\s*:?-{2,}/.test(lines[index + 1] ?? '')) {
			const head = cells(line);
			index += 2;
			const rows: string[][] = [];
			while (index < lines.length && /^\s*\|/.test(lines[index])) rows.push(cells(lines[index++]));
			html.push(
				`<table><thead><tr>${head.map((cell) => `<th>${inline(cell, base)}</th>`).join('')}</tr></thead><tbody>${rows
					.map((row) => `<tr>${row.map((cell) => `<td>${inline(cell, base)}</td>`).join('')}</tr>`)
					.join('')}</tbody></table>`,
			);
			continue;
		}
		if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
			const ordered = /^\s*\d+\./.test(line);
			const items: string[] = [];
			while (index < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[index])) {
				let item = lines[index++].replace(/^\s*([-*+]|\d+\.)\s+/, '');
				while (
					index < lines.length &&
					/^\s{2,}\S/.test(lines[index]) &&
					!/^\s*([-*+]|\d+\.)\s+/.test(lines[index])
				)
					item += ' ' + lines[index++].trim();
				items.push(`<li>${inline(item, base)}</li>`);
			}
			const tag = ordered ? 'ol' : 'ul';
			html.push(`<${tag}>${items.join('')}</${tag}>`);
			continue;
		}
		if (/^>\s?/.test(line)) {
			const quote: string[] = [];
			while (index < lines.length && /^>\s?/.test(lines[index]))
				quote.push(lines[index++].replace(/^>\s?/, ''));
			html.push(`<blockquote>${inline(quote.join(' '), base)}</blockquote>`);
			continue;
		}
		if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
			html.push('<hr>');
			index++;
			continue;
		}
		if (!line.trim()) {
			index++;
			continue;
		}
		const paragraph: string[] = [];
		while (
			index < lines.length &&
			lines[index].trim() &&
			!/^(#{1,6}\s|```|>|\s*([-*+]|\d+\.)\s+|\s*\|)/.test(lines[index])
		)
			paragraph.push(lines[index++]);
		if (!paragraph.length) paragraph.push(lines[index++]);
		html.push(`<p>${inline(paragraph.join(' '), base)}</p>`);
	}
	return html.join('\n');
};
