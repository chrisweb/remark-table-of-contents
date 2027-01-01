# Contributing

Hello developer, thank you for helping 😊 Please have a quick look at this guide before you start. You probably already know most of what is in here, but it is a quick read and it explains a few things that are specific to this project.

## 1. Open a ticket first

Open a [ticket on the issues page of this project](https://github.com/chrisweb/remark-table-of-contents/issues) and explain briefly what fix or improvement you want to provide. Remember the number of the ticket, you will need it for your commit messages.

If you are looking for something to work on: the ideas for future versions are the tickets with the label [enhancement](https://github.com/chrisweb/remark-table-of-contents/issues?q=is%3Aissue+is%3Aopen+label%3Aenhancement).

## 2. Fork the project and use the beta branch

Go to the [GitHub page of this project](https://github.com/chrisweb/remark-table-of-contents) and hit the fork button. **Uncheck "Copy the `main` branch only"**, because you need the `beta` branch: the next version gets developed there, `main` is the code of the latest stable release.

Clone your fork, switch to the `beta` branch and create a branch for your change:

```shell
git clone https://github.com/YOUR_GITHUB_USER/remark-table-of-contents.git
cd remark-table-of-contents
git switch beta
git switch -c my_change
```

Then install the dependencies (you need Node.js 22 or newer):

```shell
npm i
```

Now your development environment is ready, happy coding 😊

## 3. Code and tests

The plugin is one file, `src/index.ts`. Its tests are in `test/unit`.

- **A bug fix comes with a test that fails without the fix.** Write the test first, watch it fail, then fix the bug.
- A new option (or a change of what the plugin does) needs tests, and the README has to explain it.
- The coverage of the unit tests has to stay at 100%.

## 4. Check your work

```shell
npm run lint    # the linting
npm run build   # creates a new build in dist/
npm test        # build, type check and unit tests
```

If your change could have an impact on the examples or on the demo page, then also run their tests (they use a real browser):

```shell
npm run example-install           # once: the dependencies of the examples
npx playwright install chromium   # once: the browser of Playwright
npm run test-example              # the remark example and the next.js example
npm run test-demo                 # the demo page
```

## 5. Commit your changes

Start your commit message with the number of your ticket, this links the commit to the ticket:

```shell
git commit -m "#TICKET_NUMBER commit message"
```

**Commit the files of `dist/` too.** The build is part of the repository, and a check verifies that it matches the source.

## 6. Open a pull request

Push your branch to your fork, then go to the GitHub page of your fork and hit the pull request button.

**Choose `beta` as the base branch** (GitHub suggests `main`). In the description, refer to your ticket with `refs #TICKET_NUMBER`.

GitHub then runs the checks on your pull request: the linting, the tests (with Node.js 22, 24 and 26, on Linux and on Windows), the check of `dist/`, and the tests of the examples and of the demo page.
