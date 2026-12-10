This repository contains the code and the content that make up my home page, [joshduff.com](https://joshduff.com).

The content is in [/content](https://github.com/TehShrike/joshduff.com/tree/master/content).

The code that turns the content into a site is [bongo](https://bongo.build).  Every push to `master` builds the site and deploys it to GitHub Pages.

To work on it locally, you need Node 24 or later and [pnpm](https://pnpm.io):

```sh
pnpm install
pnpm dev    # serve the site at http://localhost:3000/ and rebuild on changes
pnpm build  # write the site to public/
```

Each folder in [/projects](https://github.com/TehShrike/joshduff.com/tree/master/projects) is a separate project with its own `package.json`, served from a folder of the site.

All content is licensed [WTFPL](http://wtfpl2.com/).
