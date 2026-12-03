import { TFunction } from "i18next";

/** The app's i18next translate function, typed once for reuse wherever `t` is passed as a prop instead of read locally via useTranslation(). */
export type Translate = TFunction<"translation", undefined>;
