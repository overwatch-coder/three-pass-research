# Contributing to Three-Pass Research

Thanks for helping improve the plugin. You can report bugs, suggest features, improve the skills or documentation, or work on the MCP server and website.

## Before you start

Please follow the [Code of Conduct](./CODE_OF_CONDUCT.md).

- **Security problems:** Report them privately by following the [security policy](./SECURITY.md).
- **Bugs:** [Open an issue](https://github.com/overwatch-coder/three-pass-research/issues) with the steps to reproduce it, what you expected, what happened, and whether you used ChatGPT, Claude or Codex.
- **Larger changes:** Open an issue first so we can agree on the approach. You can send small fixes straight away as a pull request.
- **Private information:** Leave API keys, personal data and unpublished papers out of issues and pull requests.

## Project layout

| Path | What it contains |
| --- | --- |
| `skills/` | Skills for ChatGPT and Codex |
| `claude-plugin/` | The package listed in the Claude plugin directory, with its own copy of the skills |
| `mcp-server/src/` | The five MCP tools and the website |
| `mcp-server/public/` | Website styles, scripts, fonts and icons |
| `scripts/validate_and_pack.py` | Plugin validation and packaging |

## Set up the project

You need Node.js 20 or later and Python 3. Fork the repository, then run:

```bash
git clone https://github.com/<your-username>/three-pass-research.git
cd three-pass-research
git checkout -b my-change
cd mcp-server
npm install
npm run build
```

API keys are optional. To use your own, copy `mcp-server/.env.example` to `mcp-server/.env`. Git ignores that file.

## Make your change

- **Keep the Three-Pass Method central.** Pass 1 is for triage. The six-part analysis belongs in Passes 2 and 3.
- **Update both copies of a skill.** Make the same change in `skills/` and `claude-plugin/skills/`. The instructions should match, but the formatting can differ.
- **Use prose or tables for examples in `claude-plugin/skills/`.** Claude's directory check can block updates that contain code blocks, shell commands or web addresses.
- **Keep the MCP tools read-only,** and make sure they still work without API keys.
- **Cite sources** for changes to research methods or reporting guidance.

## Check your work

From `mcp-server/`, run:

```bash
npm run build
npm run test:offline
```

If you changed how the server searches or looks up papers, also run `npm run test:live`. It calls live scholarly APIs, so a rate limit can cause a temporary failure. Wait a little and run it again. `npm test` runs both sets.

Then validate the plugin from the repository root:

```bash
python3 scripts/validate_and_pack.py
```

For website changes, run `npm run cf:build` in `mcp-server/` and check the page at phone and desktop widths.

## Open a pull request

GitHub runs the build, offline tests, plugin validation and website build on every pull request. If you're new to the project, a maintainer may need to approve the first run.

The project owner reviews every pull request. It can be merged once the owner approves it and all checks pass. If you push more changes after approval, it needs another review.

Keep each pull request to one change. Explain what changed and why, list the checks you ran, and link any related issue. Include screenshots for website changes. The maintainer handles version numbers, releases and marketplace submissions.

## License for contributions

This project uses the [MIT License](./LICENSE). By submitting a contribution, you:

- agree to license it under the same MIT License;
- confirm that you wrote it or have the right to submit it under those terms; and
- keep the copyright to your work.

There is no separate contributor agreement to sign. If you include third-party code, text, fonts or images, name the source and its license in your pull request, and make sure the license allows redistribution here.

<!-- Owner approval test -->
<!-- Change after approval -->
