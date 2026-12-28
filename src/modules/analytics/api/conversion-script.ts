// The script that other websites include. It remembers the click identifier in that website's own storage.
import { attributionDays, clidParam, conversionUrl } from "../shared/conversion";

export const dynamic = "force-dynamic";

const script = `(function () {
  var tag = document.currentScript, key = "${clidParam}", endpoint = "${conversionUrl}";
  try { endpoint = new URL("../", tag.src).href; } catch (e) {}
  var valid = /^[a-f0-9]{32}$/;
  var arrived = new URLSearchParams(location.search).get(key) || "";
  if (!valid.test(arrived)) arrived = "";
  function remember() {
    try { if (arrived) localStorage.setItem(key, JSON.stringify([arrived, Date.now()])); } catch (e) {}
  }
  function clickId() {
    if (arrived) return arrived;
    try {
      var saved = JSON.parse(localStorage.getItem(key));
      if (saved && Date.now() - saved[1] < ${attributionDays} * 864e5 && valid.test(saved[0])) return saved[0];
    } catch (e) {}
    return "";
  }
  window.ytConversion = function (goal, options) {
    var id = clickId();
    if (!id) return false;
    var query = new URLSearchParams(), o = options || {};
    query.set(key, id);
    query.set("goal", goal || "conversion");
    ["value", "currency", "order"].forEach(function (name) { if (o[name] != null) query.set(name, o[name]); });
    fetch(endpoint + "?" + query, { method: "POST", mode: "no-cors", keepalive: true });
    return true;
  };
  // With data-consent="wait" nothing is stored until ytConsent() is called.
  window.ytConsent = remember;
  if (tag.getAttribute("data-consent") !== "wait") remember();
  var goal = tag.getAttribute("data-goal");
  if (goal) window.ytConversion(goal, { value: tag.getAttribute("data-value"), currency: tag.getAttribute("data-currency") });
})();
`;

export async function GET() {
  return new Response(script, { headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=3600", "Cross-Origin-Resource-Policy": "cross-origin" } });
}
