/**
 * Is this the Android app from Google Play (a Trusted Web Activity)?
 *
 * Google Play does not allow an app to sell digital upgrades outside Play
 * Billing, or to point at another way to pay. The Play app therefore never
 * shows the upgrade request, the payment instructions or the receipt upload;
 * Premium bought elsewhere keeps working there.
 *
 * A TWA opens the site with an android-app:// referrer. That is only present
 * on the first page load, so the answer is remembered on the device.
 */
const KEY = "playStoreApp";
export const PLAY_PACKAGE = "io.prionation.clip";

export function isPlayStoreApp(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (document.referrer.startsWith(`android-app://${PLAY_PACKAGE}`)) {
      localStorage.setItem(KEY, "1");
      return true;
    }
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
