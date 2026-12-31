# contributing

Hello developer, please have a quick look at this contributing guide before starting, you probably already know most of what's in here but it's a quick read and explains a few things that are custom to this project:

if you wish to contribute to this project, please first open a [ticket in the github issues page of this project](https://github.com/chrisweb/remark-table-of-contents/issues) and explain briefly what fix or improvement you want to provide (remember the github ticket number you will need it for the commit message later on)

go to the [github page of this project](https://github.com/chrisweb/remark-table-of-contents) and hit the fork button  

clone your fork so that you can edit the code in your local IDE (VSCode):  

`git clone https://github.com/YOUR_GITHUB_USER/remark-table-of-contents.git`

finally open the project in your IDE (VSCode) and install the dependencies using the `npm i` command

now your development environment is ready, happy coding 😊

when you are done coding, please first run the linting command `npm run lint`

then if there are no linting errors, create a new build using the `npm run build` command

now finally run the tests using the `npm run test` command (you may have to adapt the tests based on your changes or even add new ones depending on what changes you did), the tests need a coverage of 100%

if you changed something that could have an impact on the examples, then also run `npm run example-install` (once), `npx playwright install chromium` (once), `npm run test-example` and `npm run test-demo` (the tests of the demo page)

if the tests are successful, commit your local changes to your fork (if your commit is related to a ticket start your commit message with the "#TICKET_NUMBER", this will "link" the commit to the ticket)  

`git commit -m "#TICKET_NUMBER commit message"`

now go to the github page of your fork and hit the pull request button to open a pull request from your fork to this projects github repository
