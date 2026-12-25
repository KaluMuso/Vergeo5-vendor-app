import { config } from "./config";

/**
 * The password is reset on the web: the emailed link only works in the browser that asked for it, so the request has
 * to start there too.
 */
export const passwordResetUrl = () => `${config.vendorWebUrl}/en/reset-password`;

/** The public contact page holds the current support details, so none are written into the app. */
export const helpUrl = () => `${config.webUrl}/en/contact`;
