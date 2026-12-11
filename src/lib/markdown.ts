import { Marked, type TokenizerAndRendererExtension } from 'marked';

const escape = (s: string) =>
	s.replace(
		/[&<>"']/g,
		(c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
	);

const safeHref = (href: string) => /^(https?:\/\/|mailto:)/i.test(href.trim());
const safeSrc = (src: string) =>
	/^(https:\/\/|\/uploads\/[0-9a-f-]{36}\.(png|jpg|gif|webp)$)/i.test(src.trim());

const underline: TokenizerAndRendererExtension = {
	name: 'underline',
	level: 'inline',
	start: (src) => src.indexOf('++'),
	tokenizer(src) {
		const match = /^\+\+(?=\S)([\s\S]*?\S)\+\+/.exec(src);
		if (match) {
			return { type: 'underline', raw: match[0], tokens: this.lexer.inlineTokens(match[1]) };
		}
	},
	renderer(token) {
		return `<u>${this.parser.parseInline(token.tokens ?? [])}</u>`;
	}
};

const marked = new Marked({
	gfm: true,
	breaks: true,
	extensions: [underline],
	renderer: {
		html: ({ text }) => escape(text),
		link({ href, title, tokens }) {
			const text = this.parser.parseInline(tokens);
			if (!safeHref(href)) return text;
			const t = title ? ` title="${escape(title)}"` : '';
			return `<a href="${escape(href)}"${t} target="_blank" rel="noopener noreferrer nofollow">${text}</a>`;
		},
		image({ href, text }) {
			if (!safeSrc(href)) return escape(text);
			return `<img src="${escape(href)}" alt="${escape(text)}" loading="lazy" />`;
		}
	}
});

export function renderMarkdown(source: string) {
	return marked.parse(source, { async: false }) as string;
}
