/** Folder of the core layer: blog logic and neutral components. */
export declare const core: string
/** Folder of the editor layer: the administration under /admin. */
export declare const editor: string
/** Folder of the default theme. */
export declare const defaultTheme: string

/** Folder with the looks the software ships, one folder each. */
export declare const bundledThemes: string

export interface LayerOptions {
  /** Folder of the blog's own theme, used as long as its settings name no other; without it the default one. */
  theme?: string
  /** Folder of the blog with further themes, one folder each (`themes` if not given). */
  themes?: string
  /** With the editor. Without it the environment decides (BLOG_ADMIN=1). */
  admin?: boolean
}

/** The layers of a site for `extends`, the theme first. */
export declare function layers(options?: LayerOptions): string[]

/** The themes a blog can be built with, by name: those of the package and those of the blog. */
export declare function themeFolders(site?: string, themes?: string): Map<string, string>

/** The folder of the theme the settings of the blog choose. */
export declare function themeOf(options?: { site?: string, themes?: string, fallback?: string }): string
