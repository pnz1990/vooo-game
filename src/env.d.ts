declare const __BUILD_HASH__: string;

/** The page's own loader (index.html): the melodica filling with colour until the title is ready. */
interface Window {
  __vooLoader?: {
    /** 1: the game has started; 2: the title's 3D scene has loaded and is drawing */
    stage(n: 1 | 2): void;
    /** the title is ready (fill, glow and fade); `instant` when the game went straight past it */
    done(instant?: boolean): void;
    fail(message: string): void;
  };
}
