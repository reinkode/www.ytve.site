// Conversions on other websites. Shared by the redirect, the endpoint and the snippets shown in the form.
import { siteUrl } from "../config";

/** Address parameter that carries the click identifier to the destination. */
export const clidParam = "ytclid";
export const isClid = (value: string) => /^[a-f0-9]{32}$/.test(value);
/** How long after the click a conversion is still joined to it. */
export const attributionDays = 90;

export const conversionUrl = `${siteUrl}/api/conversion/`;

export const snippets = {
  script: `<script src="${conversionUrl}script/" async></script>`,
  auto: `<script src="${conversionUrl}script/" data-goal="sale" data-value="10" data-currency="USD"></script>`,
  call: `ytConversion("sale", { value: 10, currency: "USD", order: "A-123" });`,
  pixel: `<img src="${conversionUrl}?goal=sale" width="1" height="1" alt="" referrerpolicy="no-referrer-when-downgrade">`,
  server: `${conversionUrl}?${clidParam}=CLICK_ID&goal=sale&value=10&currency=USD&order=A-123`,
};
