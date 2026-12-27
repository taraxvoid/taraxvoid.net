# Writing

One folder per write-up:

- `post.md`: the post's draft. Once it's imported, the CMS copy is the real one.
- `slides.md`: the talk, as [Marp](https://marp.app) markdown. `---` starts a slide, and HTML comments are speaker notes.

`theme.css` is the slide theme. Diagrams go in `public/diagrams`, so the post and the slides can share them.

## Slides

```sh
aube run slides writing/voidflow/slides.md             # HTML: opens in any browser, press P for speaker notes
aube run slides writing/voidflow/slides.md --pdf       # PDF, to send to an organizer
aube run slides writing/voidflow/slides.md --pptx      # PowerPoint, also opens in Google Slides (slides are images)
aube run slides writing/voidflow/slides.md --preview   # live preview while editing
```

The output lands next to `slides.md` and isn't committed. PDF, PPTX and preview need Chrome, Edge or Firefox installed.

Marp runs through `aube dlx` on purpose. As a dev dependency it adds about 900 lines to the lockfile and fails `aube audit`.

## Publishing a post

Images in `public/` have to be deployed first, so merge the PR before publishing.

```sh
aube exec emdash login --url https://taraxvoid.com

jq -n --rawfile content writing/voidflow/post.md \
    '{title: "How voidflow keeps small sites from drifting", kind: "post", summary: "CI, repo settings and deploy tokens as code in each repo: how it works, one deploy it broke, and what I cut.", $content}' |
    aube exec emdash content create posts --stdin --draft --slug voidflow --url https://taraxvoid.com
```

That makes a draft. Read it over in the admin and publish it there. Publishing the first post also turns on the Blog link, `/blog` and the feed.
