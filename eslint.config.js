import js from "@eslint/js";
import globals from "globals";
import hooks from "eslint-plugin-react-hooks";
import react from "eslint-plugin-react";
export default [
 {files:["qa/**"],languageOptions:{globals:globals.browser}},
  js.configs.recommended,
  {
    files: ["**/*.{js,jsx}"],
    languageOptions: {globals: globals.browser, parserOptions: {ecmaFeatures: {jsx:true}}},
    plugins: {hooks, react},
    rules: {
      "hooks/rules-of-hooks":"error",
      "hooks/exhaustive-deps":"warn",
      "react/jsx-uses-vars":"error", "react/jsx-no-undef":"error",
    },
  },
  { files: ["**/*.cjs","vite.config.js","test/**"], languageOptions: {globals: globals.node} },
];
