// Under which name each static page of a folder is reached: the one its file
// says (`slug:`), its file name otherwise. A translation keeps the file name
// of the main language and may have a name of its own in its address.

export interface PageName {
  stem: string
  slug?: string | null
}

/** The published pages of a folder (`pages`, `en/pages`) with what their address is made of. */
export function pageNames(folder: string): Promise<PageName[]> {
  return queryCollection('pages').where('stem', 'LIKE', `${folder}/%`).where('draft', '=', false).select('stem', 'slug').all()
}

/** The name of a page in its address. */
export function pageAddressName(page: PageName): string {
  return page.slug || (page.stem.split('/').pop() ?? page.stem)
}
