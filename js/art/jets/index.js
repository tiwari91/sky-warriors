// The jets, made when they are needed for the first time.
import { makeHawk } from "./hawk.js";
import { makeMig21 } from "./mig21.js";
import { makeRafale } from "./rafale.js";
import { makeSu30 } from "./su30.js";
import { makeTejas } from "./tejas.js";
export const MAKE = { tejas: makeTejas, su30: makeSu30, hawk: makeHawk, rafale: makeRafale, mig21: makeMig21 };
