/** Visitor-local dates keep the hat visible throughout December 1–31. */
export const isStarlightChristmas = (date = new Date()) => date.getMonth() === 11;

export const STARLIGHT_WELCOME_KEY = "starlight-welcomed";

export const shouldWelcomeVisitor = (pathname: string, welcomed: boolean) =>
  !welcomed && !pathname.startsWith("/admin");