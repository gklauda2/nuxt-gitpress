/** Folder of the core layer: blog logic and neutral components. */
export declare const core: string
/** Folder of the editor layer: the administration under /admin. */
export declare const editor: string
/** Folder of the default theme. */
export declare const defaultTheme: string

export interface LayerOptions {
  /** Folder of your own theme; without it the default one. */
  theme?: string
  /** With the editor. Without it the environment decides (BLOG_ADMIN=1). */
  admin?: boolean
}

/** The layers of a site for `extends`, the theme first. */
export declare function layers(options?: LayerOptions): string[]
