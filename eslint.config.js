// A light check that catches mistyped names and similar slips in seconds, before the play tests run.
const html=require('eslint-plugin-html'),globals=require('globals');
const shared={ART:'writable',GERMS:'writable',BOSSFIGHTS:'writable',SPECIALDEMO:'writable'};
const rules={'no-undef':'error','no-dupe-keys':'error','no-dupe-args':'error','no-unreachable':'error','no-const-assign':'error','no-func-assign':'error','valid-typeof':'error','no-self-assign':'error','use-isnan':'error'};
module.exports=[
 {ignores:['node_modules/**','test-results/**','playwright-report/**']},
 {files:["*.js","*.html"],ignores:['eslint.config.js','playwright.config.js'],plugins:{html},languageOptions:{ecmaVersion:2022,sourceType:'script',globals:{...globals.browser,...globals.serviceworker,...shared}},rules},
 {files:['tests/**/*.js','eslint.config.js','playwright.config.js'],languageOptions:{ecmaVersion:2022,sourceType:'commonjs',globals:{...globals.node,...globals.browser,__eval:'readonly',__texts:'writable',__step:'readonly'}},rules},
];
