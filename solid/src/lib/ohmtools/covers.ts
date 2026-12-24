/** Something that covers the shell */
export type Covering = {
  /** The number of its opening, from `nextOpening()` */
  order: number;
  as: "page" | "sheet" | "dialog";
};

/** Of several exactly one is on top and can be used: the one opened last. */
export const topmost = (covers: readonly Covering[]): Covering | undefined =>
  covers.reduce<Covering | undefined>(
    (top, one) => (top && top.order > one.order ? top : one),
    undefined,
  );
