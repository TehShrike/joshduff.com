import { feed } from '@bongo/feed'
import { markdown } from '@bongo/markdown'
import { define } from 'bongo'
import type { Template } from 'bongo'

const renderMarkdown = markdown({ headingIds: true }).$loaders!.md

export default define({
	$site: {
		title: 'Josh Duff',
		url: 'https://joshduff.com/',
		lang: 'en',
	},

	// Resizing images needs the Bun runtime. Under Node, bongo would only copy each one under a second name.
	$images: {
		content: false,
	},

	$loaders: {
		async md(file, source, utils) {
			let post = await renderMarkdown(file, source, utils)
			return {
				...post,
				metadata: {
					// Every post keeps the URL that Noddity gave it: content/some-post.md is /some-post.html
					url: '/' + file.split(/[\\/]/).pop()!.replace(/\.md$/, '.html'),
					...post.metadata,
					// The feed carries the whole text of each post, and it can read only the params of other pages
					content: post.content,
				},
			}
		},
	},

	$utils: {
		/** The posts among `pages`, newest first. A post is a page with a `date`. */
		posts(pages: Template.PageInfo[]): Template.PageInfo[] {
			return pages
				.filter(page => page.params.date)
				.sort((a, b) => Date.parse(String(b.params.date)) - Date.parse(String(a.params.date)))
		},
	},

	plugins: [feed()],
})
