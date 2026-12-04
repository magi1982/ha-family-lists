// Security lint: innerHTML in the panel is used with templates where every value goes through esc();
// the web page builds everything with textContent. Eval-like constructs are errors.
import nounsanitized from "eslint-plugin-no-unsanitized";

export default [{
  files: ["**/*.js"],
  languageOptions: {
    ecmaVersion: 2023, sourceType: "module",
    globals: { window: "readonly", document: "readonly", customElements: "readonly", HTMLElement: "readonly",
      localStorage: "readonly", location: "readonly", setTimeout: "readonly", clearTimeout: "readonly",
      setInterval: "readonly", navigator: "readonly", requestAnimationFrame: "readonly", fetch: "readonly",
      Response: "readonly", Request: "readonly", Headers: "readonly", URL: "readonly", crypto: "readonly",
      TextEncoder: "readonly", TextDecoder: "readonly", atob: "readonly", console: "readonly",
      history: "readonly", CustomEvent: "readonly" },
  },
  plugins: { "no-unsanitized": nounsanitized },
  rules: {
    "no-unsanitized/property": "warn", "no-unsanitized/method": "error",
    "no-eval": "error", "no-implied-eval": "error", "no-new-func": "error", "no-script-url": "error", "no-undef": "error",
  },
}];
