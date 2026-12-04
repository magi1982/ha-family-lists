// Security lint: panel, card and web page build the DOM with createElement/textContent only – any HTML sink is an error.
import nounsanitized from "eslint-plugin-no-unsanitized";

export default [{
  files: ["**/*.js"],
  languageOptions: {
    ecmaVersion: 2023, sourceType: "module",
    globals: { window: "readonly", document: "readonly", customElements: "readonly", HTMLElement: "readonly",
      localStorage: "readonly", location: "readonly", setTimeout: "readonly", clearTimeout: "readonly",
      setInterval: "readonly", clearInterval: "readonly", navigator: "readonly", requestAnimationFrame: "readonly", fetch: "readonly",
      Response: "readonly", Request: "readonly", Headers: "readonly", URL: "readonly", crypto: "readonly",
      TextEncoder: "readonly", TextDecoder: "readonly", atob: "readonly", btoa: "readonly", console: "readonly",
      history: "readonly", CustomEvent: "readonly", Node: "readonly", ResizeObserver: "readonly" },
  },
  plugins: { "no-unsanitized": nounsanitized },
  rules: {
    "no-unsanitized/property": "error", "no-unsanitized/method": "error",
    "no-eval": "error", "no-implied-eval": "error", "no-new-func": "error", "no-script-url": "error", "no-undef": "error",
  },
}];
