import { WordnikSource } from "./wordnik.js";

const wordnik = new WordnikSource();

export const Sources = {
  [wordnik.id]: wordnik,
};
